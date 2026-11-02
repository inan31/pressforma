CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE m jsonb := COALESCE(NEW.raw_user_meta_data,'{}'::jsonb);
 self boolean := NEW.email_confirmed_at IS NULL AND COALESCE(NEW.raw_app_meta_data->>'admin_created','') <> 'true';
 ph jsonb := '[]'::jsonb;
BEGIN
  IF COALESCE(m->>'phone','')<>'' THEN ph := jsonb_build_array(jsonb_build_object('label','','number',left(m->>'phone',40))); END IF;
  IF jsonb_typeof(m->'extra_phones') = 'array' THEN
    SELECT ph || COALESCE(jsonb_agg(jsonb_build_object('label','','number',left(x,40))), '[]'::jsonb) INTO ph
    FROM (SELECT trim(v) x FROM jsonb_array_elements_text(m->'extra_phones') WITH ORDINALITY t(v,i) WHERE trim(v) <> '' AND i <= 4) s;
  END IF;
  INSERT INTO public.profiles(id,email,full_name,company,phone,address,city,zip,country,phones) VALUES(NEW.id,COALESCE(NEW.email,''),left(COALESCE(m->>'full_name',''),120),left(COALESCE(m->>'business',''),160),left(COALESCE(m->>'phone',''),40),left(COALESCE(m->>'address',''),300),left(COALESCE(m->>'city',''),80),left(COALESCE(m->>'zip',''),20),left(COALESCE(m->>'country',''),80),
   ph) ON CONFLICT(id) DO NOTHING;
  IF self THEN
    INSERT INTO public.account_access(user_id,started_at,status,hold_reason) VALUES(NEW.id,NEW.created_at,'hold','Self registration — subscription pending') ON CONFLICT DO NOTHING;
    INSERT INTO public.intl_signups(user_id,email,full_name,business,country,city,phone,work_type,machines,plan,region,address,zip)
    VALUES(NEW.id,COALESCE(NEW.email,''),left(COALESCE(m->>'full_name',''),120),left(COALESCE(m->>'business',''),160),left(COALESCE(m->>'country',''),80),left(COALESCE(m->>'city',''),80),left(COALESCE(m->>'phone',''),40),'','',left(COALESCE(m->>'plan',''),20),CASE WHEN m->>'country' ~* '^bangladesh$' THEN 'bd' ELSE 'intl' END,left(COALESCE(m->>'address',''),200),left(COALESCE(m->>'zip',''),20))
    ON CONFLICT DO NOTHING;
  ELSE
    INSERT INTO public.account_access(user_id,started_at) VALUES(NEW.id,NEW.created_at) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $function$;

-- Profile email always mirrors the real sign-in email (members cannot type a different one).
CREATE OR REPLACE FUNCTION public.profile_email_from_auth()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE e text;
BEGIN
  SELECT email INTO e FROM auth.users WHERE id = NEW.id;
  IF e IS NOT NULL THEN NEW.email := e; ELSIF TG_OP='UPDATE' THEN NEW.email := OLD.email; END IF;
  RETURN NEW;
END $function$;

DROP TRIGGER IF EXISTS profiles_email_from_auth ON public.profiles;
CREATE TRIGGER profiles_email_from_auth BEFORE UPDATE OF email ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.profile_email_from_auth();

CREATE OR REPLACE FUNCTION public.sync_profile_email()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.email IS DISTINCT FROM OLD.email AND NEW.email IS NOT NULL THEN
    UPDATE public.profiles SET email = NEW.email WHERE id = NEW.id;
    UPDATE public.intl_signups SET email = NEW.email, updated_at = now() WHERE user_id = NEW.id;
  END IF;
  RETURN NEW;
END $function$;

DROP TRIGGER IF EXISTS pressforma_email_sync ON auth.users;
CREATE TRIGGER pressforma_email_sync AFTER UPDATE OF email ON auth.users FOR EACH ROW EXECUTE FUNCTION public.sync_profile_email();

CREATE OR REPLACE FUNCTION public.admin_pending_email(p_user uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  RETURN (SELECT NULLIF(email_change,'') FROM auth.users WHERE id = p_user);
END $function$;