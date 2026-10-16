ALTER TABLE public.parties ADD COLUMN IF NOT EXISTS phones jsonb NOT NULL DEFAULT '[]'::jsonb;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
CREATE TABLE public.app_locks (
  user_id uuid PRIMARY KEY,
  pin_hash text NOT NULL DEFAULT '',
  locks jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.app_locks TO authenticated;
GRANT ALL ON public.app_locks TO service_role;
ALTER TABLE public.app_locks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own locks read" ON public.app_locks FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.get_app_locks() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT jsonb_build_object('has_pin', pin_hash<>'', 'locks', locks) FROM public.app_locks WHERE user_id=auth.uid()), jsonb_build_object('has_pin', false, 'locks', '{}'::jsonb)) $$;

CREATE OR REPLACE FUNCTION public.check_app_pin(p_pin text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
  SELECT EXISTS(SELECT 1 FROM public.app_locks WHERE user_id=auth.uid() AND pin_hash<>'' AND pin_hash = extensions.crypt(p_pin, pin_hash)) $$;

CREATE OR REPLACE FUNCTION public.set_app_locks(p_old text, p_new text, p_locks jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE cur text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT pin_hash INTO cur FROM public.app_locks WHERE user_id=auth.uid();
  IF COALESCE(cur,'')<>'' AND cur <> extensions.crypt(COALESCE(p_old,''), cur) THEN RAISE EXCEPTION 'Wrong PIN'; END IF;
  IF p_new IS NOT NULL AND p_new<>'' AND p_new !~ '^[0-9]{4}$' THEN RAISE EXCEPTION 'PIN must be 4 digits'; END IF;
  INSERT INTO public.app_locks(user_id,pin_hash,locks,updated_at)
  VALUES(auth.uid(), CASE WHEN p_new IS NULL THEN COALESCE(cur,'') WHEN p_new='' THEN '' ELSE extensions.crypt(p_new, extensions.gen_salt('bf')) END, COALESCE(p_locks,'{}'::jsonb), now())
  ON CONFLICT(user_id) DO UPDATE SET pin_hash=excluded.pin_hash, locks=excluded.locks, updated_at=now();
END $$;
REVOKE ALL ON FUNCTION public.get_app_locks(), public.check_app_pin(text), public.set_app_locks(text,text,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_app_locks(), public.check_app_pin(text), public.set_app_locks(text,text,jsonb) TO authenticated;