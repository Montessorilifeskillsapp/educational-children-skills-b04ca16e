// Public mobile SDK keys only. RevenueCat secret REST credentials are never read
// by this public endpoint; revenuecat-sync keeps those exclusively server-side.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

function publicSdkKey(value: string | undefined, storePrefix: 'appl_' | 'goog_'): string | null {
  const key = value?.trim() ?? '';
  if (!key || /^(?:test_)?sk_/i.test(key)) return null;
  return key.startsWith(storePrefix) || key.startsWith('test_') ? key : null;
}

Deno.serve((req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }

  return new Response(JSON.stringify({
    ios: publicSdkKey(Deno.env.get('REVENUECAT_PUBLIC_IOS_SDK_KEY'), 'appl_'),
    android: publicSdkKey(Deno.env.get('REVENUECAT_PUBLIC_ANDROID_SDK_KEY'), 'goog_'),
  }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
});
