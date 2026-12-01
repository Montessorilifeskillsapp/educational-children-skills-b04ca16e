import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import ts from 'typescript';
import { issueReceipt, verifyReceipt } from '../../supabase/functions/_shared/accessReceipts';
import { publicSongPreviewPath } from '../../supabase/functions/_shared/songAccess';
import { streamVideo, videoStreamUrl } from '../../supabase/functions/video-playback-url/stream';
import { SONG_ALBUMS, ownsSongAlbum } from '../../supabase/functions/_shared/songAlbums';

function handler(name: string, admin: unknown) {
  const source = readFileSync(`supabase/functions/${name}/index.ts`, 'utf8').replace(/^import .*$/gm, '');
  const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  let serve: ((request: Request) => Promise<Response>) | undefined;
  const deps = { EdgeRuntime: { waitUntil: (p: Promise<unknown>) => p }, Deno: { env: { get: () => 'server-test-secret' }, serve: (fn: typeof serve) => { serve = fn; } }, createClient: () => admin, corsHeaders: {}, issueReceipt, verifyReceipt, publicSongPreviewPath, SONG_ALBUMS, ownsSongAlbum, isActiveSchoolStaff: async () => false };
  new Function(...Object.keys(deps), code)(...Object.values(deps));
  if (!serve) throw new Error('Missing handler');
  return serve;
}
const post = (body: unknown) => new Request('https://app.example/functions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
function query(result: unknown) {
  const q: any = { then: (resolve: (v: unknown) => unknown) => Promise.resolve(result).then(resolve), maybeSingle: async () => result };
  for (const method of ['select', 'eq', 'gte', 'is', 'gt', 'order', 'limit']) q[method] = vi.fn(() => q);
  return q;
}
beforeEach(() => vi.stubGlobal('crypto', webcrypto));
afterEach(() => vi.unstubAllGlobals());

describe('Latest scan protections', () => {
  it('anonymous song responses never sign the full file as a missing preview', async () => {
    const createSignedUrl = vi.fn(async () => ({ data: { signedUrl: 'sample-url' } }));
    const song = { id: 'song', title: 'Song', storage_path: 'full.mp3', preview_path: null, cover_path: null };
    const admin = { from: () => query({ data: [song] }), storage: { from: () => ({ createSignedUrl }) } };
    const response = await handler('song-playback-url', admin)(post({}));
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.songs[0]).toMatchObject({ previewUrl: null, fullUrl: null, downloadUrl: null });
    expect(createSignedUrl).not.toHaveBeenCalled();
  });
  it('a separate sample may be public but a full-file alias may not', () => {
    expect(publicSongPreviewPath({ storage_path: 'full.mp3', preview_path: 'sample.mp3' })).toBe('sample.mp3');
    expect(publicSongPreviewPath({ storage_path: 'full.mp3', preview_path: '/full.mp3' })).toBeNull();
    expect(publicSongPreviewPath({ storage_path: 'full.mp3', preview_path: '%66ull.mp3' })).toBeNull();
  });
  it('an address alone cannot trigger confirmation resend or identity lookup', async () => {
    const rpc = vi.fn(); const from = vi.fn(); const getUserById = vi.fn();
    const response = await handler('account-signup', { rpc, from, auth: { admin: { getUserById } } })(post({ action: 'resend', email: 'victim@example.com' }));
    expect(await response.json()).toEqual({ ok: true });
    expect(rpc).not.toHaveBeenCalled();
    expect(from).not.toHaveBeenCalled();
    expect(getUserById).not.toHaveBeenCalled();
  });
  it('repeated signup cannot send mail to an existing unconfirmed account', async () => {
    const from = vi.fn();
    const response = await handler('account-signup', { rpc: async () => ({ data: 'victim' }), from })(post({ action: 'signup', email: 'victim@example.com', password: 'unrelated-password' }));
    expect(response.status).toBe(200);
    expect(from).not.toHaveBeenCalled();
  });
  it('only a valid creator receipt for the same email can resend', async () => {
    const getUserById = vi.fn(async () => ({ data: { user: { id: 'u', email: 'creator@example.com', email_confirmed_at: null } } }));
    const from = vi.fn(() => query({ count: 5 }));
    const serve = handler('account-signup', { auth: { admin: { getUserById } }, from });
    const receipt = await issueReceipt('server-test-secret', 'signup-resend', { userId: 'u', email: 'creator@example.com' }, 86400000);
    await serve(post({ action: 'resend', email: 'victim@example.com', resend_receipt: receipt }));
    expect(getUserById).not.toHaveBeenCalled();
    await serve(post({ action: 'resend', email: 'creator@example.com', resend_receipt: receipt }));
    expect(getUserById).toHaveBeenCalledWith('u');
    expect(from).toHaveBeenCalledWith('email_confirmation_requests');
  });
  it('forged, expired and cross-purpose receipts authorize nothing', async () => {
    const receipt = await issueReceipt('secret', 'signup-resend', { userId: 'u' }, 1000);
    expect(await verifyReceipt('wrong', 'signup-resend', receipt)).toBeNull();
    expect(await verifyReceipt('secret', 'video-stream', receipt)).toBeNull();
    const expired = await issueReceipt('secret', 'signup-resend', { userId: 'u' }, -1);
    expect(await verifyReceipt('secret', 'signup-resend', expired)).toBeNull();
    expect(await verifyReceipt('secret', 'signup-resend', 'forged.claims')).toBeNull();
  });
  it.each([0, 1, 4, 99])('retired child add-ons cannot create charges for quantity %i', async quantity => {
    const createClient = vi.fn();
    const response = await handler('update-child-addons', createClient)(post({ quantity }));
    expect(response.status).toBe(410);
    expect((await response.json()).code).toBe('addons_retired');
    expect(createClient).not.toHaveBeenCalled();
  });
});

