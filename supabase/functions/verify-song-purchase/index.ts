import Stripe from 'https://esm.sh/stripe@14.21.0';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { verifyReceipt } from '../_shared/accessReceipts.ts';
import { songAlbumByPlan } from '../_shared/songAlbums.ts';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

// Confirms a completed one-time Stripe checkout for the Songs collection and
// records ownership for the signed-in buyer. Follows the project's
// Only the checkout issued to this buyer may select a Stripe record.
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'unauthorized' }, 401);

    const base = Deno.env.get('SUPABASE_URL');
    const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!base || !secret) return json({ error: 'Server not configured' }, 500);
    const supabase = createClient(
      base,
      secret,
      { auth: { persistSession: false } }
    );

    const { data: userData } = await supabase.auth.getUser(authHeader.replace(/^Bearer\s+/i, ''));
    const user = userData?.user;
    if (!user?.email || !user.email_confirmed_at) return json({ error: 'unauthorized' }, 401);

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const sessionId = String(body.session_id ?? '').trim();
    const requestedAlbum = songAlbumByPlan(body.planId ?? 'songs-bundle');
    if (!requestedAlbum) return json({ purchased: false });
    // Only well-formed Stripe checkout session ids are looked up.
    if (!/^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(sessionId)) return json({ purchased: false }, 200);

    const receipt = await verifyReceipt(secret, 'song-checkout', body.checkout_receipt);
    if (!receipt || receipt.userId !== user.id || receipt.sessionId !== sessionId) {
      // Existing ownership still reads back without making any Stripe request.
      const { data: purchase } = await supabase.from('song_purchases').select('id').eq('user_id', user.id).eq('product', requestedAlbum.product).maybeSingle();
      return json({ purchased: Boolean(purchase) });
    }

    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
    if (!stripeKey) return json({ error: 'Stripe is not configured.' }, 500);

    const stripe = new Stripe(stripeKey, { apiVersion: '2023-10-16', maxNetworkRetries: 2 });
    let session;
    try {
      session = await stripe.checkout.sessions.retrieve(sessionId);
    } catch {
      return json({ purchased: false }, 200);
    }

    // One identical answer for every failure, so other customers' sessions reveal nothing.
    // Ownership must attach to the signed-in account.
    const paidAlbum = songAlbumByPlan(session.metadata?.planId);
    if (!paidAlbum || paidAlbum.key !== requestedAlbum.key || session.payment_status !== 'paid'
        || session.metadata?.userId !== user.id) {
      return json({ purchased: false }, 200);
    }

    const { error } = await supabase
      .from('song_purchases')
      .upsert(
        {
          user_id: user.id,
          email: user.email,
          product: paidAlbum.product,
          stripe_session_id: sessionId,
        },
        { onConflict: 'user_id,product', ignoreDuplicates: true }
      );
    if (error) { console.error('song purchase save failed'); return json({ error: 'Could not save purchase.' }, 500); }

    return json({ purchased: true });
  } catch (err) {
    return json({ error: 'Something went wrong.' }, 500);
  }
});
