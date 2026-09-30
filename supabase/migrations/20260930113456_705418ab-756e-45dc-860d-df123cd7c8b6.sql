CREATE TABLE public.magazine_plans (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  created_by_email text DEFAULT (auth.jwt() ->> 'email'),
  name text NOT NULL DEFAULT '',
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  grand_total numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.magazine_plans TO authenticated;
GRANT ALL ON public.magazine_plans TO service_role;
ALTER TABLE public.magazine_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own magazine plans or admin reads all" ON public.magazine_plans FOR SELECT TO authenticated
USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'));
CREATE POLICY "Users insert own magazine plans" ON public.magazine_plans FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own magazine plans" ON public.magazine_plans FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own magazine plans" ON public.magazine_plans FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER update_magazine_plans_updated_at BEFORE UPDATE ON public.magazine_plans FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();