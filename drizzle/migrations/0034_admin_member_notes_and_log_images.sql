CREATE TABLE public.admin_member_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  body text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_member_notes TO authenticated;
GRANT ALL ON public.admin_member_notes TO service_role;
ALTER TABLE public.admin_member_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage member notes" ON public.admin_member_notes FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin') AND length(body) <= 10000);
CREATE INDEX admin_member_notes_user ON public.admin_member_notes(user_id, created_at DESC);
CREATE TRIGGER admin_member_notes_updated BEFORE UPDATE ON public.admin_member_notes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
ALTER TABLE public.subscription_payments ADD COLUMN images text[] NOT NULL DEFAULT '{}';
CREATE POLICY "Admins read admin files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='admin-files' AND public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins upload admin files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='admin-files' AND public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins delete admin files" ON storage.objects FOR DELETE TO authenticated USING (bucket_id='admin-files' AND public.has_role(auth.uid(),'admin'));