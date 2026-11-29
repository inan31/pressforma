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
  st := COALESCE(r->>(reg||'_start'), 'now');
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

-- Backfill any self-registered user who already confirmed email but never received an automatic trial
DO $$
DECLARE
  r jsonb := COALESCE((SELECT data FROM public.site_pages WHERE slug='trial-rules'),'{}'::jsonb);
  rec record;
  reg text; d int; h int; st text; pl text; s timestamptz; e timestamptz;
BEGIN
  FOR rec IN
    SELECT u.id, COALESCE(sg.region, 'bd') AS region
    FROM auth.users u
    JOIN public.account_access a ON a.user_id = u.id
    LEFT JOIN public.intl_signups sg ON sg.user_id = u.id
    WHERE u.email_confirmed_at IS NOT NULL
      AND a.status = 'hold'
      AND COALESCE(a.hold_reason,'') ILIKE 'Self registration%'
      AND a.trial_ends_at IS NULL
      AND a.subscription_end IS NULL
  LOOP
    reg := rec.region;
    d := COALESCE(NULLIF(regexp_replace(COALESCE(r->>(reg||'_days'),''),'[^0-9]','','g'),'')::int, 3);
    h := LEAST(COALESCE(NULLIF(regexp_replace(COALESCE(r->>(reg||'_hours'),''),'[^0-9]','','g'),'')::int, 0), 23);
    st := COALESCE(r->>(reg||'_start'), 'now');
    pl := COALESCE(r->>(reg||'_plan'),'app');
    IF (d > 0 OR h > 0) AND st IN ('now','1','2','3') THEN
      s := now() + make_interval(days => CASE WHEN st='now' THEN 0 ELSE st::int END);
      e := s + make_interval(days => d, hours => h);
      UPDATE public.account_access
         SET app_full = (pl IN ('app','both')),
             addon_market = (pl IN ('market','both')),
             trial_starts_at = s,
             trial_ends_at = e,
             updated_at = now()
       WHERE user_id = rec.id AND status = 'hold' AND trial_ends_at IS NULL;
    END IF;
  END LOOP;
END $$;