describe('Revocable online video playback', () => {
  function setup() {
    let subscribed = true;
    const admin = {
      auth: { admin: { getUserById: async () => ({ data: { user: { id: 'u', email_confirmed_at: '2026-11-29' } } }) } },
      rpc: async () => ({ data: false }),
      from: (table: string) => query({ data: table === 'activity_videos' ? { storage_path: 'videos/lesson.mp4', free_preview: false } : table === 'subscribers' ? { subscribed, subscription_end: null } : [] }),
    };
    return { admin, revoke: () => { subscribed = false; } };
  }
  it('the same issued link is denied on the next request after access ends', async () => {
    const { admin, revoke } = setup();
    const fetcher = vi.fn(async (_url: string, _options: RequestInit) => new Response('video', { status: 206, headers: { 'Content-Type': 'video/mp4', 'Content-Range': 'bytes 0-4/5' } }));
    vi.stubGlobal('fetch', fetcher);
    const url = await videoStreamUrl('https://project.example', 'secret', 'lesson', 'u');
    const first = await streamVideo(new Request(url, { headers: { Range: 'bytes=0-' } }), admin, 'https://project.example', 'secret', {});
    expect(first.status).toBe(206);
    expect(first.headers.get('Cache-Control')).toContain('no-store');
    expect(fetcher.mock.calls[0]?.[1].headers).toMatchObject({ Range: 'bytes=0-1048575' });
    revoke();
    const next = await streamVideo(new Request(url, { headers: { Range: 'bytes=5-' } }), admin, 'https://project.example', 'secret', {});
    expect(next.status).toBe(403);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(url).not.toContain('/storage/');
  });
  it('an anonymous or forged ticket cannot fetch paid video bytes', async () => {
    const { admin } = setup(); const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
    const url = await videoStreamUrl('https://project.example', 'secret', 'lesson', null);
    expect((await streamVideo(new Request(url), admin, 'https://project.example', 'secret', {})).status).toBe(403);
    expect((await streamVideo(new Request('https://project.example?ticket=forged'), admin, 'https://project.example', 'secret', {})).status).toBe(403);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('an authorized deliberate offline download still reads the whole file', async () => {
    const { admin } = setup(); vi.stubGlobal('fetch', vi.fn(async () => new Response('whole-video', { headers: { 'Content-Type': 'video/mp4' } })));
    const url = await videoStreamUrl('https://project.example', 'secret', 'lesson', 'u');
    const response = await streamVideo(new Request(url), admin, 'https://project.example', 'secret', {});
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('whole-video');
  });
});