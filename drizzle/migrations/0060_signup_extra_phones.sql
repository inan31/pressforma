CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE m jsonb := COALESCE(NEW.raw_user_meta_data,'{}'::jsonb); self boolean := NEW.email_confirmed_at IS NULL; ph jsonb := '[]'::jsonb;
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