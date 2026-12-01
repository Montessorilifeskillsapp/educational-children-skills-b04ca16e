import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { isActiveSchoolStaff } from '../_shared/schoolStaff.ts';
import { publicSongPreviewPath } from '../_shared/songAccess.ts';
import { SONG_ALBUMS, ownsSongAlbum } from '../_shared/songAlbums.ts';
import { songStreamUrl, streamSong } from './stream.ts';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const BUCKET = 'songs';
const SIGNED_URL_TTL = 10 * 60;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (!['POST', 'GET', 'HEAD'].includes(req.method)) return json({ error: 'Method not allowed' }, 405);
  try {
    const base = Deno.env.get('SUPABASE_URL');
    const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!base || !secret) return json({ error: 'Server not configured' }, 500);
    const admin = createClient(base, secret, { auth: { persistSession: false } });
    if (req.method === 'GET' || req.method === 'HEAD') return await streamSong(req, admin, base, secret, corsHeaders);
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const songId = typeof body.song_id === 'string' ? body.song_id : null;
    let userId: string | null = null;
    let fullAccess = false;
    let products: string[] = [];
    const authHeader = req.headers.get('Authorization');
    if (authHeader) {
      const { data: identity } = await admin.auth.getUser(authHeader.replace(/^Bearer\s+/i, ''));
      const user = identity?.user;
      if (user?.email_confirmed_at && !(user.banned_until && Date.parse(user.banned_until) > Date.now())) {
        userId = user.id;
        const [{ data: role }, { data: purchases, error: purchaseError }] = await Promise.all([
          admin.rpc('has_role', { _user_id: user.id, _role: 'admin' }),
          admin.from('song_purchases').select('product').eq('user_id', user.id),
        ]);
        if (purchaseError) return json({ error: 'Could not check album ownership' }, 500);
        products = (purchases ?? []).map(p => p.product);
        fullAccess = Boolean(role) || await isActiveSchoolStaff(admin, user.id);
      }
    }
    const purchasedAlbums = SONG_ALBUMS.filter(a => ownsSongAlbum(a.key, products, fullAccess)).map(a => a.key);
    const purchased = purchasedAlbums.length > 0;
    if (body.summary === true) {
      const { count, error } = await admin.from('songs').select('id', { count: 'exact', head: true }).eq('active', true);
      if (error) return json({ error: 'Could not load songs' }, 500);
      return json({ purchased, purchasedAlbums, count: count ?? 0 });
    }
    let query = admin.from('songs')
      .select('id, album_key, title, description, sort_order, storage_path, preview_path, preview_start_seconds, cover_path, duration_seconds, active')
      .eq('active', true).order('sort_order', { ascending: true });
    if (songId) query = query.eq('id', songId);
    const { data: songs, error } = await query;
    if (error) return json({ error: error.message }, 400);
    const enriched = await Promise.all((songs ?? []).map(async song => {
      const previewPath = publicSongPreviewPath(song);
      const previewUrl = previewPath ? (await admin.storage.from(BUCKET).createSignedUrl(previewPath, SIGNED_URL_TTL)).data?.signedUrl ?? null : null;
      const coverUrl = song.cover_path ? (await admin.storage.from(BUCKET).createSignedUrl(song.cover_path, SIGNED_URL_TTL)).data?.signedUrl ?? null : null;
      const allowed = ownsSongAlbum(song.album_key, products, fullAccess) && userId && song.storage_path;
      return {
        id: song.id, album_key: song.album_key, title: song.title, description: song.description,
        sort_order: song.sort_order, duration_seconds: song.duration_seconds, preview_start_seconds: song.preview_start_seconds,
        coverUrl, previewUrl,
        fullUrl: allowed && userId ? await songStreamUrl(base, secret, song.id, userId) : null,
        downloadUrl: allowed && userId ? await songStreamUrl(base, secret, song.id, userId, true) : null,
      };
    }));
    return json({ purchased, purchasedAlbums, songs: enriched, ...(songId ? { exists: enriched.length > 0 } : {}) });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
