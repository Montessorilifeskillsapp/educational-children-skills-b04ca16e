import { issueReceipt, verifyReceipt } from '../_shared/accessReceipts.ts';
import { isActiveSchoolStaff } from '../_shared/schoolStaff.ts';
import { songAlbumByKey } from '../_shared/songAlbums.ts';

export async function songEntitled(admin: any, userId: string, albumKey = 'album-1'): Promise<boolean> {
  const album = songAlbumByKey(albumKey);
  if (!album) return false;
  const { data: identity, error } = await admin.auth.admin.getUserById(userId);
  const user = identity?.user;
  if (error || !user?.email_confirmed_at || (user.banned_until && Date.parse(user.banned_until) > Date.now())) return false;
  const [{ data: role }, { data: purchase }] = await Promise.all([
    admin.rpc('has_role', { _user_id: userId, _role: 'admin' }),
    admin.from('song_purchases').select('id').eq('user_id', userId).eq('product', album.product).maybeSingle(),
  ]);
  return Boolean(role) || Boolean(purchase) || await isActiveSchoolStaff(admin, userId);
}

export async function songStreamUrl(base: string, secret: string, songId: string, userId: string, download = false) {
  const ticket = await issueReceipt(secret, 'song-stream', { songId, userId, download }, 60 * 60 * 1000);
  return `${base}/functions/v1/song-playback-url?ticket=${encodeURIComponent(ticket)}`;
}

export async function streamSong(req: Request, admin: any, base: string, secret: string, cors: Record<string, string>): Promise<Response> {
  const headers = { ...cors, 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' };
  const refuse = (status: number) => new Response(null, { status, headers });
  const claims = await verifyReceipt(secret, 'song-stream', new URL(req.url).searchParams.get('ticket'));
  if (!claims || typeof claims.songId !== 'string' || typeof claims.userId !== 'string' || typeof claims.download !== 'boolean') return refuse(403);
  const { data: song, error } = await admin.from('songs').select('storage_path, title, album_key').eq('id', claims.songId).eq('active', true).maybeSingle();
  if (error || !song?.storage_path) return refuse(404);
  if (!await songEntitled(admin, claims.userId, song.album_key ?? 'album-1')) return refuse(403);
  const path = String(song.storage_path).split('/');
  if (path.some(part => part === '..' || part === '.' || !part)) return refuse(400);
  const upstreamHeaders: Record<string, string> = { Authorization: `Bearer ${secret}`, apikey: secret };
  const range = req.headers.get('Range');
  if (range) {
    const match = /^bytes=(\d+)-(\d*)$/.exec(range);
    if (!match) return refuse(416);
    const start = Number(match[1]);
    const end = match[2] ? Math.min(Number(match[2]), start + 1024 * 1024 - 1) : start + 1024 * 1024 - 1;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end < start) return refuse(416);
    upstreamHeaders.Range = `bytes=${start}-${end}`;
  }
  const upstream = await fetch(`${base}/storage/v1/object/authenticated/songs/${path.map(encodeURIComponent).join('/')}`, { method: req.method, headers: upstreamHeaders, redirect: 'error' });
  if (!upstream.ok) return refuse(upstream.status === 416 ? 416 : 502);
  const responseHeaders = new Headers(headers);
  for (const name of ['Content-Type', 'Content-Length', 'Content-Range', 'Accept-Ranges']) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  if (claims.download) {
    const ext = path[path.length - 1]?.split('.').pop()?.replace(/[^a-z0-9]/gi, '') || 'mp3';
    const title = String(song.title).replace(/[^a-z0-9 \-]/gi, '').trim() || 'song';
    responseHeaders.set('Content-Disposition', `attachment; filename="${title} - Montessori Life Skills (Household License).${ext}"`);
  }
  responseHeaders.set('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges, Content-Disposition');
  return new Response(req.method === 'HEAD' ? null : upstream.body, { status: upstream.status, headers: responseHeaders });
}