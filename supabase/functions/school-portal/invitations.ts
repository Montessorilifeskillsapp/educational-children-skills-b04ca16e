// Invites sent from the live site link to the live site; anything else (editor preview,
// preview domains) links to the shareable preview where the portal already exists.
export function portalBase(origin: string | null | undefined): string {
  const prod = 'https://montessorilifeskillsapp.com'
  const preview = 'https://id-preview--cad132a6-4b28-41b0-93d9-ba4b9938bbc8.lovable.app'
  try {
    const host = new URL(origin ?? '').hostname
    if (host === 'montessorilifeskillsapp.com' || host === 'www.montessorilifeskillsapp.com' || host === 'educational-children-skills.lovable.app') return prod
    if (host) return preview
  } catch { /* no usable origin */ }
  return preview
}

// Links carry no credentials; confirmed invited-email ownership grants membership.
export function sharedSchoolInvite(origin?: string | null) {
  return { delivery: 'shared_link' as const, link: `${portalBase(origin)}/auth?redirect=%2Fschool`, error: null };
}

// Never consume an invitation before its membership write succeeds.
// deno-lint-ignore no-explicit-any
export async function acceptSchoolInvite(admin: any, inv: { id: string; school_id: string; role: string; classroom_ids?: string[] | null }, uid: string, email: string) {
  const { data: existing, error: lookupError } = await admin.from('school_members').select('id').eq('school_id', inv.school_id).eq('user_id', uid).maybeSingle();
  if (lookupError) throw lookupError;
  if (!existing) {
    const { data: prof, error: profileError } = await admin.from('user_profiles').select('full_name').eq('user_id', uid).maybeSingle();
    if (profileError) throw profileError;
    const { error } = await admin.from('school_members').insert({ school_id: inv.school_id, user_id: uid, email, role: inv.role, full_name: prof?.full_name ?? null });
    if (error) throw error;
  }
  const rooms = inv.classroom_ids ?? [];
  if (rooms.length && inv.role !== 'school_admin') {
    const { data: member, error: memberError } = await admin.from('school_members').select('id').eq('school_id', inv.school_id).eq('user_id', uid).single();
    if (memberError) throw memberError;
    const { data: valid, error: roomError } = await admin.from('classrooms').select('id').eq('school_id', inv.school_id).in('id', rooms);
    if (roomError) throw roomError;
    const rows = (valid ?? []).map((c: { id: string }) => ({ classroom_id: c.id, member_id: member.id }));
    if (rows.length) { const { error: assignError } = await admin.from('classroom_staff').upsert(rows); if (assignError) throw assignError; }
  }
  const { error } = await admin.from('school_invites').update({ accepted_at: new Date().toISOString() }).eq('id', inv.id);
  if (error) throw error;
}