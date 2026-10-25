CREATE OR REPLACE FUNCTION public.notify_trial(p_user uuid, p_start timestamp with time zone, p_end timestamp with time zone)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  -- Trial messages now derive from account state in the app; no per-user notice rows.
  RETURN;
END $function$;