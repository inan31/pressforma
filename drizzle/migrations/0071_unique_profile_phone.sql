CREATE OR REPLACE FUNCTION public.profile_phone_keys(p_phone text, p_phones jsonb)
RETURNS text[] LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $$
 SELECT COALESCE(array_agg(DISTINCT k),'{}') FROM (
  SELECT right(regexp_replace(COALESCE(p_phone,''),'\D','','g'),10) k
  UNION ALL SELECT right(regexp_replace(COALESCE(CASE WHEN jsonb_typeof(e)='object' THEN e->>'number' ELSE e#>>'{}' END,''),'\D','','g'),10)
  FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p_phones)='array' THEN p_phones ELSE '[]'::jsonb END) e) s WHERE length(k)>=7 $$;

CREATE OR REPLACE FUNCTION public.guard_unique_phone()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE nk text[]; ok text[] := '{}'; who text;
BEGIN
 nk := public.profile_phone_keys(NEW.phone, NEW.phones);
 IF TG_OP='UPDATE' THEN ok := public.profile_phone_keys(OLD.phone, OLD.phones); END IF;
 nk := ARRAY(SELECT unnest(nk) EXCEPT SELECT unnest(ok));
 IF cardinality(nk)=0 THEN RETURN NEW; END IF;
 SELECT COALESCE(NULLIF(p.full_name,''),p.email) INTO who FROM public.profiles p
  WHERE p.id<>NEW.id AND public.profile_phone_keys(p.phone,p.phones) && nk LIMIT 1;
 IF who IS NOT NULL THEN RAISE EXCEPTION 'PHONE_TAKEN:%', who USING ERRCODE='23505'; END IF;
 RETURN NEW;
END $$;

CREATE TRIGGER profiles_unique_phone BEFORE INSERT OR UPDATE OF phone, phones ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_unique_phone();

CREATE OR REPLACE FUNCTION public.login_emails_for_phone(p_key text)
 RETURNS SETOF text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  select p.email from public.profiles p
  where length(p_key) >= 7 and p.email <> '' and p_key = ANY(public.profile_phone_keys(p.phone, p.phones))
  limit 5 $$;