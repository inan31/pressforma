CREATE OR REPLACE FUNCTION public.admin_reset_app_pin(p_user uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admin only'; END IF;
  UPDATE public.app_locks SET pin_hash='', locks='{}'::jsonb, updated_at=now() WHERE user_id=p_user;
END $$;
REVOKE ALL ON FUNCTION public.admin_reset_app_pin(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_reset_app_pin(uuid) TO authenticated;