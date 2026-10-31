CREATE OR REPLACE FUNCTION public.validate_profile()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$ BEGIN
IF length(NEW.full_name)>200 OR length(NEW.company)>300 OR length(NEW.phone)>50 OR length(NEW.address)>2000 OR length(NEW.city)>80 OR length(NEW.zip)>20 OR length(NEW.country)>80 THEN RAISE EXCEPTION 'Profile field too long'; END IF;
IF TG_OP='UPDATE' AND right(regexp_replace(coalesce(NEW.phone,''),'\D','','g'),10) IS DISTINCT FROM right(regexp_replace(coalesce(OLD.phone,''),'\D','','g'),10) THEN NEW.phone_verified_at := NULL; END IF;
NEW.updated_at=now(); RETURN NEW; END $function$;