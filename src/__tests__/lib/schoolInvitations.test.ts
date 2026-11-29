import { describe, it, expect, vi } from 'vitest';
import { acceptSchoolInvite, sharedSchoolInvite } from '../../../supabase/functions/school-portal/invitations';

describe('school invitation delivery', () => {
  it('returns a shared sign-in link without granting membership', () => {
    expect(sharedSchoolInvite('https://montessorilifeskillsapp.com')).toEqual({ delivery: 'shared_link', link: 'https://montessorilifeskillsapp.com/auth?redirect=%2Fschool', error: null });
  });
  it('never creates a link to a caller-controlled host', () => {
    expect(new URL(sharedSchoolInvite('https://attacker.example').link).hostname).toBe('id-preview--cad132a6-4b28-41b0-93d9-ba4b9938bbc8.lovable.app');
  });
});

describe('school invitation acceptance', () => {
  function setup(existing: boolean, insertError: Error | null = null) {
    const insert = vi.fn().mockResolvedValue({ error: insertError });
    const update = vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: null }) });
    const query = { eq: () => query, maybeSingle: async () => ({ data: existing ? { id: 'member' } : null, error: null }) };
    const admin = { from: (table: string) => table === 'school_members' ? { select: () => query, insert } : table === 'user_profiles' ? { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { full_name: 'Staff' }, error: null }) }) }) } : { update } };
    return { admin, insert, update };
  }
  const inv = { id: 'invite', school_id: 'school', role: 'teacher' };
  it('leaves the invitation pending when membership creation fails', async () => {
    const { admin, update } = setup(false, new Error('Write failed'));
    await expect(acceptSchoolInvite(admin, inv, 'user', 'staff@example.com')).rejects.toThrow('Write failed');
    expect(update).not.toHaveBeenCalled();
  });
  it('preserves the role of an existing school member', async () => {
    const { admin, insert, update } = setup(true);
    await acceptSchoolInvite(admin, inv, 'user', 'staff@example.com');
    expect(insert).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledTimes(1);
  });
  it('accepts only after writing the invited membership', async () => {
    const { admin, insert, update } = setup(false);
    await acceptSchoolInvite(admin, inv, 'user', 'staff@example.com');
    expect(insert).toHaveBeenCalledWith({ school_id: 'school', user_id: 'user', email: 'staff@example.com', role: 'teacher', full_name: 'Staff' });
    expect(insert.mock.invocationCallOrder[0]).toBeLessThan(update.mock.invocationCallOrder[0]);
  });
});
describe('invitation classrooms', () => {
  it('assigns only classrooms from the inviting school when accepted', async () => {
    const upsert = vi.fn().mockResolvedValue({ error: null });
    const update = vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: null }) });
    const q: any = { eq: () => q, maybeSingle: async () => ({ data: { id: 'member' }, error: null }), single: async () => ({ data: { id: 'member' }, error: null }) };
    const admin = { from: (t: string) => t === 'school_members' ? { select: () => q }
      : t === 'classrooms' ? { select: () => ({ eq: () => ({ in: async () => ({ data: [{ id: 'room-a' }], error: null }) }) }) }
      : t === 'classroom_staff' ? { upsert } : { update } };
    await acceptSchoolInvite(admin, { id: 'i', school_id: 's', role: 'teacher', classroom_ids: ['room-a', 'other-school-room'] }, 'u', 'e@x.com');
    expect(upsert).toHaveBeenCalledWith([{ classroom_id: 'room-a', member_id: 'member' }]);
    expect(update).toHaveBeenCalledTimes(1);
  });
});
