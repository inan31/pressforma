CREATE OR REPLACE FUNCTION public.set_my_region()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE c text; r text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not signed in'; END IF;
  SELECT lower(trim(country)) INTO c FROM public.profiles WHERE id = auth.uid();
  IF c IS NULL OR c = '' THEN RETURN NULL; END IF;
  r := CASE WHEN c IN ('bangladesh','bd','বাংলাদেশ') THEN 'bd' ELSE 'intl' END;
  UPDATE public.intl_signups SET region = r, updated_at = now() WHERE user_id = auth.uid();
  RETURN r;
END $$;
REVOKE ALL ON FUNCTION public.set_my_region() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_my_region() TO authenticated;