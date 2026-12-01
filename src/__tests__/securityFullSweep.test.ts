import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import ts from 'typescript';
import { issueReceipt, verifyReceipt } from '../../supabase/functions/_shared/accessReceipts';
import { songStreamUrl, streamSong } from '../../supabase/functions/song-playback-url/stream';
import { songAlbumByPlan } from '../../supabase/functions/_shared/songAlbums';

const pending: Promise<unknown>[] = [];
beforeEach(() => { vi.stubGlobal('crypto', webcrypto); pending.length = 0; });
afterEach(async () => { await Promise.all(pending); vi.unstubAllGlobals(); });

function handler(name: string, admin: unknown, extra: Record<string, unknown> = {}) {
  const source = readFileSync(`supabase/functions/${name}/index.ts`, 'utf8').replace(/^import .*$/gm, '');
  const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  let serve: ((req: Request) => Promise<Response>) | undefined;
  const deps = { Deno: { env: { get: () => 'server-test-secret' }, serve: (fn: typeof serve) => { serve = fn; } }, EdgeRuntime: { waitUntil: (p: Promise<unknown>) => pending.push(p) }, createClient: () => admin, corsHeaders: {}, issueReceipt, verifyReceipt, songAlbumByPlan, ...extra };
  new Function(...Object.keys(deps), code)(...Object.values(deps));
  if (!serve) throw new Error('Missing handler');
  return serve;
}
const post = (body: unknown) => new Request('https://app.example/functions', { method: 'POST', headers: { Authorization: 'Bearer test', 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
function query(data: unknown) {
  const q: any = { maybeSingle: async () => ({ data }), then: (resolve: (v: unknown) => unknown) => Promise.resolve({ data, count: 5 }).then(resolve) };
  for (const m of ['select', 'eq', 'gte', 'upsert', 'insert', 'limit']) q[m] = vi.fn(() => q);
  return q;
}

describe('Complete security sweep regressions', () => {
  function passwordAccount(error: { code: string; message: string } | null, confirmed = false) {
    const insert = vi.fn(async () => ({ error: null }));
    const mailQuery = query(null);
    mailQuery.then = (resolve: (v: unknown) => unknown) => Promise.resolve({ count: 0 }).then(resolve);
    mailQuery.insert = insert;
    const signInWithPassword = vi.fn(async () => ({ error }));
    const admin = {
      rpc: async () => ({ data: 'existing-account' }),
      auth: {
        admin: { getUserById: async () => ({ data: { user: { id: 'existing-account', email: 'parent@example.com', email_confirmed_at: confirmed ? 'now' : null } } }) },
        signInWithPassword,
      },
      from: () => mailQuery,
    };
    return { admin, insert, signInWithPassword };
  }

  it('existing and new addresses receive identical signup response shapes without exposing existing account IDs', async () => {
    const accountId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    const send = vi.fn(() => query(null));
    const make = (existing: boolean) => handler('account-signup', { rpc: async () => ({ data: existing ? accountId : null }), auth: { admin: { createUser: async () => ({ data: { user: { id: accountId } } }) } }, from: send });
    const body = { action: 'signup', email: 'parent@example.com', password: 'test-password' };
    const oldResponse = await make(true)(post(body));
    const newResponse = await make(false)(post(body));
    expect([oldResponse.status, newResponse.status]).toEqual([200, 200]);
    const oldResult = await oldResponse.json(); const newResult = await newResponse.json();
    expect(Object.keys(oldResult)).toEqual(Object.keys(newResult));
    expect(oldResult.resend_receipt.length).toBe(newResult.resend_receipt.length);
    const oldClaims = await verifyReceipt('server-test-secret', 'signup-resend', oldResult.resend_receipt);
    expect(oldClaims?.userId).not.toBe(accountId);
    expect(oldClaims?.email).toBe('parent@example.com');
  });

  it('a receipt issued for an existing address cannot send confirmation mail', async () => {
    const send = vi.fn();
    const admin = { rpc: async () => ({ data: 'existing-account' }), auth: { admin: { getUserById: async () => ({ data: { user: null } }) } }, from: send };
    const serve = handler('account-signup', admin);
    const result = await (await serve(post({ action: 'signup', email: 'parent@example.com', password: 'test-password' }))).json();
    expect(await (await serve(post({ action: 'resend', email: 'parent@example.com', resend_receipt: result.resend_receipt }))).json()).toEqual({ ok: true });
    await Promise.all(pending);
    expect(send).not.toHaveBeenCalled();
  });

  it.each(['resend', 'signup'])('%s with the correct password sends a later-session confirmation', async action => {
    const { admin, insert, signInWithPassword } = passwordAccount({ code: 'email_not_confirmed', message: 'Email not confirmed' });
    const serve = handler('account-signup', admin);
    const mail = vi.fn(async () => new Response('ok'));
    vi.stubGlobal('fetch', mail);
    const response = await serve(post({ action, email: 'parent@example.com', password: 'original-password' }));
    expect(response.status).toBe(200);
    await Promise.all(pending);
    expect(signInWithPassword).toHaveBeenCalledWith({ email: 'parent@example.com', password: 'original-password' });
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ user_id: 'existing-account', token_hash: expect.any(String) }));
    expect(mail).toHaveBeenCalledTimes(1);
  });

  it('a wrong password cannot send a confirmation to another account', async () => {
    const { admin, insert, signInWithPassword } = passwordAccount({ code: 'invalid_credentials', message: 'Invalid login credentials' });
    const mail = vi.fn();
    vi.stubGlobal('fetch', mail);
    const response = await handler('account-signup', admin)(post({ action: 'resend', email: 'parent@example.com', password: 'wrong-password' }));
    expect(await response.json()).toEqual({ ok: true });
    await Promise.all(pending);
    expect(signInWithPassword).toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
    expect(mail).not.toHaveBeenCalled();
  });

  it('a confirmed repeat signup neither signs in nor sends another confirmation', async () => {
    const { admin, insert, signInWithPassword } = passwordAccount(null, true);
    const mail = vi.fn();
    vi.stubGlobal('fetch', mail);
    const response = await handler('account-signup', admin)(post({ action: 'signup', email: 'parent@example.com', password: 'original-password' }));
    expect(response.status).toBe(200);
    await Promise.all(pending);
    expect(signInWithPassword).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
    expect(mail).not.toHaveBeenCalled();
  });

  it('a song checkout identifier alone cannot make a Stripe lookup', async () => {
    const stripe = vi.fn();
    const admin = { auth: { getUser: async () => ({ data: { user: { id: 'u', email: 'buyer@example.com', email_confirmed_at: 'now' } } }) }, from: () => query(null) };
    const response = await handler('verify-song-purchase', admin, { Stripe: stripe })(post({ session_id: 'cs_test_1234567890' }));
    expect(await response.json()).toEqual({ purchased: false });
    expect(stripe).not.toHaveBeenCalled();
  });

  it.each(['another-user', 'another-session'])('checkout receipts reject %s before contacting Stripe', async mismatch => {
    const stripe = vi.fn();
    const admin = { auth: { getUser: async () => ({ data: { user: { id: 'u', email: 'buyer@example.com', email_confirmed_at: 'now' } } }) }, from: () => query(null) };
    const receipt = await issueReceipt('server-test-secret', 'song-checkout', { userId: mismatch === 'another-user' ? 'v' : 'u', sessionId: mismatch === 'another-session' ? 'cs_test_other12345' : 'cs_test_1234567890' }, 1000);
    expect(await (await handler('verify-song-purchase', admin, { Stripe: stripe })(post({ session_id: 'cs_test_1234567890', checkout_receipt: receipt }))).json()).toEqual({ purchased: false });
    expect(stripe).not.toHaveBeenCalled();
  });

  it('a buyer-issued receipt still verifies paid songs and records ownership', async () => {
    const retrieve = vi.fn(async () => ({ metadata: { userId: 'u', planId: 'songs-bundle' }, payment_status: 'paid' }));
    const saved = query(null); saved.then = (resolve: (v: unknown) => unknown) => Promise.resolve({ error: null }).then(resolve);
    const admin = { auth: { getUser: async () => ({ data: { user: { id: 'u', email: 'buyer@example.com', email_confirmed_at: 'now' } } }) }, from: () => saved };
    const Stripe = function () { return { checkout: { sessions: { retrieve } } }; };
    const receipt = await issueReceipt('server-test-secret', 'song-checkout', { userId: 'u', sessionId: 'cs_test_1234567890' }, 1000);
    const response = await handler('verify-song-purchase', admin, { Stripe })(post({ session_id: 'cs_test_1234567890', checkout_receipt: receipt }));
    expect(await response.json()).toEqual({ purchased: true });
    expect(retrieve).toHaveBeenCalledWith('cs_test_1234567890');
    expect(saved.upsert).toHaveBeenCalledWith(expect.objectContaining({ user_id: 'u', product: 'songs_bundle', stripe_session_id: 'cs_test_1234567890' }), expect.any(Object));
  });
});

describe('Full songs stop at the next request after access removal', () => {
  it.each([false, true])('rechecks current entitlement for download=%s', async download => {
    let active = true;
    const admin = { auth: { admin: { getUserById: async () => ({ data: { user: { email_confirmed_at: 'now' } } }) } }, rpc: async () => ({ data: active }), from: (table: string) => query(table === 'songs' ? { title: 'Song', storage_path: 'full.mp3' } : null) };
    vi.stubGlobal('fetch', vi.fn(async () => new Response('full-song', { headers: { 'Content-Type': 'audio/mpeg' } })));
    const url = await songStreamUrl('https://project.example', 'secret', 's', 'u', download);
    const first = await streamSong(new Request(url), admin, 'https://project.example', 'secret', {});
    expect(first.status).toBe(200);
    expect(first.headers.get('Cache-Control')).toContain('no-store');
    expect(Boolean(first.headers.get('Content-Disposition'))).toBe(download);
    expect(await first.text()).toBe('full-song');
    active = false;
    expect((await streamSong(new Request(url), admin, 'https://project.example', 'secret', {})).status).toBe(403);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(url).not.toContain('/storage/');
  });
});