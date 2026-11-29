import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { roleAllows, resolvePolicies } from '../../supabase/functions/school-portal/rules';
import { sharedSchoolInvite } from '../../supabase/functions/school-portal/invitations';
import { exactEmailPattern } from '../../supabase/functions/_shared/identityRules';

function setup(options: { allowed?: boolean; saveError?: boolean } = {}) {
  const upsert = vi.fn().mockResolvedValue({ error: options.saveError ? new Error('failed') : null });
  const invoke = vi.fn();
  const admin = {
    auth: { getUser: async () => ({ data: { user: { id: 'admin', email: 'admin@example.com', email_confirmed_at: 'now' } }, error: null }) },
    functions: { invoke },
    from: (table: string) => {
      const result = table === 'school_members' ? { data: options.allowed === false ? null : { id: 'member', role: 'school_admin', schools: { active: true } }, error: null }
        : table === 'user_roles' ? { data: options.allowed === false ? null : { role: 'admin' }, error: null }
        : table === 'schools' ? { data: { id: 'school', name: 'School' }, error: null }
        : { data: null, count: 0, error: null };
      let filters = 0;
      const q: Record<string, unknown> = {};
      for (const method of ['select', 'eq', 'gte', 'ilike', 'update']) q[method] = () => { if (method === 'ilike') filters++; return q; };
      q.insert = () => q;
      q.upsert = upsert;
      q.single = async () => result;
      q.maybeSingle = async () => filters ? { data: null, error: null } : result;
      q.then = (fn: (value: unknown) => unknown) => Promise.resolve(result).then(fn);
      return q;
    },
  };
  let serve: ((req: Request) => Promise<Response>) | undefined;
  const source = readFileSync('supabase/functions/school-portal/index.ts', 'utf8').replace(/^import .*$/gm, '');
  const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  const deps = { Deno: { env: { get: () => 'test' }, serve: (fn: typeof serve) => { serve = fn; } }, createClient: () => admin, corsHeaders: {}, Body: { safeParse: (data: unknown) => ({ success: true, data }) }, roleAllows, resolvePolicies, sharedSchoolInvite, exactEmailPattern };
  new Function(...Object.keys(deps), code)(...Object.values(deps));
  if (!serve) throw new Error('No handler');
  return { serve, invoke, upsert };
}

describe('Shared invitations never send automatic email', () => {
  for (const body of [
    { action: 'invite', school_id: 'school', email: 'staff@example.com', role: 'teacher' },
    { action: 'admin_school_save', name: 'School', contact_email: 'office@example.com', first_admin_email: 'first@example.com', active: true, seat_limit: 30 },
  ]) {
    it(`${body.action} saves and returns a manual link without sending mail`, async () => {
      const { serve, invoke, upsert } = setup();
      const response = await serve(new Request('https://test.invalid', { method: 'POST', headers: { Authorization: 'Bearer test', Origin: 'https://montessorilifeskillsapp.com' }, body: JSON.stringify(body) }));
      expect(response.status).toBe(200);
      expect((await response.json()).invitation).toEqual(sharedSchoolInvite('https://montessorilifeskillsapp.com'));
      expect(upsert).toHaveBeenCalledTimes(1);
      expect(invoke).not.toHaveBeenCalled();
    });
    it(`${body.action} still refuses callers without the required role`, async () => {
      const { serve, invoke, upsert } = setup({ allowed: false });
      const response = await serve(new Request('https://test.invalid', { method: 'POST', body: JSON.stringify(body) }));
      expect(response.status).toBe(403);
      expect(upsert).not.toHaveBeenCalled();
      expect(invoke).not.toHaveBeenCalled();
    });
  }
  it('does not offer a usable link when the first admin invitation fails to save', async () => {
    const { serve, invoke } = setup({ saveError: true });
    const response = await serve(new Request('https://test.invalid', { method: 'POST', body: JSON.stringify({ action: 'admin_school_save', name: 'School', contact_email: 'office@example.com', first_admin_email: 'first@example.com' }) }));
    const result = await response.json();
    expect(result.invitation.link).toBeNull();
    expect(result.invitation.error).toBeTruthy();
    expect(invoke).not.toHaveBeenCalled();
  });
});