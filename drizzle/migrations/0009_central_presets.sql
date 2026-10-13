CREATE TABLE public.central_presets (
  kind text PRIMARY KEY CHECK (kind IN ('papers','plates','sizes','costGroups')),
  data jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.central_presets TO authenticated;
GRANT ALL ON public.central_presets TO service_role;
ALTER TABLE public.central_presets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active members read central" ON public.central_presets FOR SELECT TO authenticated USING (public.account_is_active());
CREATE POLICY "Admin inserts central" ON public.central_presets FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admin updates central" ON public.central_presets FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.central_price_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL,
  item_id text NOT NULL,
  name text NOT NULL DEFAULT '',
  old_price text NOT NULL DEFAULT '',
  new_price text NOT NULL DEFAULT '',
  changed_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.central_price_history TO authenticated;
GRANT ALL ON public.central_price_history TO service_role;
ALTER TABLE public.central_price_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active members read price history" ON public.central_price_history FOR SELECT TO authenticated USING (public.account_is_active());
CREATE POLICY "Admin inserts price history" ON public.central_price_history FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE INDEX central_price_history_time_idx ON public.central_price_history(changed_at DESC);