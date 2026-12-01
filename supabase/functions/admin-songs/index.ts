import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { adminSongStreamUrl, streamAdminSong } from './stream.ts';
import { songAlbumByKey } from '../_shared/songAlbums.ts';
import { album2Drafts, album2ImportComplete } from './album2Import.ts';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const BUCKET = 'songs';
const MIME_ALIASES: Record<string, string> = {
  'audio/x-m4a': 'audio/mp4', 'audio/m4a': 'audio/mp4', 'audio/x-wav': 'audio/wav', 'audio/wave': 'audio/wav',
  'audio/vnd.wave': 'audio/wav', 'audio/mp3': 'audio/mpeg', 'audio/x-aac': 'audio/aac', 'audio/x-flac': 'audio/flac',
  'audio/vorbis': 'audio/ogg', 'image/jpg': 'image/jpeg', 'image/pjpeg': 'image/jpeg', 'video/x-quicktime': 'video/quicktime',
};
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const ALLOWED_FILES: Record<string, Record<string, string>> = {
  full: {
    mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', flac: 'audio/flac',
  },
  preview: {
    mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', flac: 'audio/flac',
  },
  cover: { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' },
};

function safeSegment(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9.-]+/g, '-').replace(/^-+|-+$/g, '');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (!['POST', 'GET', 'HEAD'].includes(req.method)) return json({ error: 'Method not allowed' }, 405);

  try {
    const base = Deno.env.get('SUPABASE_URL');
    const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!base || !secret) return json({ error: 'Server not configured' }, 500);
    const admin = createClient(base, secret, { auth: { persistSession: false } });
    if (req.method === 'GET' || req.method === 'HEAD') return await streamAdminSong(req, admin, base, secret, corsHeaders);

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'Unauthorized' }, 401);

    const { data: userData } = await admin.auth.getUser(authHeader.replace(/^Bearer\s+/i, ''));
    const user = userData?.user;
    if (!user) return json({ error: 'Unauthorized' }, 401);

    // The role is checked on the actual upload request. No reusable upload token
    // is issued, so removing an administrator takes effect before the next file.
    const { data: isAdmin } = await admin.rpc('has_role', { _user_id: user.id, _role: 'admin' });
    if (!isAdmin) return json({ error: 'Forbidden' }, 403);

    const uploadAction = new URL(req.url).searchParams.get('action');
    if (uploadAction === 'upload') {
      const params = new URL(req.url).searchParams;
      const kind = params.get('kind') ?? 'full';
      const extension = safeSegment(params.get('extension') ?? (kind === 'cover' ? 'jpg' : kind === 'preview' ? 'wav' : 'mp3'));
      const expectedType = ALLOWED_FILES[kind]?.[extension];
      if (!expectedType) return json({ error: 'Unsupported file type' }, 400);
      const rawType = req.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() ?? '';
      const contentType = MIME_ALIASES[rawType] ?? rawType;
      if (contentType !== expectedType) return json({ error: `File content must be ${expectedType}` }, 400);
      const contentLength = Number(req.headers.get('Content-Length'));
      if (!Number.isSafeInteger(contentLength) || contentLength <= 0) return json({ error: 'A known, non-empty file size is required' }, 400);
      if (contentLength > MAX_FILE_BYTES) return json({ error: 'File exceeds the 50 MB limit' }, 413);
      if (!req.body) return json({ error: 'File is required' }, 400);

      const folder = kind === 'cover' ? 'covers' : kind === 'preview' ? 'previews' : 'tracks';
      const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
      const { error } = await admin.storage.from(BUCKET).upload(path, req.body, { contentType: expectedType, upsert: false });
      if (error) return json({ error: error.message }, 400);
      return json({ path });
    }

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(body.action ?? 'list');

    if (action === 'album-2-drafts') return json({ drafts: album2Drafts });

    if (action === 'publish-album-2-import') {
      const ids = album2Drafts.map(draft => draft.id);
      const { data: rows, error: readError } = await admin.from('songs')
        .select('id, album_key, storage_path, preview_path').eq('album_key', 'album-2').in('id', ids);
      if (readError) return json({ error: readError.message }, 400);
      if (!album2ImportComplete(rows ?? [])) return json({ error: 'All ten songs and their separate previews must be uploaded before publishing Album 2.' }, 409);
      const { error } = await admin.from('songs').update({ active: true, updated_at: new Date().toISOString() })
        .eq('album_key', 'album-2').in('id', ids);
      if (error) return json({ error: error.message }, 400);
      return json({ published: true });
    }

    if (action === 'list') {
      const { data, error } = await admin
        .from('songs')
        .select('*')
        .order('sort_order', { ascending: true });
      if (error) return json({ error: error.message }, 400);
      return json({ songs: data ?? [] });
    }

    if (action === 'purchases') {
      const { data, error } = await admin
        .from('song_purchases')
        .select('user_id, email, product, stripe_session_id, purchased_at')
        .order('purchased_at', { ascending: false })
        .limit(10000);
      if (error) return json({ error: error.message }, 400);
      return json({ purchases: data ?? [] });
    }

    if (action === 'full-url') {
      const path = String(body.path ?? '');
      if (!path.startsWith('tracks/') || path.split('/').some(part => part === '..' || part === '.' || !part)) {
        return json({ error: 'Invalid track path' }, 400);
      }
      return json({ url: await adminSongStreamUrl(base, secret, path, user.id) });
    }

    if (action === 'upsert') {
      const title = String(body.title ?? '').trim();
      const storagePath = String(body.storage_path ?? '').trim();
      if (!title) return json({ error: 'title is required' }, 400);
      if (!storagePath) return json({ error: 'storage_path is required' }, 400);
      const album = songAlbumByKey(body.album_key ?? 'album-1');
      if (!album) return json({ error: 'Invalid song album' }, 400);

      const row = {
        album_key: body.album_key !== undefined || !body.id ? album.key : undefined,
        id: body.id ? String(body.id) : undefined,
        title,
        description: body.description ? String(body.description) : null,
        sort_order: Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0,
        storage_path: storagePath,
        preview_path: body.preview_path ? String(body.preview_path) : null,
        preview_start_seconds: Number.isFinite(Number(body.preview_start_seconds)) ? Number(body.preview_start_seconds) : 0,
        cover_path: body.cover_path ? String(body.cover_path) : null,
        duration_seconds: body.duration_seconds ? Number(body.duration_seconds) : null,
        active: body.active !== false,
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await admin.from('songs').upsert(row).select().maybeSingle();
      if (error) return json({ error: error.message }, 400);
      return json({ song: data });
    }

    if (action === 'delete') {
      const id = String(body.id ?? '').trim();
      if (!id) return json({ error: 'id is required' }, 400);

      const { data: existing } = await admin
        .from('songs')
        .select('storage_path, preview_path, cover_path')
        .eq('id', id)
        .maybeSingle();

      const paths = [existing?.storage_path, existing?.preview_path, existing?.cover_path].filter(Boolean) as string[];
      if (paths.length) await admin.storage.from(BUCKET).remove(paths);

      const { error } = await admin.from('songs').delete().eq('id', id);
      if (error) return json({ error: error.message }, 400);
      return json({ success: true });
    }

    return json({ error: `Unknown action: ${action}` }, 400);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
