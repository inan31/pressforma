CREATE TABLE public.sms_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dial text NOT NULL DEFAULT '',
  provider text NOT NULL DEFAULT '',
  ok boolean NOT NULL DEFAULT false,
  http_status integer,
  reason text NOT NULL DEFAULT '',
  detail text NOT NULL DEFAULT '',
  message_id text NOT NULL DEFAULT '',
  delivery text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.sms_log TO authenticated;
GRANT ALL ON public.sms_log TO service_role;
ALTER TABLE public.sms_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read sms log" ON public.sms_log FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE INDEX sms_log_created_idx ON public.sms_log (created_at DESC);