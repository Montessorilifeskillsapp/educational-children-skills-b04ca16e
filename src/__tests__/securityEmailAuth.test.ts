import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const SERVICE_KEY = 'real-service-role-key-value';

// Execute the real email handler with the imports it needs supplied as arguments.
function emailHandler() {
  const source = readFileSync('supabase/functions/send-transactional-email/index.ts', 'utf8').replace(/^import .*$/gm, '');
  const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  let serve: ((request: Request) => Promise<Response>) | undefined;
  const deps: Record<string, unknown> = {
    Deno: {
      env: { get: (key: string) => (key === 'SUPABASE_SERVICE_ROLE_KEY' ? SERVICE_KEY : 'test-value') },
      serve: (fn: typeof serve) => { serve = fn; },
    },
    React: { createElement: vi.fn() },
    renderAsync: vi.fn(async () => ''),
    createClient: () => ({}),
    TEMPLATES: {},
    GMAIL_DAILY_LIMIT: 500,
    WARNING_SUBJECT: 'quota warning',
    quotaLevel: () => 'ok',
  };
  new Function(...Object.keys(deps), code)(...Object.values(deps));
  if (!serve) throw new Error('Handler did not register');
  return serve;
}

// A token anyone can build: unsigned, and its payload simply claims the service role.
const forgedToken = [
  btoa(JSON.stringify({ alg: 'none', typ: 'JWT' })),
  btoa(JSON.stringify({ role: 'service_role', sub: 'attacker' })),
  '',
].join('.');

const post = (authorization: string, body: unknown) =>
  new Request('https://test.invalid', { method: 'POST', headers: { Authorization: authorization, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

describe('Transactional email caller authentication', () => {
  it('rejects a self-made token that only claims the service role and sends nothing', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response('{}'));
    try {
      const response = await emailHandler()(post(`Bearer ${forgedToken}`, { templateName: 'family-notice', recipientEmail: 'victim@example.com', templateData: { title: 'x', body: 'y' } }));
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ error: 'forbidden' });
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it('rejects the public anon key', async () => {
    const response = await emailHandler()(post('Bearer public-anon-key', { templateName: 'family-notice' }));
    expect(response.status).toBe(403);
  });

  it('rejects a request with no credential at all', async () => {
    const response = await emailHandler()(new Request('https://test.invalid', { method: 'POST', body: '{}' }));
    expect(response.status).toBe(403);
  });

  it('accepts the real service-role key', async () => {
    // Unknown template proves the credential check passed: 404 comes from the template lookup, not the guard.
    const response = await emailHandler()(post(`Bearer ${SERVICE_KEY}`, { templateName: 'no-such-template' }));
    expect(response.status).toBe(404);
  });
});
