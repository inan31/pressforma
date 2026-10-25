ALTER TABLE public.account_access ADD COLUMN IF NOT EXISTS trial_starts_at timestamptz;
ALTER TABLE public.account_access ADD COLUMN IF NOT EXISTS plan_scope text NOT NULL DEFAULT 'full';
ALTER TABLE public.account_access ADD CONSTRAINT account_access_plan_scope_chk CHECK (plan_scope IN ('full','market'));
ALTER TABLE public.intl_signups ADD COLUMN IF NOT EXISTS ip text NOT NULL DEFAULT '';
ALTER TABLE public.intl_signups ADD COLUMN IF NOT EXISTS place text NOT NULL DEFAULT '';
ALTER TABLE public.intl_signups ADD COLUMN IF NOT EXISTS device text NOT NULL DEFAULT '';

CREATE OR REPLACE FUNCTION public.account_is_active() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
SELECT public.has_role(auth.uid(),'admin') OR EXISTS(SELECT 1 FROM public.account_access WHERE user_id=auth.uid() AND plan_scope='full' AND (
 (status='active' AND (subscription_end IS NULL OR subscription_end >= CURRENT_DATE)) OR
 (status<>'blocked' AND trial_ends_at IS NOT NULL AND trial_ends_at > now() AND (trial_starts_at IS NULL OR trial_starts_at <= now()))))
$$;

-- Trial notices for one member (start now / end later) in their notice box.
CREATE OR REPLACE FUNCTION public.notify_trial(p_user uuid, p_start timestamptz, p_end timestamptz) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
 INSERT INTO public.notices(title_bn,body_bn,title_en,body_en,level,starts_on,ends_on,enabled,audience,target_ids)
 VALUES('আপনার ট্রায়াল শুরু হয়েছে','ট্রায়াল চলবে '||to_char(p_end AT TIME ZONE 'Asia/Dhaka','DD/MM/YYYY')||' পর্যন্ত। এই সময়ে সব হিসাব ব্যবহার করতে পারবেন।','Your trial has started','Your trial runs until '||to_char(p_end AT TIME ZONE 'Asia/Dhaka','DD/MM/YYYY')||'.','info',(p_start AT TIME ZONE 'Asia/Dhaka')::date,(p_end AT TIME ZONE 'Asia/Dhaka')::date,true,'selected',ARRAY[p_user]),
       ('আপনার ট্রায়াল শেষ হয়েছে','পুরোনো সেভ, নোট ও খাতা দেখতে পারবেন, কিন্তু নতুন কাজ করতে সাবস্ক্রিপশন নিন।','Your trial has ended','You can still view saved work. Subscribe to continue working.','urgent',(p_end AT TIME ZONE 'Asia/Dhaka')::date,((p_end AT TIME ZONE 'Asia/Dhaka')::date+30),true,'selected',ARRAY[p_user]);
END $$;
REVOKE ALL ON FUNCTION public.notify_trial(uuid,timestamptz,timestamptz) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.start_trial_on_confirm() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r jsonb := COALESCE((SELECT data FROM public.site_pages WHERE slug='trial-rules'),'{}'::jsonb);
 reg text := COALESCE((SELECT region FROM public.intl_signups WHERE user_id=NEW.id),'bd');
 d int; st text; s timestamptz; e timestamptz;
BEGIN
 IF OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL THEN
  d := COALESCE(NULLIF(regexp_replace(COALESCE(r->>(reg||'_days'),''),'[^0-9]','','g'),'')::int, CASE WHEN reg='bd' THEN 3 ELSE 3 END);
  st := COALESCE(r->>(reg||'_start'), CASE WHEN reg='bd' THEN 'now' ELSE 'manual' END);
  IF d > 0 AND st IN ('now','1','2','3') THEN
   s := now() + make_interval(days => CASE WHEN st='now' THEN 0 ELSE st::int END);
   e := s + make_interval(days => d);
   UPDATE public.account_access SET trial_starts_at=CASE WHEN st='now' THEN NULL ELSE s END, trial_ends_at=e, updated_at=now()
    WHERE user_id=NEW.id AND status='hold' AND trial_ends_at IS NULL;
   IF FOUND THEN PERFORM public.notify_trial(NEW.id,s,e); END IF;
  END IF;
 END IF;
 RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.admin_grant_trial(p_user uuid, p_days integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  IF p_days < 0 OR p_days > 365 THEN RAISE EXCEPTION 'bad days'; END IF;
  UPDATE public.account_access SET trial_starts_at=NULL, trial_ends_at = CASE WHEN p_days=0 THEN NULL ELSE now()+make_interval(days=>p_days) END, updated_at=now() WHERE user_id=p_user;
  IF p_days > 0 THEN PERFORM public.notify_trial(p_user, now(), now()+make_interval(days=>p_days)); END IF;
  INSERT INTO public.admin_audit(actor_id,target_id,action,details) VALUES(auth.uid(),p_user,'grant_trial',jsonb_build_object('days',p_days));
END $$;

CREATE OR REPLACE FUNCTION public.admin_set_plan_scope(p_user uuid, p_scope text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  IF p_scope NOT IN ('full','market') THEN RAISE EXCEPTION 'bad scope'; END IF;
  UPDATE public.account_access SET plan_scope=p_scope, updated_at=now() WHERE user_id=p_user;
  INSERT INTO public.admin_audit(actor_id,target_id,action,details) VALUES(auth.uid(),p_user,'plan_scope',jsonb_build_object('scope',p_scope));
END $$;
GRANT EXECUTE ON FUNCTION public.admin_set_plan_scope(uuid,text) TO authenticated;