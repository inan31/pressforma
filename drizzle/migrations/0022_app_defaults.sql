CREATE TABLE public.app_defaults (id int PRIMARY KEY DEFAULT 1 CHECK (id = 1), data jsonb NOT NULL DEFAULT '{}'::jsonb, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE ON public.app_defaults TO authenticated;
GRANT ALL ON public.app_defaults TO service_role;
ALTER TABLE public.app_defaults ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed in read defaults" ON public.app_defaults FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin inserts defaults" ON public.app_defaults FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admin updates defaults" ON public.app_defaults FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));