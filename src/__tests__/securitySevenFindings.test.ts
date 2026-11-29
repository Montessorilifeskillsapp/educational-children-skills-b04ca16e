import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import ts from 'typescript';
import { issueReceipt, verifyReceipt } from '../../supabase/functions/_shared/accessReceipts';
import { adminSongStreamUrl, streamAdminSong } from '../../supabase/functions/admin-songs/stream';

function handler(name: string, admin: unknown, env: Record<string, string> = {}) {
  const source = readFileSync(`supabase/functions/${name}/index.ts`, 'utf8').replace(/^import .*$/gm, '');
  const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  let serve: ((req: Request) => Promise<Response>) | undefined;
  const deps = {
    Deno: { env: { get: (key: string) => env[key] ?? 'server-test-secret' }, serve: (fn: typeof serve) => { serve = fn; } },
    createClient: () => admin,
    corsHeaders: {},
    issueReceipt,
    verifyReceipt,
    adminSongStreamUrl,
    streamAdminSong,
  };
  new Function(...Object.keys(deps), code)(...Object.values(deps));
  if (!serve) throw new Error('Missing handler');
  return serve;
}

function uploadRequest(functionName: string, params: Record<string, string>, contentType: string, size = 4) {
  const query = new URLSearchParams({ action: 'upload', ...params });
  return new Request(`https://app.example/functions/v1/${functionName}?${query}`, {
    method: 'POST',
    headers: { Authorization: 'Bearer test', 'Content-Type': contentType, 'Content-Length': String(size) },
    body: new Uint8Array(size),
  });
}

function mediaAdmin(role = true) {
  const upload = vi.fn(async () => ({ error: null }));
  const admin = {
    auth: { getUser: async () => ({ data: { user: { id: 'admin-user' } } }) },
    rpc: async () => ({ data: role }),
    storage: { from: () => ({ upload }) },
  };
  return { admin, upload };
}

beforeEach(() => vi.stubGlobal('crypto', webcrypto));
afterEach(() => vi.unstubAllGlobals());

describe('RevenueCat credentials stay server-only', () => {
  it('does not expose either existing secret key through public configuration', async () => {
    const serve = handler('revenuecat-config', null, {
      REVENUECAT_IOS_API_KEY: 'sk_live_ios',
      REVENUECAT_ANDROID_API_KEY: 'sk_live_android',
    });
    const response = await serve(new Request('https://app.example/functions/v1/revenuecat-config', { method: 'POST' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ios: null, android: null });
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  it('refuses secret-shaped values even if pasted into the public SDK settings', async () => {
    const serve = handler('revenuecat-config', null, {
      REVENUECAT_PUBLIC_IOS_SDK_KEY: 'test_sk_secret',
      REVENUECAT_PUBLIC_ANDROID_SDK_KEY: 'sk_live_secret',
    });
    expect(await (await serve(new Request('https://app.example/functions/v1/revenuecat-config', { method: 'POST' }))).json()).toEqual({ ios: null, android: null });
  });

  it('returns only explicitly separate public store SDK keys', async () => {
    const serve = handler('revenuecat-config', null, {
      REVENUECAT_PUBLIC_IOS_SDK_KEY: 'appl_public',
      REVENUECAT_PUBLIC_ANDROID_SDK_KEY: 'goog_public',
    });
    expect(await (await serve(new Request('https://app.example/functions/v1/revenuecat-config', { method: 'POST' }))).json()).toEqual({ ios: 'appl_public', android: 'goog_public' });
  });
});

describe('Administrator uploads require permission on the actual file request', () => {
  it.each([
    ['admin-activity-videos', { skill_id: 'pouring-water', kind: 'video', extension: 'mp4' }, 'video/mp4', 'videos/pouring-water-'],
    ['admin-songs', { kind: 'full', extension: 'mp3' }, 'audio/mpeg', 'tracks/'],
    ['admin-songs', { kind: 'cover', extension: 'png' }, 'image/png', 'covers/'],
  ])('%s streams an allowed file directly to storage without issuing a token', async (name, params, type, prefix) => {
    const { admin, upload } = mediaAdmin();
    const response = await handler(name, admin)(uploadRequest(name, params, type));
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.path).toContain(prefix);
    expect(result).not.toHaveProperty('token');
    expect(result).not.toHaveProperty('signedUrl');
    expect(upload).toHaveBeenCalledWith(result.path, expect.anything(), { contentType: type, upsert: false });
  });

  it.each([
    ['admin-activity-videos', { skill_id: 'pouring-water', kind: 'video', extension: 'mp4' }, 'video/mp4'],
    ['admin-songs', { kind: 'full', extension: 'mp3' }, 'audio/mpeg'],
  ])('%s rejects a removed administrator before reading or storing the file', async (name, params, type) => {
    const { admin, upload } = mediaAdmin(false);
    const response = await handler(name, admin)(uploadRequest(name, params, type));
    expect(response.status).toBe(403);
    expect(upload).not.toHaveBeenCalled();
  });

  it.each([
    ['admin-activity-videos', { skill_id: 'pouring-water', kind: 'video', extension: 'html' }, 'text/html'],
    ['admin-songs', { kind: 'full', extension: 'exe' }, 'application/octet-stream'],
  ])('%s rejects a disallowed file type', async (name, params, type) => {
    const { admin, upload } = mediaAdmin();
    const response = await handler(name, admin)(uploadRequest(name, params, type));
    expect(response.status).toBe(400);
    expect(upload).not.toHaveBeenCalled();
  });

  it.each([
    ['admin-activity-videos', { skill_id: 'pouring-water', kind: 'video', extension: 'mp4' }, 'video/mp4'],
    ['admin-songs', { kind: 'full', extension: 'mp3' }, 'audio/mpeg'],
  ])('%s rejects files above 50 MB before upload', async (name, params, type) => {
    const { admin, upload } = mediaAdmin();
    const response = await handler(name, admin)(uploadRequest(name, params, type, 50 * 1024 * 1024 + 1));
    expect(response.status).toBe(413);
    expect(upload).not.toHaveBeenCalled();
  });
});

describe('Administrator full-song access ends with the role', () => {
  it('rechecks the current administrator role on every request for the same link', async () => {
    let role = true;
    const admin = {
      auth: { admin: { getUserById: async () => ({ data: { user: { email_confirmed_at: 'now' } } }) } },
      rpc: async () => ({ data: role }),
    };
    const fetcher = vi.fn(async () => new Response('full-song', { headers: { 'Content-Type': 'audio/mpeg' } }));
    vi.stubGlobal('fetch', fetcher);
    const url = await adminSongStreamUrl('https://project.example', 'secret', 'tracks/song.mp3', 'admin-user');
    const first = await streamAdminSong(new Request(url), admin, 'https://project.example', 'secret', {});
    expect(first.status).toBe(200);
    expect(await first.text()).toBe('full-song');
    expect(first.headers.get('Cache-Control')).toContain('no-store');
    role = false;
    expect((await streamAdminSong(new Request(url), admin, 'https://project.example', 'secret', {})).status).toBe(403);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(url).not.toContain('/storage/');
  });
});
