CREATE TABLE public.gang_layouts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  created_by_email text DEFAULT (auth.jwt() ->> 'email'),
  name text NOT NULL DEFAULT '',
  customer text NOT NULL DEFAULT '',
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  grand_total numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gang_layouts TO authenticated;
GRANT ALL ON public.gang_layouts TO service_role;
ALTER TABLE public.gang_layouts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own gang layouts or admin reads all" ON public.gang_layouts FOR SELECT TO authenticated
USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'));
CREATE POLICY "Users insert own gang layouts" ON public.gang_layouts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own gang layouts" ON public.gang_layouts FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own gang layouts" ON public.gang_layouts FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER update_gang_layouts_updated_at BEFORE UPDATE ON public.gang_layouts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();