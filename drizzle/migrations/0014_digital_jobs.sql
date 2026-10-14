CREATE TABLE public.digital_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  job_name text NOT NULL DEFAULT '',
  customer text NOT NULL DEFAULT '',
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  grand_total numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.digital_jobs TO authenticated;
GRANT ALL ON public.digital_jobs TO service_role;
ALTER TABLE public.digital_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY digital_own_select ON public.digital_jobs FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY digital_own_insert ON public.digital_jobs FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY digital_own_update ON public.digital_jobs FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY digital_own_delete ON public.digital_jobs FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE POLICY admin_read_only ON public.digital_jobs FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY active_account_insert_guard ON public.digital_jobs AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (public.account_is_active());
CREATE POLICY active_account_update_guard ON public.digital_jobs AS RESTRICTIVE FOR UPDATE TO authenticated USING (public.account_is_active()) WITH CHECK (public.account_is_active());
CREATE POLICY active_account_delete_guard ON public.digital_jobs AS RESTRICTIVE FOR DELETE TO authenticated USING (public.account_is_active());
CREATE TRIGGER digital_jobs_updated BEFORE UPDATE ON public.digital_jobs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();