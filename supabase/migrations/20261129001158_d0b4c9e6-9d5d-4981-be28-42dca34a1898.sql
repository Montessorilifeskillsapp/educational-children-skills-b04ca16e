DROP POLICY "School admins read their school audit log" ON public.school_audit_log;
CREATE POLICY "School admins read their school audit log" ON public.school_audit_log
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.school_members m
    JOIN public.schools s ON s.id = m.school_id
    WHERE m.school_id = school_audit_log.school_id
      AND m.user_id = (SELECT auth.uid())
      AND m.role = 'school_admin'
      AND s.active));