import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import ts from 'typescript';
import { SONG_ALBUMS, ownsSongAlbum, songAlbumByKey, songAlbumByPlan } from '../../supabase/functions/_shared/songAlbums';
import { issueReceipt, verifyReceipt } from '../../supabase/functions/_shared/accessReceipts';
import { songStreamUrl, streamSong } from '../../supabase/functions/song-playback-url/stream';
import { publicSongPreviewPath } from '../../supabase/functions/_shared/songAccess';

beforeEach(() => vi.stubGlobal('crypto', webcrypto));
afterEach(() => vi.unstubAllGlobals());
function handler(name: string, admin: unknown, extra: Record<string, unknown> = {}) {
  const source = readFileSync(`supabase/functions/${name}/index.ts`, 'utf8').replace(/^import .*$/gm, '');
  const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  let serve: ((req: Request) => Promise<Response>) | undefined;
  const register = (fn: typeof serve) => { serve = fn; };
  const deps = { Deno: { env: { get: () => 'server-secret' }, serve: register }, serve: register, createClient: () => admin,
    corsHeaders: {}, SONG_ALBUMS, ownsSongAlbum, songAlbumByKey, songAlbumByPlan, issueReceipt, verifyReceipt, publicSongPreviewPath,
    songStreamUrl, isActiveSchoolStaff: async () => false, ...extra };
  new Function(...Object.keys(deps), code)(...Object.values(deps));
  if (!serve) throw new Error('Missing handler');
  return serve;
}
const post = (body: unknown) => new Request('https://app.test/functions', { method: 'POST', headers: { Authorization: 'Bearer account', 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
function query(data: unknown, count = 1) {
  const q: any = { maybeSingle: async () => ({ data }), then: (resolve: (v: unknown) => unknown) => Promise.resolve({ data, count }).then(resolve) };
  for (const method of ['select', 'eq', 'order', 'upsert', 'limit']) q[method] = vi.fn(() => q);
  return q;
}
const user = { id: 'buyer', email: 'buyer@example.test', email_confirmed_at: 'now' };

describe('Independent song albums', () => {
  it('Album 2 is a separate $99.99 one-time purchase', () => {
    expect(songAlbumByKey('album-2')).toMatchObject({ unitAmount: 9999, planId: 'songs-bundle-2', product: 'songs_bundle_vol2' });
  });
  it('legacy Album 1 ownership does not include Album 2', () => {
    expect(ownsSongAlbum('album-1', ['songs_bundle'])).toBe(true);
    expect(ownsSongAlbum('album-2', ['songs_bundle'])).toBe(false);
  });
  it('Album 2 ownership does not include Album 1', () => {
    expect(ownsSongAlbum('album-2', ['songs_bundle_vol2'])).toBe(true);
    expect(ownsSongAlbum('album-1', ['songs_bundle_vol2'])).toBe(false);
  });
  it('licensed school staff keep access to both albums, never unknown albums', () => {
    expect(SONG_ALBUMS.map(a => ownsSongAlbum(a.key, [], true))).toEqual([true, true]);
    expect(ownsSongAlbum('unknown', [], true)).toBe(false);
  });
  it('the catalog returns full URLs only for the purchased album', async () => {
    const tracks = SONG_ALBUMS.map(a => ({ id: a.key, album_key: a.key, title: a.title, storage_path: `tracks/${a.key}.mp3` }));
    const admin = { auth: { getUser: async () => ({ data: { user } }) }, rpc: async () => ({ data: false }),
      from: (table: string) => query(table === 'songs' ? tracks : [{ product: 'songs_bundle' }]) };
    const result = await (await handler('song-playback-url', admin)(post({}))).json();
    expect(result.purchasedAlbums).toEqual(['album-1']);
    expect(result.songs[0].fullUrl).toContain('ticket=');
    expect(result.songs[1]).toMatchObject({ fullUrl: null, downloadUrl: null });
  });
  it('Album 1 buyers cannot stream or download Album 2 even with a valid ticket', async () => {
    const purchase = query(null);
    const admin = { auth: { admin: { getUserById: async () => ({ data: { user } }) } }, rpc: async () => ({ data: false }),
      from: (table: string) => table === 'songs' ? query({ album_key: 'album-2', storage_path: 'tracks/song.mp3', title: 'Song' }) : purchase };
    const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
    for (const download of [false, true]) {
      const url = await songStreamUrl('https://project.test', 'secret', 'song', 'buyer', download);
      expect((await streamSong(new Request(url), admin, 'https://project.test', 'secret', {})).status).toBe(403);
    }
    expect(purchase.eq).toHaveBeenCalledWith('product', 'songs_bundle_vol2');
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('Album 2 checkout charges 9999 cents and records the selected album and signed license', async () => {
    const create = vi.fn(async (_params: Record<string, unknown>) => ({ id: 'cs_test_1234567890', url: 'https://checkout.test' }));
    const admin = { auth: { getUser: async () => ({ data: { user } }) }, from: (table: string) => query(null, table === 'songs' ? 3 : 0) };
    const Stripe = function () { return { customers: { list: async () => ({ data: [] }) }, checkout: { sessions: { create } } }; };
    const response = await handler('create-checkout', admin, { Stripe })(post({ planId: 'songs-bundle-2', licenceSignature: { name: 'Test Buyer', agreed: true } }));
    expect(response.status).toBe(200);
    const session = create.mock.calls[0]?.[0] as any;
    expect(session.line_items[0].price_data.unit_amount).toBe(9999);
    expect(session.mode).toBe('payment');
    expect(session.metadata).toMatchObject({ planId: 'songs-bundle-2', albumKey: 'album-2', userId: 'buyer', licenceSignedName: 'Test Buyer' });
    expect(session.success_url).toContain('planId=songs-bundle-2');
  });
  it('an unreleased Album 2 cannot open a checkout', async () => {
    const create = vi.fn();
    const admin = { auth: { getUser: async () => ({ data: { user } }) }, from: () => query(null, 0) };
    const Stripe = function () { return { customers: { list: async () => ({ data: [] }) }, checkout: { sessions: { create } } }; };
    expect((await handler('create-checkout', admin, { Stripe })(post({ planId: 'songs-bundle-2', licenceSignature: { name: 'Test Buyer', agreed: true } }))).status).toBe(409);
    expect(create).not.toHaveBeenCalled();
  });
  it('a paid Album 2 receipt grants only Album 2 ownership', async () => {
    const saved = query(null);
    const admin = { auth: { getUser: async () => ({ data: { user } }) }, from: () => saved };
    const retrieve = vi.fn(async () => ({ payment_status: 'paid', metadata: { planId: 'songs-bundle-2', userId: 'buyer' } }));
    const Stripe = function () { return { checkout: { sessions: { retrieve } } }; };
    const receipt = await issueReceipt('server-secret', 'song-checkout', { userId: 'buyer', sessionId: 'cs_test_1234567890' }, 10000);
    const result = await (await handler('verify-song-purchase', admin, { Stripe })(post({ planId: 'songs-bundle-2', session_id: 'cs_test_1234567890', checkout_receipt: receipt }))).json();
    expect(result.purchased).toBe(true);
    expect(saved.upsert).toHaveBeenCalledWith(expect.objectContaining({ product: 'songs_bundle_vol2' }), expect.any(Object));
  });
  it('an Album 1 Stripe payment cannot be claimed as Album 2', async () => {
    const saved = query(null);
    const admin = { auth: { getUser: async () => ({ data: { user } }) }, from: () => saved };
    const Stripe = function () { return { checkout: { sessions: { retrieve: async () => ({ payment_status: 'paid', metadata: { planId: 'songs-bundle', userId: 'buyer' } }) } } }; };
    const receipt = await issueReceipt('server-secret', 'song-checkout', { userId: 'buyer', sessionId: 'cs_test_1234567890' }, 10000);
    const result = await (await handler('verify-song-purchase', admin, { Stripe })(post({ planId: 'songs-bundle-2', session_id: 'cs_test_1234567890', checkout_receipt: receipt }))).json();
    expect(result.purchased).toBe(false);
    expect(saved.upsert).not.toHaveBeenCalled();
  });
  it('administrator uploads assign Album 2 and reject unknown albums', async () => {
    const saved = query(null);
    const admin = { auth: { getUser: async () => ({ data: { user } }) }, rpc: async () => ({ data: true }), from: () => saved };
    const handle = handler('admin-songs', admin);
    const song = { action: 'upsert', album_key: 'album-2', title: 'Song', storage_path: 'tracks/song.mp3' };
    expect((await handle(post(song))).status).toBe(200);
    expect(saved.upsert).toHaveBeenCalledWith(expect.objectContaining({ album_key: 'album-2' }));
    saved.upsert.mockClear();
    expect((await handle(post({ ...song, album_key: 'unknown' }))).status).toBe(400);
    expect(saved.upsert).not.toHaveBeenCalled();
  });
  it('older admin pages cannot move an existing song back to Album 1 by omitting its album', async () => {
    const saved = query(null);
    const admin = { auth: { getUser: async () => ({ data: { user } }) }, rpc: async () => ({ data: true }), from: () => saved };
    expect((await handler('admin-songs', admin)(post({ action: 'upsert', id: 'existing', title: 'Song', storage_path: 'tracks/song.mp3' }))).status).toBe(200);
    expect(saved.upsert).toHaveBeenCalledWith(expect.objectContaining({ id: 'existing', album_key: undefined }));
  });
});