import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { isActiveSchoolStaff } from '../_shared/schoolStaff.ts';
import en from './vault/en.json' with { type: 'json' };
import es from './vault/es.json' with { type: 'json' };
import de from './vault/de.json' with { type: 'json' };
import zh from './vault/zh.json' with { type: 'json' };
import sw from './vault/sw.json' with { type: 'json' };
import hi from './vault/hi.json' with { type: 'json' };

/** Paid lesson text (keyed by hash), released only to accounts entitled to paid lessons. */
const VAULT: Record<string, Record<string, string>> = { en, es, de, zh, sw, hi };
const Body = z.object({ langs: z.array(z.enum(['en', 'es', 'de', 'zh', 'sw', 'hi'])).max(6).default(['en']) }).strict();

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  try {
    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);

    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    if (!token) return json({ entitled: false, reason: 'signed_out' });
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const { data: userData } = await admin.auth.getUser(token);
    const user = userData?.user;
    if (!user) return json({ entitled: false, reason: 'signed_out' });

    const { data: isAdmin } = await admin.rpc('has_role', { _user_id: user.id, _role: 'admin' });
    const { data: sub } = await admin.from('subscribers').select('subscribed, subscription_end').eq('user_id', user.id).maybeSingle();
    const notExpired = sub?.subscription_end ? new Date(sub.subscription_end).getTime() > Date.now() : true;
    const entitled = Boolean(isAdmin) || (Boolean(sub?.subscribed) && notExpired) || await isActiveSchoolStaff(admin, user.id);
    if (!entitled) return json({ entitled: false, reason: 'not_subscribed' });

    const langs = [...new Set(['en', ...parsed.data.langs])];
    return json({ entitled: true, text: Object.fromEntries(langs.map((l) => [l, VAULT[l]])) });
  } catch (err) {
    console.error('lesson-content failed', err instanceof Error ? err.message : String(err));
    return json({ error: 'Server error' }, 500);
  }
});
