CREATE TABLE public.notice_seen_keys (
  user_id uuid NOT NULL,
  item_key text NOT NULL,
  seen_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, item_key)
);
GRANT SELECT, INSERT ON public.notice_seen_keys TO authenticated;
GRANT ALL ON public.notice_seen_keys TO service_role;
ALTER TABLE public.notice_seen_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own seen keys select" ON public.notice_seen_keys FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "own seen keys insert" ON public.notice_seen_keys FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND length(item_key) <= 200);
GRANT SELECT, INSERT ON public.notice_reads TO authenticated;
GRANT ALL ON public.notice_reads TO service_role;