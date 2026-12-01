import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { issueReceipt } from '../_shared/accessReceipts.ts';
import { songAlbumByPlan } from '../_shared/songAlbums.ts';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';


// Helper logging function for debugging
const logStep = (step: string, details?: unknown) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : "";
  console.log(`[CREATE-CHECKOUT] ${step}${detailsStr}`);
};

class CheckoutError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const PLAN_CONFIG = {
  premium: {
    productName: "Premium Monthly Plan",
    unitAmount: 2999,
    interval: "month" as const,
  },
  "premium-monthly": {
    productName: "Premium Monthly Plan",
    unitAmount: 2999,
    interval: "month" as const,
  },
  "premium-yearly": {
    productName: "Premium Annual Plan",
    unitAmount: 19900,
    interval: "year" as const,
  },
  "family-monthly": {
    productName: "Family Monthly Plan",
    unitAmount: 4900,
    interval: "month" as const,
  },
  "family-yearly": {
    productName: "Family Annual Plan",
    unitAmount: 34900,
    interval: "year" as const,
  },
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Use the service role key to bypass RLS for secure writes
  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    logStep("Function started");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new CheckoutError("Stripe is not configured.", 500);
    logStep("Stripe key verified");

    // Auth is OPTIONAL — guests can check out, then create an account afterwards.
    const authHeader = req.headers.get("Authorization");
    let user: { id: string; email: string; confirmed: boolean } | null = null;

    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
      if (!userError && userData.user?.email) {
        user = { id: userData.user.id, email: userData.user.email, confirmed: Boolean(userData.user.email_confirmed_at) };
        logStep("User authenticated", { userId: user.id });
      } else {
        logStep("Auth header present but invalid — proceeding as guest");
      }
    } else {
      logStep("No auth header — guest checkout");
    }

    const { planId, licenceSignature } = await req.json();
    const normalizedPlanId = typeof planId === "string" ? planId : "";
    const selectedPlan = PLAN_CONFIG[normalizedPlanId as keyof typeof PLAN_CONFIG];
    const songAlbum = songAlbumByPlan(normalizedPlanId);

    if (!selectedPlan && !songAlbum) {
      throw new CheckoutError("Invalid plan selected.", 400);
    }

    logStep("Request data parsed", { planId: normalizedPlanId, guest: !user });

    const stripe = new Stripe(stripeKey, { apiVersion: "2023-10-16" });

    let customerId: string | undefined;
    // Reuse an existing Stripe customer (found by email) only for a confirmed owner of that address.
    if (user?.email && user.confirmed) {
      const customers = await stripe.customers.list({ email: user.email, limit: 1 });
      if (customers.data.length > 0) {
        customerId = customers.data[0].id;
        logStep("Existing customer found", { customerId });
      }
    }

    // Existing website subscribers switch to Family at renewal. This avoids a
    // second overlapping subscription and preserves their current paid period.
    if (user && customerId && normalizedPlanId.startsWith("family-")) {
      const active = await stripe.subscriptions.list({ customer: customerId, status: "active", limit: 10 });
      const current = active.data.find((sub) => sub.metadata?.kind !== "child_addons");
      if (current) {
        const existingSchedule = current.schedule
          ? await stripe.subscriptionSchedules.retrieve(String(current.schedule))
          : null;
        if (existingSchedule?.metadata?.planId === normalizedPlanId) {
          return new Response(JSON.stringify({ scheduled: true, effectiveAt: new Date(current.current_period_end * 1000).toISOString() }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200,
          });
        }
        const product = await stripe.products.create({
          name: selectedPlan.productName,
          metadata: { plan_id: normalizedPlanId },
        });
        const price = await stripe.prices.create({
          currency: "usd",
          unit_amount: selectedPlan.unitAmount,
          recurring: { interval: selectedPlan.interval },
          product: product.id,
          metadata: { plan_id: normalizedPlanId },
        });
        const schedule = existingSchedule ?? await stripe.subscriptionSchedules.create({ from_subscription: current.id });
        const currentItems = current.items.data.map((item) => ({ price: item.price.id, quantity: item.quantity ?? 1 }));
        await stripe.subscriptionSchedules.update(schedule.id, {
          end_behavior: "release",
          phases: [
            { items: currentItems, start_date: current.current_period_start, end_date: current.current_period_end },
            { items: [{ price: price.id, quantity: 1 }], start_date: current.current_period_end },
          ],
          metadata: { planId: normalizedPlanId, userId: user.id },
        });
        for (const legacyAddon of active.data.filter((sub) => sub.metadata?.kind === "child_addons")) {
          await stripe.subscriptions.update(legacyAddon.id, { cancel_at_period_end: true });
        }
        logStep("Family migration scheduled", { subscriptionId: current.id, effectiveAt: current.current_period_end });
        return new Response(JSON.stringify({ scheduled: true, effectiveAt: new Date(current.current_period_end * 1000).toISOString() }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200,
        });
      }
    }

    // Never open a second overlapping subscription for an existing website member.
    if (customerId && !songAlbum) {
      const active = await stripe.subscriptions.list({ customer: customerId, status: "active", limit: 10 });
      const trialing = await stripe.subscriptions.list({ customer: customerId, status: "trialing", limit: 10 });
      const hasBase = [...active.data, ...trialing.data].some((sub) => sub.metadata?.kind !== "child_addons");
      if (hasBase) {
        throw new CheckoutError(
          "You already have an active plan. To change it, use Manage Subscription or contact montessorilifeskills@gmail.com.",
          409,
        );
      }
    }

    const ALLOWED_ORIGINS = [
      "https://montessorilifeskillsapp.com",
      "https://educational-children-skills.lovable.app",
      "https://id-preview--cad132a6-4b28-41b0-93d9-ba4b9938bbc8.lovable.app",
      "http://localhost:3000",
    ];
    const requestOrigin = req.headers.get("origin") || "";
    const origin = ALLOWED_ORIGINS.includes(requestOrigin)
      ? requestOrigin
      : (Deno.env.get("SITE_URL") ?? ALLOWED_ORIGINS[0]);
    // One-time purchase: Kerry's Montessori Songs collection ($99.99, lifetime access).
    // Ownership is recorded by verify-song-purchase after the buyer returns.
    if (songAlbum) {
      if (!user) throw new CheckoutError("Sign in to purchase the song collection.", 401);
      const { data: owned, error: ownershipError } = await supabaseClient.from('song_purchases').select('id').eq('user_id', user.id).eq('product', songAlbum.product).maybeSingle();
      if (ownershipError) throw new CheckoutError('Could not check album ownership.', 500);
      if (owned) throw new CheckoutError('You already own this album.', 409);
      const { count, error: catalogError } = await supabaseClient.from('songs').select('id', { count: 'exact', head: true }).eq('album_key', songAlbum.key).eq('active', true);
      if (catalogError) throw new CheckoutError('Could not check album availability.', 500);
      if (!count) throw new CheckoutError('This album is not yet available to purchase.', 409);
      const signedName = typeof licenceSignature?.name === "string" ? licenceSignature.name.trim().slice(0, 120) : "";
      if (signedName.length < 2 || licenceSignature?.agreed !== true) {
        throw new CheckoutError("Please read and sign the Household License Agreement before purchasing.", 400);
      }
      const signedAt = new Date().toISOString();
      logStep("Songs bundle checkout", { userId: user.id, licenceSigned: true });

      const songsSession = await stripe.checkout.sessions.create({
        customer: customerId,
        customer_email: customerId ? undefined : user.email,
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: { name: songAlbum.title },
              unit_amount: songAlbum.unitAmount,
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: `${origin}/payment-success?session_id={CHECKOUT_SESSION_ID}&planId=${songAlbum.planId}`,
        cancel_url: `${origin}/payment-cancel?planId=${songAlbum.planId}`,
        metadata: {
          planId: songAlbum.planId,
          albumKey: songAlbum.key,
          userId: user.id,
          license: "household-songs-licence",
          licenceVersion: "2026-12-01",
          licenceSignedName: signedName,
          licenceSignedEmail: user.email,
          licenceSignedAt: signedAt,
        },
        payment_intent_data: {
          metadata: { license: "household-songs-licence", licenceVersion: "2026-12-01", albumKey: songAlbum.key, planId: songAlbum.planId, licenceSignedName: signedName, licenceSignedAt: signedAt },
        },
      });
      logStep("Songs checkout session created", { sessionId: songsSession.id });
      const receiptSecret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
      if (!receiptSecret) throw new CheckoutError('Server not configured.', 500);
      const checkoutReceipt = await issueReceipt(receiptSecret, 'song-checkout', { userId: user.id, sessionId: songsSession.id }, 24 * 60 * 60 * 1000);
      return new Response(JSON.stringify({ url: songsSession.url, checkout_receipt: checkoutReceipt }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      customer_email: customerId || !user ? undefined : user.email,
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: { name: selectedPlan.productName, metadata: { plan_id: normalizedPlanId } },
            unit_amount: selectedPlan.unitAmount,
            recurring: { interval: selectedPlan.interval },
          },
          quantity: 1,
        },
      ],
      mode: "subscription",
      success_url: `${origin}/payment-success?session_id={CHECKOUT_SESSION_ID}&planId=${encodeURIComponent(normalizedPlanId)}`,
      cancel_url: `${origin}/payment-cancel?planId=${encodeURIComponent(normalizedPlanId)}`,
      metadata: {
        planId: normalizedPlanId,
        ...(user ? { userId: user.id } : { guest: "true" }),
      },
      subscription_data: {
        metadata: {
          planId: normalizedPlanId,
          ...(user ? { userId: user.id } : { guest: "true" }),
        },
      },
    });

    logStep("Checkout session created", { sessionId: session.id });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in create-checkout", { message: errorMessage });
    const status = error instanceof CheckoutError ? error.status : 500;
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status,
    });
  }
});