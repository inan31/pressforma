CREATE OR REPLACE FUNCTION public.admin_shift_trial(p_user uuid, p_days integer)
RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE e timestamptz;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  IF p_days = 0 OR p_days < -365 OR p_days > 365 THEN RAISE EXCEPTION 'bad days'; END IF;
  UPDATE public.account_access
    SET trial_ends_at = GREATEST(now(), COALESCE(trial_ends_at, now())) + make_interval(days=>p_days), updated_at=now()
    WHERE user_id=p_user RETURNING trial_ends_at INTO e;
  IF e IS NOT NULL AND e <= now() THEN UPDATE public.account_access SET trial_ends_at=now() WHERE user_id=p_user; e := now(); END IF;
  INSERT INTO public.admin_audit(actor_id,target_id,action,details) VALUES(auth.uid(),p_user,'shift_trial',jsonb_build_object('days',p_days));
  RETURN e;
END $$;
REVOKE ALL ON FUNCTION public.admin_shift_trial(uuid,integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_shift_trial(uuid,integer) TO authenticated;