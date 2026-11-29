import { issueReceipt, verifyReceipt } from '../_shared/accessReceipts.ts';

export async function adminSongStreamUrl(base: string, secret: string, path: string, userId: string) {
  const ticket = await issueReceipt(secret, 'admin-song-stream', { path, userId }, 60 * 60 * 1000);
  return `${base}/functions/v1/admin-songs?ticket=${encodeURIComponent(ticket)}`;
}

// A ticket identifies the requested track, but the administrator role is checked
// again for every request. Removing the role therefore ends playback immediately.
export async function streamAdminSong(req: Request, admin: any, base: string, secret: string, cors: Record<string, string>): Promise<Response> {
  const headers = { ...cors, 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' };
  const refuse = (status: number) => new Response(null, { status, headers });
  const claims = await verifyReceipt(secret, 'admin-song-stream', new URL(req.url).searchParams.get('ticket'));
  if (!claims || typeof claims.path !== 'string' || typeof claims.userId !== 'string') return refuse(403);

  const [{ data: identity }, { data: isAdmin }] = await Promise.all([
    admin.auth.admin.getUserById(claims.userId),
    admin.rpc('has_role', { _user_id: claims.userId, _role: 'admin' }),
  ]);
  const user = identity?.user;
  if (!isAdmin || !user?.email_confirmed_at || (user.banned_until && Date.parse(user.banned_until) > Date.now())) return refuse(403);

  if (!claims.path.startsWith('tracks/')) return refuse(400);
  const path = claims.path.split('/');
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
  responseHeaders.set('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges');
  return new Response(req.method === 'HEAD' ? null : upstream.body, { status: upstream.status, headers: responseHeaders });
}
