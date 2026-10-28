CREATE OR REPLACE FUNCTION public.admin_grant_trial(p_user uuid, p_days integer)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  IF p_days < 0 OR p_days > 365 THEN RAISE EXCEPTION 'bad days'; END IF;
  UPDATE public.account_access SET trial_starts_at = CASE WHEN p_days=0 THEN NULL ELSE now() END, trial_ends_at = CASE WHEN p_days=0 THEN NULL ELSE now()+make_interval(days=>p_days) END, updated_at=now() WHERE user_id=p_user;
  IF p_days > 0 THEN PERFORM public.notify_trial(p_user, now(), now()+make_interval(days=>p_days)); END IF;
  INSERT INTO public.admin_audit(actor_id,target_id,action,details) VALUES(auth.uid(),p_user,'grant_trial',jsonb_build_object('days',p_days));
END $function$;

CREATE OR REPLACE FUNCTION public.start_trial_on_confirm()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE r jsonb := COALESCE((SELECT data FROM public.site_pages WHERE slug='trial-rules'),'{}'::jsonb);
 reg text := COALESCE((SELECT region FROM public.intl_signups WHERE user_id=NEW.id),'bd');
 d int; st text; pl text; s timestamptz; e timestamptz;
BEGIN
 IF OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL THEN
  d := COALESCE(NULLIF(regexp_replace(COALESCE(r->>(reg||'_days'),''),'[^0-9]','','g'),'')::int, 3);
  st := COALESCE(r->>(reg||'_start'), CASE WHEN reg='bd' THEN 'now' ELSE 'manual' END);
  pl := COALESCE(r->>(reg||'_plan'),'app');
  UPDATE public.account_access SET app_full = (pl IN ('app','both')), addon_market = (pl IN ('market','both')), updated_at=now()
   WHERE user_id=NEW.id AND status='hold' AND subscription_end IS NULL;
  IF d > 0 AND st IN ('now','1','2','3') THEN
   s := now() + make_interval(days => CASE WHEN st='now' THEN 0 ELSE st::int END);
   e := s + make_interval(days => d);
   UPDATE public.account_access SET trial_starts_at=s, trial_ends_at=e, updated_at=now()
    WHERE user_id=NEW.id AND status='hold' AND trial_ends_at IS NULL;
   IF FOUND THEN PERFORM public.notify_trial(NEW.id,s,e); END IF;
  END IF;
 END IF;
 RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.admin_activate_member(p_user uuid, p_start date, p_end date, p_amount numeric, p_note text, p_plan text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE r jsonb;
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin permission required'; END IF;
 IF p_plan NOT IN ('app','market','both') THEN RAISE EXCEPTION 'Invalid plan'; END IF;
 r := public.admin_activate_member(p_user,p_start,p_end,p_amount,p_note);
 UPDATE public.account_access SET app_full=(p_plan IN ('app','both')), addon_market=(p_plan IN ('market','both')), updated_at=now() WHERE user_id=p_user;
 INSERT INTO public.admin_audit(actor_id,target_id,action,details) VALUES(auth.uid(),p_user,'set_plan',jsonb_build_object('plan',p_plan));
 RETURN r;
END $function$;

CREATE OR REPLACE FUNCTION public.bin_cycle_start_for(p_user uuid)
 RETURNS timestamp with time zone LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT s + floor(extract(epoch FROM now() - s) / 2592000) * interval '30 days'
  FROM (SELECT COALESCE((SELECT started_at FROM public.account_access WHERE user_id=p_user),(SELECT created_at FROM public.profiles WHERE id=p_user), now()) AS s) x
$function$;

CREATE OR REPLACE FUNCTION public.purge_expired_quotations()
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
 DELETE FROM public.job_quotations t WHERE deleted_at IS NOT NULL AND deleted_at <= greatest(public.bin_cycle_start_for(t.user_id), now()-interval '30 days');
 DELETE FROM public.custom_quotations t WHERE deleted_at IS NOT NULL AND deleted_at <= greatest(public.bin_cycle_start_for(t.user_id), now()-interval '30 days');
 DELETE FROM public.gang_layouts t WHERE deleted_at IS NOT NULL AND deleted_at <= greatest(public.bin_cycle_start_for(t.user_id), now()-interval '30 days');
 DELETE FROM public.magazine_plans t WHERE deleted_at IS NOT NULL AND deleted_at <= greatest(public.bin_cycle_start_for(t.user_id), now()-interval '30 days');
 DELETE FROM public.digital_jobs t WHERE deleted_at IS NOT NULL AND deleted_at <= greatest(public.bin_cycle_start_for(t.user_id), now()-interval '30 days');
 DELETE FROM public.notes t WHERE deleted_at IS NOT NULL AND deleted_at <= greatest(public.bin_cycle_start_for(t.user_id), now()-interval '30 days');
 DELETE FROM public.note_folders t WHERE deleted_at IS NOT NULL AND deleted_at <= greatest(public.bin_cycle_start_for(t.user_id), now()-interval '30 days');
 DELETE FROM public.quick_tasks WHERE done_at <= now()-interval '30 days';
END $function$;

CREATE OR REPLACE FUNCTION public.notice_visible_at(p_audience text, p_targets uuid[], p_created timestamptz)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT CASE WHEN p_audience='all' THEN p_created >= COALESCE((SELECT created_at FROM public.profiles WHERE id=auth.uid()), '-infinity'::timestamptz)
    ELSE public.notice_visible(p_audience,p_targets) END
$function$;
GRANT EXECUTE ON FUNCTION public.notice_visible_at(text,uuid[],timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.bin_cycle_start_for(uuid) TO authenticated;

DROP POLICY IF EXISTS "members read live notices" ON public.notices;
CREATE POLICY "members read live notices" ON public.notices FOR SELECT TO authenticated
 USING ((enabled AND (starts_on IS NULL OR starts_on <= CURRENT_DATE) AND (ends_on IS NULL OR ends_on >= CURRENT_DATE) AND public.notice_visible_at(audience, target_ids, created_at)) OR public.has_role(auth.uid(),'admin'::app_role));

GRANT DELETE ON public.quick_tasks TO authenticated;
CREATE POLICY "own quick tasks delete" ON public.quick_tasks FOR DELETE TO authenticated USING (user_id = auth.uid());