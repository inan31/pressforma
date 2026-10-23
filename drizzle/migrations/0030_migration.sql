CREATE OR REPLACE FUNCTION public.bin_cycle_start() RETURNS timestamptz LANGUAGE sql STABLE SET search_path TO 'public' AS $$
  SELECT CASE WHEN now() < timestamptz '2026-11-22 00:00+00' THEN NULL
    ELSE timestamptz '2026-11-22 00:00+00' + floor(extract(epoch FROM now() - timestamptz '2026-11-22 00:00+00') / 2592000) * interval '30 days' END
$$;
CREATE OR REPLACE FUNCTION public.purge_expired_quotations()
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE c timestamptz := coalesce(public.bin_cycle_start(), now()-interval '30 days');
BEGIN
 c := greatest(c, now()-interval '30 days');
 DELETE FROM public.job_quotations WHERE deleted_at <= c;
 DELETE FROM public.custom_quotations WHERE deleted_at <= c;
 DELETE FROM public.gang_layouts WHERE deleted_at <= c;
 DELETE FROM public.magazine_plans WHERE deleted_at <= c;
 DELETE FROM public.digital_jobs WHERE deleted_at <= c;
 DELETE FROM public.notes WHERE deleted_at <= c;
 DELETE FROM public.note_folders WHERE deleted_at <= c;
END $function$;