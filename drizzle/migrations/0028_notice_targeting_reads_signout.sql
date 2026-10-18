ALTER TABLE public.notices ADD COLUMN IF NOT EXISTS audience text NOT NULL DEFAULT 'all';
ALTER TABLE public.notices ADD COLUMN IF NOT EXISTS target_ids uuid[] NOT NULL DEFAULT '{}';

CREATE OR REPLACE FUNCTION public.notice_visible(p_audience text, p_targets uuid[]) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE p_audience
    WHEN 'all' THEN true
    WHEN 'selected' THEN auth.uid() = ANY(p_targets)
    WHEN 'hold' THEN EXISTS (SELECT 1 FROM account_access a WHERE a.user_id = auth.uid() AND a.status = 'hold')
    WHEN 'expired' THEN EXISTS (SELECT 1 FROM account_access a WHERE a.user_id = auth.uid() AND a.subscription_end IS NOT NULL AND a.subscription_end < CURRENT_DATE)
    ELSE false END
$$;

DROP POLICY IF EXISTS "members read live notices" ON public.notices;
CREATE POLICY "members read live notices" ON public.notices FOR SELECT TO authenticated USING (
  (enabled AND (starts_on IS NULL OR starts_on <= CURRENT_DATE) AND (ends_on IS NULL OR ends_on >= CURRENT_DATE)
   AND public.notice_visible(audience, target_ids))
  OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.notice_reads (
  notice_id uuid NOT NULL REFERENCES public.notices(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (notice_id, user_id)
);
GRANT SELECT, INSERT ON public.notice_reads TO authenticated;
GRANT ALL ON public.notice_reads TO service_role;
ALTER TABLE public.notice_reads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own read insert" ON public.notice_reads FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "own or admin select reads" ON public.notice_reads FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.forced_signouts (
  user_id uuid PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.forced_signouts TO authenticated;
GRANT ALL ON public.forced_signouts TO service_role;
ALTER TABLE public.forced_signouts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own or admin read signouts" ON public.forced_signouts FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE OR REPLACE FUNCTION public.admin_force_signout(p_user uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN RAISE EXCEPTION 'not allowed'; END IF;
  INSERT INTO forced_signouts(user_id, at) VALUES (p_user, now()) ON CONFLICT (user_id) DO UPDATE SET at = now();
  DELETE FROM user_devices WHERE user_id = p_user;
  INSERT INTO admin_audit(actor_id, target_id, action, details) VALUES (auth.uid(), p_user, 'force_signout', '{}'::jsonb);
END $$;
REVOKE ALL ON FUNCTION public.admin_force_signout(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_force_signout(uuid) TO authenticated;