import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  // Retired purchasing endpoint. Existing subscriptions remain readable elsewhere;
  // this endpoint must never create charges or change tier-based allowances.
  return json({ error: "Extra-child add-ons are no longer available. Family includes up to four children. Contact montessorilifeskills@gmail.com for help with an existing add-on.", code: "addons_retired" }, 410);
});
