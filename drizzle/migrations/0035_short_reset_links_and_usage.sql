CREATE TABLE public.password_link_codes (code text PRIMARY KEY, user_id uuid NOT NULL, action_link text NOT NULL, expires_at timestamptz NOT NULL DEFAULT now()+interval '24 hours', used_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.password_link_codes TO service_role;
ALTER TABLE public.password_link_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins read link codes" ON public.password_link_codes FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE OR REPLACE FUNCTION public.storage_usage(p_user uuid DEFAULT NULL::uuid)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE u uuid := COALESCE(p_user, auth.uid()); files jsonb; rows jsonb := '[]'::jsonb; tb text; c bigint; b bigint; trash bigint := 0;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 IF u <> auth.uid() AND NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Permission denied'; END IF;
 SELECT COALESCE(jsonb_agg(jsonb_build_object('bucket',bucket_id,'count',cnt,'bytes',bytes)),'[]'::jsonb) INTO files FROM (
  SELECT bucket_id, count(*) cnt, COALESCE(sum((metadata->>'size')::bigint),0) bytes FROM storage.objects
  WHERE owner_id = u::text OR (owner_id IS NULL AND name LIKE u::text || '/%') GROUP BY bucket_id) s;
 FOREACH tb IN ARRAY ARRAY['job_quotations','custom_quotations','gang_layouts','magazine_plans','digital_jobs','shop_orders','order_payments','parties','party_bills','party_notes','notes','note_folders','note_groups','shop_tasks','quick_tasks','user_settings'] LOOP
  EXECUTE format('SELECT count(*), COALESCE(sum(pg_column_size(x.*)),0) FROM public.%I x WHERE user_id=$1', tb) INTO c, b USING u;
  rows := rows || jsonb_build_object('table',tb,'count',c,'bytes',b);
 END LOOP;
 FOREACH tb IN ARRAY ARRAY['job_quotations','custom_quotations','gang_layouts','magazine_plans','digital_jobs','notes','note_folders'] LOOP
  EXECUTE format('SELECT COALESCE(sum(pg_column_size(x.*)),0) FROM public.%I x WHERE user_id=$1 AND deleted_at IS NOT NULL', tb) INTO b USING u;
  trash := trash + b;
 END LOOP;
 RETURN jsonb_build_object('files',files,'rows',rows,'trash_bytes',trash);
END $function$;