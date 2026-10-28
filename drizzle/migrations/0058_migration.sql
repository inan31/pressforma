CREATE OR REPLACE FUNCTION public.start_trial_on_confirm()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE r jsonb := COALESCE((SELECT data FROM public.site_pages WHERE slug='trial-rules'),'{}'::jsonb);
 reg text := COALESCE((SELECT region FROM public.intl_signups WHERE user_id=NEW.id),'bd');
 d int; h int; st text; pl text; s timestamptz; e timestamptz;
BEGIN
 IF OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL THEN
  d := COALESCE(NULLIF(regexp_replace(COALESCE(r->>(reg||'_days'),''),'[^0-9]','','g'),'')::int, 3);
  h := LEAST(COALESCE(NULLIF(regexp_replace(COALESCE(r->>(reg||'_hours'),''),'[^0-9]','','g'),'')::int, 0), 23);
  st := COALESCE(r->>(reg||'_start'), CASE WHEN reg='bd' THEN 'now' ELSE 'manual' END);
  pl := COALESCE(r->>(reg||'_plan'),'app');
  UPDATE public.account_access SET app_full = (pl IN ('app','both')), addon_market = (pl IN ('market','both')), updated_at=now()
   WHERE user_id=NEW.id AND status='hold' AND subscription_end IS NULL;
  IF (d > 0 OR h > 0) AND st IN ('now','1','2','3') THEN
   s := now() + make_interval(days => CASE WHEN st='now' THEN 0 ELSE st::int END);
   e := s + make_interval(days => d, hours => h);
   UPDATE public.account_access SET trial_starts_at=s, trial_ends_at=e, updated_at=now()
    WHERE user_id=NEW.id AND status='hold' AND trial_ends_at IS NULL;
   IF FOUND THEN PERFORM public.notify_trial(NEW.id,s,e); END IF;
  END IF;
 END IF;
 RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.admin_grant_trial_hours(p_user uuid, p_days integer, p_hours integer)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE e timestamptz;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  IF p_days < 0 OR p_days > 365 OR p_hours < 0 OR p_hours > 23 THEN RAISE EXCEPTION 'bad time'; END IF;
  e := now()+make_interval(days=>p_days, hours=>p_hours);
  UPDATE public.account_access SET trial_starts_at = CASE WHEN p_days=0 AND p_hours=0 THEN NULL ELSE now() END, trial_ends_at = CASE WHEN p_days=0 AND p_hours=0 THEN NULL ELSE e END, updated_at=now() WHERE user_id=p_user;
  IF p_days > 0 OR p_hours > 0 THEN PERFORM public.notify_trial(p_user, now(), e); END IF;
  INSERT INTO public.admin_audit(actor_id,target_id,action,details) VALUES(auth.uid(),p_user,'grant_trial',jsonb_build_object('days',p_days,'hours',p_hours));
END $function$;

CREATE OR REPLACE FUNCTION public.admin_shift_trial_hours(p_user uuid, p_days integer, p_hours integer)
 RETURNS timestamp with time zone LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE e timestamptz;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  IF (p_days = 0 AND p_hours = 0) OR abs(p_days) > 365 OR abs(p_hours) > 23 THEN RAISE EXCEPTION 'bad time'; END IF;
  UPDATE public.account_access
    SET trial_ends_at = GREATEST(now(), COALESCE(trial_ends_at, now())) + make_interval(days=>p_days, hours=>p_hours), updated_at=now()
    WHERE user_id=p_user RETURNING trial_ends_at INTO e;
  IF e IS NOT NULL AND e <= now() THEN UPDATE public.account_access SET trial_ends_at=now() WHERE user_id=p_user; e := now(); END IF;
  INSERT INTO public.admin_audit(actor_id,target_id,action,details) VALUES(auth.uid(),p_user,'shift_trial',jsonb_build_object('days',p_days,'hours',p_hours));
  RETURN e;
END $function$;

REVOKE ALL ON FUNCTION public.admin_grant_trial_hours(uuid,integer,integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_shift_trial_hours(uuid,integer,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_grant_trial_hours(uuid,integer,integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_shift_trial_hours(uuid,integer,integer) TO authenticated;