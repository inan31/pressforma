CREATE OR REPLACE FUNCTION public.start_trial_on_confirm()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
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
  -- Automatic free trial only after the mobile number was verified by SMS code (stops repeat trials with new emails).
  IF (d > 0 OR h > 0) AND st IN ('now','1','2','3')
     AND EXISTS(SELECT 1 FROM public.profiles WHERE id=NEW.id AND phone_verified_at IS NOT NULL) THEN
   s := now() + make_interval(days => CASE WHEN st='now' THEN 0 ELSE st::int END);
   e := s + make_interval(days => d, hours => h);
   UPDATE public.account_access SET trial_starts_at=s, trial_ends_at=e, updated_at=now()
    WHERE user_id=NEW.id AND status='hold' AND trial_ends_at IS NULL;
   IF FOUND THEN PERFORM public.notify_trial(NEW.id,s,e); END IF;
  END IF;
 END IF;
 RETURN NEW;
END $function$;