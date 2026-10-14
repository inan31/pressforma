ALTER TABLE public.digital_jobs ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE public.note_folders ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE public.notes ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

DROP TRIGGER IF EXISTS guard_trash_digital ON public.digital_jobs;
CREATE TRIGGER guard_trash_digital BEFORE INSERT OR UPDATE ON public.digital_jobs FOR EACH ROW EXECUTE FUNCTION public.guard_quotation_trash();
DROP TRIGGER IF EXISTS guard_trash_folders ON public.note_folders;
CREATE TRIGGER guard_trash_folders BEFORE INSERT OR UPDATE OF deleted_at, title, subtitle ON public.note_folders FOR EACH ROW EXECUTE FUNCTION public.guard_quotation_trash();
DROP TRIGGER IF EXISTS guard_trash_notes ON public.notes;
CREATE TRIGGER guard_trash_notes BEFORE INSERT OR UPDATE OF deleted_at, body ON public.notes FOR EACH ROW EXECUTE FUNCTION public.guard_quotation_trash();

CREATE OR REPLACE FUNCTION public.list_quotation_trash()
 RETURNS TABLE(id uuid, kind text, title text, customer text, grand_total numeric, deleted_at timestamp with time zone, server_now timestamp with time zone)
 LANGUAGE sql STABLE SET search_path TO 'public'
AS $function$
 SELECT id,'job',job_name,customer,grand_total,deleted_at,now() FROM public.job_quotations WHERE user_id=auth.uid() AND deleted_at IS NOT NULL
 UNION ALL SELECT id,'custom',number,client_name,grand_total,deleted_at,now() FROM public.custom_quotations WHERE user_id=auth.uid() AND deleted_at IS NOT NULL
 UNION ALL SELECT id,'gang',name,customer,grand_total,deleted_at,now() FROM public.gang_layouts WHERE user_id=auth.uid() AND deleted_at IS NOT NULL
 UNION ALL SELECT id,'magazine',name,'',grand_total,deleted_at,now() FROM public.magazine_plans WHERE user_id=auth.uid() AND deleted_at IS NOT NULL
 UNION ALL SELECT id,'digital',job_name,customer,grand_total,deleted_at,now() FROM public.digital_jobs WHERE user_id=auth.uid() AND deleted_at IS NOT NULL
 UNION ALL SELECT id,'folder',title,subtitle,0,deleted_at,now() FROM public.note_folders WHERE user_id=auth.uid() AND deleted_at IS NOT NULL
 UNION ALL SELECT n.id,'note',left(n.body,80),f.title,0,n.deleted_at,now() FROM public.notes n JOIN public.note_folders f ON f.id=n.folder_id WHERE n.user_id=auth.uid() AND n.deleted_at IS NOT NULL;
$function$;

CREATE OR REPLACE FUNCTION public.quotation_trash_action(p_kind text, p_action text, p_id uuid DEFAULT NULL::uuid)
 RETURNS integer LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE n integer; t text;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 t := CASE p_kind WHEN 'job' THEN 'job_quotations' WHEN 'custom' THEN 'custom_quotations' WHEN 'gang' THEN 'gang_layouts' WHEN 'magazine' THEN 'magazine_plans' WHEN 'digital' THEN 'digital_jobs' WHEN 'folder' THEN 'note_folders' WHEN 'note' THEN 'notes' END;
 IF p_action NOT IN ('trash','restore','delete','empty') OR t IS NULL THEN RAISE EXCEPTION 'Invalid action'; END IF;
 IF p_action<>'empty' AND p_id IS NULL THEN RAISE EXCEPTION 'Record required'; END IF;
 IF p_action='trash' THEN
  EXECUTE format('UPDATE public.%I SET deleted_at=now() WHERE id=$1 AND user_id=auth.uid() AND deleted_at IS NULL', t) USING p_id;
 ELSIF p_action='restore' THEN
  EXECUTE format('UPDATE public.%I SET deleted_at=NULL WHERE id=$1 AND user_id=auth.uid() AND deleted_at>now()-interval ''30 days''', t) USING p_id;
 ELSE
  EXECUTE format('DELETE FROM public.%I WHERE user_id=auth.uid() AND deleted_at IS NOT NULL AND ($2 OR id=$1)', t) USING p_id, p_action='empty';
 END IF;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF p_action<>'empty' AND n=0 THEN RAISE EXCEPTION 'Quotation not available or permission denied'; END IF;
 RETURN n;
