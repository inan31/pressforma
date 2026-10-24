ALTER TABLE public.subscription_plans ADD COLUMN IF NOT EXISTS region text NOT NULL DEFAULT 'intl', ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'USD';
ALTER TABLE public.account_access ADD COLUMN IF NOT EXISTS trial_ends_at timestamptz;
CREATE SEQUENCE IF NOT EXISTS public.customer_no_seq START 1001;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS customer_no integer DEFAULT nextval('public.customer_no_seq');
UPDATE public.profiles SET customer_no = nextval('public.customer_no_seq') WHERE customer_no IS NULL;
ALTER TABLE public.intl_signups ADD COLUMN IF NOT EXISTS region text NOT NULL DEFAULT 'intl', ADD COLUMN IF NOT EXISTS address text NOT NULL DEFAULT '', ADD COLUMN IF NOT EXISTS zip text NOT NULL DEFAULT '';

CREATE OR REPLACE FUNCTION public.account_is_active() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
SELECT public.has_role(auth.uid(),'admin') OR EXISTS(SELECT 1 FROM public.account_access WHERE user_id=auth.uid() AND (
 (status='active' AND (subscription_end IS NULL OR subscription_end >= CURRENT_DATE)) OR (status<>'blocked' AND trial_ends_at IS NOT NULL AND trial_ends_at > now())))
$$;

CREATE OR REPLACE FUNCTION public.trial_days() RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
SELECT COALESCE(NULLIF(regexp_replace(COALESCE((SELECT data->>'days' FROM public.site_pages WHERE slug='trial'),''),'[^0-9]','','g'),'')::int,0)
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE m jsonb := COALESCE(NEW.raw_user_meta_data,'{}'::jsonb); self boolean := NEW.email_confirmed_at IS NULL;
BEGIN
  INSERT INTO public.profiles(id,email,full_name,company,phone,address) VALUES(NEW.id,COALESCE(NEW.email,''),left(COALESCE(m->>'full_name',''),120),left(COALESCE(m->>'business',''),160),left(COALESCE(m->>'phone',''),40),left(concat_ws(', ',NULLIF(m->>'address',''),NULLIF(m->>'city',''),NULLIF(m->>'zip',''),NULLIF(m->>'country','')),300)) ON CONFLICT(id) DO NOTHING;
  IF self THEN
    INSERT INTO public.account_access(user_id,started_at,status,hold_reason) VALUES(NEW.id,NEW.created_at,'hold','Self registration — subscription pending') ON CONFLICT DO NOTHING;
    INSERT INTO public.intl_signups(user_id,email,full_name,business,country,city,phone,work_type,machines,plan,region,address,zip)
    VALUES(NEW.id,COALESCE(NEW.email,''),left(COALESCE(m->>'full_name',''),120),left(COALESCE(m->>'business',''),160),left(COALESCE(m->>'country',''),80),left(COALESCE(m->>'city',''),80),left(COALESCE(m->>'phone',''),40),'','',left(COALESCE(m->>'plan',''),20),CASE WHEN m->>'country' ~* '^bangladesh$' THEN 'bd' ELSE 'intl' END,left(COALESCE(m->>'address',''),200),left(COALESCE(m->>'zip',''),20))
    ON CONFLICT DO NOTHING;
  ELSE
    INSERT INTO public.account_access(user_id,started_at) VALUES(NEW.id,NEW.created_at) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.start_trial_on_confirm() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE d int := public.trial_days();
BEGIN
  IF OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL AND d > 0 THEN
    UPDATE public.account_access SET trial_ends_at = now() + make_interval(days => d), updated_at=now() WHERE user_id=NEW.id AND status='hold' AND trial_ends_at IS NULL;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS on_auth_user_confirmed_trial ON auth.users;
CREATE TRIGGER on_auth_user_confirmed_trial AFTER UPDATE OF email_confirmed_at ON auth.users FOR EACH ROW EXECUTE FUNCTION public.start_trial_on_confirm();

CREATE OR REPLACE FUNCTION public.admin_grant_trial(p_user uuid, p_days integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  IF p_days < 0 OR p_days > 365 THEN RAISE EXCEPTION 'bad days'; END IF;
  UPDATE public.account_access SET trial_ends_at = CASE WHEN p_days=0 THEN NULL ELSE now()+make_interval(days=>p_days) END, updated_at=now() WHERE user_id=p_user;
  INSERT INTO public.admin_audit(actor_id,target_id,action,details) VALUES(auth.uid(),p_user,'grant_trial',jsonb_build_object('days',p_days));
END $$;

CREATE OR REPLACE FUNCTION public.admin_email_status(p_ids uuid[]) RETURNS TABLE(user_id uuid, confirmed boolean, trial_ends_at timestamptz) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  RETURN QUERY SELECT u.id, u.email_confirmed_at IS NOT NULL, a.trial_ends_at FROM auth.users u LEFT JOIN public.account_access a ON a.user_id=u.id WHERE u.id = ANY(p_ids);
END $$;
REVOKE ALL ON FUNCTION public.admin_grant_trial(uuid,integer) FROM anon, public;
REVOKE ALL ON FUNCTION public.admin_email_status(uuid[]) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.admin_grant_trial(uuid,integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_email_status(uuid[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.trial_days() TO authenticated, anon;