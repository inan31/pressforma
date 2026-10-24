CREATE TABLE public.subscription_plans (
  id text PRIMARY KEY,
  name text NOT NULL DEFAULT '',
  price numeric NOT NULL DEFAULT 0,
  per text NOT NULL DEFAULT '/ month',
  note text NOT NULL DEFAULT '',
  badge text NOT NULL DEFAULT '',
  features text[] NOT NULL DEFAULT '{}',
  enabled boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.subscription_plans TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subscription_plans TO authenticated;
GRANT ALL ON public.subscription_plans TO service_role;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads enabled plans" ON public.subscription_plans FOR SELECT TO anon, authenticated USING (enabled OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins insert plans" ON public.subscription_plans FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update plans" ON public.subscription_plans FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete plans" ON public.subscription_plans FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));