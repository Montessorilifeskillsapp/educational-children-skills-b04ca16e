import Stripe from 'https://esm.sh/stripe@14.21.0';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

// Confirms a completed one-time Stripe checkout for the Songs collection and
// records ownership for the signed-in buyer. Follows the project's
// check-subscription pattern (query Stripe directly; no webhook needed).
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'unauthorized' }, 401);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { persistSession: false } }
    );

    const { data: userData } = await supabase.auth.getUser(authHeader.replace(/^Bearer\s+/i, ''));
    const user = userData?.user;
    if (!user?.email) return json({ error: 'unauthorized' }, 401);

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const sessionId = String(body.session_id ?? '').trim();
    // Only well-formed Stripe checkout session ids are looked up.
    if (!/^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(sessionId)) return json({ purchased: false }, 200);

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
    if (session.metadata?.planId !== 'songs-bundle' || session.payment_status !== 'paid'
        || session.metadata?.userId !== user.id) {
      return json({ purchased: false }, 200);
    }

    const { error } = await supabase
      .from('song_purchases')
      .upsert(
        {
          user_id: user.id,
          email: user.email,
          product: 'songs_bundle',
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
