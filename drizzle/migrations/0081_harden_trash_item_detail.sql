CREATE OR REPLACE FUNCTION public.trash_item_detail(p_kind text, p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SECURITY INVOKER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  r jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Sign in required';
  END IF;

  IF p_kind = 'job' THEN
    SELECT to_jsonb(x) INTO r FROM public.job_quotations x WHERE x.id = p_id AND x.user_id = v_uid AND x.deleted_at IS NOT NULL;
  ELSIF p_kind = 'custom' THEN
    SELECT to_jsonb(x) INTO r FROM public.custom_quotations x WHERE x.id = p_id AND x.user_id = v_uid AND x.deleted_at IS NOT NULL;
  ELSIF p_kind = 'gang' THEN
    SELECT to_jsonb(x) INTO r FROM public.gang_layouts x WHERE x.id = p_id AND x.user_id = v_uid AND x.deleted_at IS NOT NULL;
  ELSIF p_kind = 'magazine' THEN
    SELECT to_jsonb(x) INTO r FROM public.magazine_plans x WHERE x.id = p_id AND x.user_id = v_uid AND x.deleted_at IS NOT NULL;
  ELSIF p_kind = 'digital' THEN
    SELECT to_jsonb(x) INTO r FROM public.digital_jobs x WHERE x.id = p_id AND x.user_id = v_uid AND x.deleted_at IS NOT NULL;
  ELSIF p_kind = 'folder' THEN
    SELECT to_jsonb(x) INTO r FROM public.note_folders x WHERE x.id = p_id AND x.user_id = v_uid AND x.deleted_at IS NOT NULL;
    IF r IS NOT NULL THEN
      r := r || jsonb_build_object(
        'notes',
        COALESCE(
          (
            SELECT jsonb_agg(
              jsonb_build_object('kind', n.kind, 'body', n.body, 'image_path', n.image_path, 'audio_path', n.audio_path)
              ORDER BY n.sort_order
            )
            FROM public.notes n
            WHERE n.folder_id = p_id AND n.user_id = v_uid
          ),
          '[]'::jsonb
        )
      );
    END IF;
  ELSIF p_kind = 'note' THEN
    SELECT to_jsonb(x) INTO r FROM public.notes x WHERE x.id = p_id AND x.user_id = v_uid AND x.deleted_at IS NOT NULL;
  ELSE
    RAISE EXCEPTION 'Invalid kind';
  END IF;

  RETURN r;
END;
$function$;

REVOKE ALL ON FUNCTION public.trash_item_detail(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.trash_item_detail(text, uuid) TO authenticated, service_role;