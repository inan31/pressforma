-- roles table (has_role() already exists and expects this)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- job quotations: admin can read everything
ALTER TABLE public.job_quotations
  ADD COLUMN IF NOT EXISTS created_by_email text;
ALTER TABLE public.job_quotations
  ALTER COLUMN created_by_email SET DEFAULT (auth.jwt() ->> 'email');

DROP POLICY IF EXISTS "Users read own job quotations" ON public.job_quotations;
CREATE POLICY "Read own job quotations or admin reads all" ON public.job_quotations
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- custom quotations move to the cloud
CREATE TABLE public.custom_quotations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  created_by_email text DEFAULT (auth.jwt() ->> 'email'),
  number text NOT NULL DEFAULT '',
  client_name text NOT NULL DEFAULT '',
  client_company text NOT NULL DEFAULT '',
  client_phone text NOT NULL DEFAULT '',
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  grand_total numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT custom_quotations_status_check CHECK (status IN ('draft','final'))
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.custom_quotations TO authenticated;
GRANT ALL ON public.custom_quotations TO service_role;
ALTER TABLE public.custom_quotations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Read own custom quotations or admin reads all" ON public.custom_quotations
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users insert own custom quotations" ON public.custom_quotations
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own custom quotations" ON public.custom_quotations
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own custom quotations" ON public.custom_quotations
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TRIGGER update_custom_quotations_updated_at
  BEFORE UPDATE ON public.custom_quotations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();