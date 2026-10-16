CREATE OR REPLACE FUNCTION public.reset_app_pin() RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.app_locks SET pin_hash='', locks='{}'::jsonb, updated_at=now() WHERE user_id=auth.uid() $$;
REVOKE ALL ON FUNCTION public.reset_app_pin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reset_app_pin() TO authenticated;