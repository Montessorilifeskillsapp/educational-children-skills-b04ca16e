import { issueReceipt, verifyReceipt } from '../_shared/accessReceipts.ts';
import { isActiveSchoolStaff } from '../_shared/schoolStaff.ts';

// Each new media request rechecks the account and current entitlement. No storage
// signing credential or direct paid storage URL is returned to the browser.
export async function videoEntitled(admin: any, userId: string | null): Promise<boolean> {
  if (!userId) return false;
  const { data: identity, error } = await admin.auth.admin.getUserById(userId);
  if (error || !identity?.user?.email_confirmed_at || (identity.user.banned_until && Date.parse(identity.user.banned_until) > Date.now())) return false;
  const [{ data: role }, { data: sub }] = await Promise.all([
    admin.rpc('has_role', { _user_id: userId, _role: 'admin' }),
    admin.from('subscribers').select('subscribed, subscription_end').eq('user_id', userId).maybeSingle(),
  ]);
  return Boolean(role) || Boolean(sub?.subscribed && (!sub.subscription_end || Date.parse(sub.subscription_end) > Date.now())) || await isActiveSchoolStaff(admin, userId);
}

export async function videoStreamUrl(base: string, secret: string, skillId: string, userId: string | null) {
  const ticket = await issueReceipt(secret, 'video-stream', { skillId, userId }, 60 * 60 * 1000);
  return `${base}/functions/v1/video-playback-url?ticket=${encodeURIComponent(ticket)}`;
}

export async function streamVideo(req: Request, admin: any, base: string, secret: string, cors: Record<string, string>): Promise<Response> {
  const headers = { ...cors, 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' };
  const refuse = (status: number) => new Response(null, { status, headers });
  const claims = await verifyReceipt(secret, 'video-stream', new URL(req.url).searchParams.get('ticket'));
  if (!claims || typeof claims.skillId !== 'string' || (claims.userId !== null && typeof claims.userId !== 'string')) return refuse(403);
  const { data: video, error } = await admin.from('activity_videos').select('storage_path, free_preview').eq('skill_id', claims.skillId).eq('active', true).maybeSingle();
  if (error || !video) return refuse(404);
  if (!video.free_preview && !await videoEntitled(admin, claims.userId as string | null)) return refuse(403);
  const path = String(video.storage_path).split('/');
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
  const upstream = await fetch(`${base}/storage/v1/object/authenticated/activity-videos/${path.map(encodeURIComponent).join('/')}`, { method: req.method, headers: upstreamHeaders, redirect: 'error' });
  if (!upstream.ok) return refuse(upstream.status === 416 ? 416 : 502);
  const responseHeaders = new Headers(headers);
  for (const name of ['Content-Type', 'Content-Length', 'Content-Range', 'Accept-Ranges']) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  responseHeaders.set('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges');
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}