END $function$;

CREATE OR REPLACE FUNCTION public.purge_expired_quotations()
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
 DELETE FROM public.job_quotations WHERE deleted_at <= now()-interval '30 days';
 DELETE FROM public.custom_quotations WHERE deleted_at <= now()-interval '30 days';
 DELETE FROM public.gang_layouts WHERE deleted_at <= now()-interval '30 days';
 DELETE FROM public.magazine_plans WHERE deleted_at <= now()-interval '30 days';
 DELETE FROM public.digital_jobs WHERE deleted_at <= now()-interval '30 days';
 DELETE FROM public.notes WHERE deleted_at <= now()-interval '30 days';
 DELETE FROM public.note_folders WHERE deleted_at <= now()-interval '30 days';
END $function$;

-- Read-only preview of one own trashed record.
CREATE OR REPLACE FUNCTION public.trash_item_detail(p_kind text, p_id uuid)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE t text; r jsonb;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 t := CASE p_kind WHEN 'job' THEN 'job_quotations' WHEN 'custom' THEN 'custom_quotations' WHEN 'gang' THEN 'gang_layouts' WHEN 'magazine' THEN 'magazine_plans' WHEN 'digital' THEN 'digital_jobs' WHEN 'folder' THEN 'note_folders' WHEN 'note' THEN 'notes' END;
 IF t IS NULL THEN RAISE EXCEPTION 'Invalid kind'; END IF;
 EXECUTE format('SELECT to_jsonb(x) FROM public.%I x WHERE id=$1 AND user_id=auth.uid() AND deleted_at IS NOT NULL', t) INTO r USING p_id;
 IF p_kind='folder' AND r IS NOT NULL THEN
  r := r || jsonb_build_object('notes', COALESCE((SELECT jsonb_agg(jsonb_build_object('kind',kind,'body',body,'image_path',image_path,'audio_path',audio_path) ORDER BY sort_order) FROM public.notes WHERE folder_id=p_id AND user_id=auth.uid()), '[]'::jsonb));
 END IF;
 RETURN r;
END $function$;
REVOKE ALL ON FUNCTION public.trash_item_detail(text,uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.trash_item_detail(text,uuid) TO authenticated;

-- Storage/memory usage for one user (self, or any user for admins).
CREATE OR REPLACE FUNCTION public.storage_usage(p_user uuid DEFAULT NULL)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE u uuid := COALESCE(p_user, auth.uid()); files jsonb; rows jsonb := '[]'::jsonb; tb text; c bigint; b bigint; trash bigint := 0;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 IF u <> auth.uid() AND NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Permission denied'; END IF;
 SELECT COALESCE(jsonb_agg(jsonb_build_object('bucket',bucket_id,'count',cnt,'bytes',bytes)),'[]'::jsonb) INTO files FROM (
  SELECT bucket_id, count(*) cnt, COALESCE(sum((metadata->>'size')::bigint),0) bytes FROM storage.objects
  WHERE owner_id = u::text OR (owner_id IS NULL AND name LIKE u::text || '/%') GROUP BY bucket_id) s;
 FOREACH tb IN ARRAY ARRAY['job_quotations','custom_quotations','gang_layouts','magazine_plans','digital_jobs','shop_orders','order_payments','parties','party_bills','party_notes','notes','note_folders','note_groups','shop_tasks'] LOOP
  EXECUTE format('SELECT count(*), COALESCE(sum(pg_column_size(x.*)),0) FROM public.%I x WHERE user_id=$1', tb) INTO c, b USING u;
  rows := rows || jsonb_build_object('table',tb,'count',c,'bytes',b);
 END LOOP;
 FOREACH tb IN ARRAY ARRAY['job_quotations','custom_quotations','gang_layouts','magazine_plans','digital_jobs','notes','note_folders'] LOOP
  EXECUTE format('SELECT COALESCE(sum(pg_column_size(x.*)),0) FROM public.%I x WHERE user_id=$1 AND deleted_at IS NOT NULL', tb) INTO b USING u;
  trash := trash + b;
 END LOOP;
 RETURN jsonb_build_object('files',files,'rows',rows,'trash_bytes',trash);
END $function$;
REVOKE ALL ON FUNCTION public.storage_usage(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.storage_usage(uuid) TO authenticated;