CREATE TABLE public.job_quotations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  job_name text NOT NULL DEFAULT '',
  customer text NOT NULL DEFAULT '',
  copies text NOT NULL DEFAULT '',
  segments jsonb NOT NULL DEFAULT '[]'::jsonb,
  grand_total numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.job_quotations TO authenticated;
GRANT ALL ON public.job_quotations TO service_role;

ALTER TABLE public.job_quotations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own job quotations" ON public.job_quotations
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own job quotations" ON public.job_quotations
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own job quotations" ON public.job_quotations
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own job quotations" ON public.job_quotations
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_job_quotations_updated_at
  BEFORE UPDATE ON public.job_quotations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX job_quotations_user_updated_idx ON public.job_quotations (user_id, updated_at DESC);