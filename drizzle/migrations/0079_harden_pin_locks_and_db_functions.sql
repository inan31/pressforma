-- 1. Restrict public.has_role so authenticated callers can only query their own role unless they are already an admin.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN _user_id IS NULL THEN false
    WHEN auth.uid() IS NULL THEN
      COALESCE(current_setting('request.jwt.claim.role', true), '') IN ('', 'service_role')
      AND EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE user_id = _user_id
          AND role = _role
      )
    WHEN _user_id = auth.uid() THEN
      EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE user_id = _user_id
          AND role = _role
      )
    ELSE
      EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE user_id = auth.uid()
          AND role = 'admin'::public.app_role
      )
      AND EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE user_id = _user_id
          AND role = _role
      )
  END
$$;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- 2. Lock down public.bin_cycle_start_for(uuid): internal to purge_expired_quotations/service_role only, with ownership check.
CREATE OR REPLACE FUNCTION public.bin_cycle_start_for(p_user uuid)
RETURNS timestamp with time zone
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  s timestamptz;
BEGIN
  IF auth.uid() IS NOT NULL
     AND p_user IS DISTINCT FROM auth.uid()
     AND NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Permission denied' USING ERRCODE = '42501';
  END IF;
  IF auth.uid() IS NULL
     AND COALESCE(current_setting('request.jwt.claim.role', true), '') NOT IN ('', 'service_role') THEN
    RAISE EXCEPTION 'Permission denied' USING ERRCODE = '42501';
  END IF;

  SELECT COALESCE(
    (SELECT started_at FROM public.account_access WHERE user_id = p_user),
    (SELECT created_at FROM public.profiles WHERE id = p_user),
    now()
  ) INTO s;

  RETURN s + floor(extract(epoch FROM now() - s) / 2592000) * interval '30 days';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.bin_cycle_start_for(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bin_cycle_start_for(uuid) TO service_role;

-- 3. Rewrite public.storage_usage(uuid) without dynamic EXECUTE SQL.
CREATE OR REPLACE FUNCTION public.storage_usage(p_user uuid DEFAULT NULL::uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  u uuid := COALESCE(p_user, auth.uid());
  files jsonb;
  rows jsonb;
  trash bigint := 0;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in required';
  END IF;
  IF u <> auth.uid() AND NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Permission denied';
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object('bucket', bucket_id, 'count', cnt, 'bytes', bytes)), '[]'::jsonb)
  INTO files
  FROM (
    SELECT bucket_id, count(*) AS cnt, COALESCE(sum((metadata->>'size')::bigint), 0) AS bytes
    FROM storage.objects
    WHERE owner_id = u::text OR (owner_id IS NULL AND name LIKE u::text || '/%')
    GROUP BY bucket_id
  ) s;

  SELECT COALESCE(jsonb_agg(jsonb_build_object('table', tb, 'count', cnt, 'bytes', bytes) ORDER BY ord), '[]'::jsonb)
  INTO rows
  FROM (
    SELECT 1 AS ord, 'job_quotations' AS tb, count(*)::bigint AS cnt, COALESCE(sum(pg_column_size(x.*)), 0)::bigint AS bytes FROM public.job_quotations x WHERE user_id = u
    UNION ALL SELECT 2, 'custom_quotations', count(*)::bigint, COALESCE(sum(pg_column_size(x.*)), 0)::bigint FROM public.custom_quotations x WHERE user_id = u
    UNION ALL SELECT 3, 'gang_layouts', count(*)::bigint, COALESCE(sum(pg_column_size(x.*)), 0)::bigint FROM public.gang_layouts x WHERE user_id = u
    UNION ALL SELECT 4, 'magazine_plans', count(*)::bigint, COALESCE(sum(pg_column_size(x.*)), 0)::bigint FROM public.magazine_plans x WHERE user_id = u
    UNION ALL SELECT 5, 'digital_jobs', count(*)::bigint, COALESCE(sum(pg_column_size(x.*)), 0)::bigint FROM public.digital_jobs x WHERE user_id = u
    UNION ALL SELECT 6, 'shop_orders', count(*)::bigint, COALESCE(sum(pg_column_size(x.*)), 0)::bigint FROM public.shop_orders x WHERE user_id = u
    UNION ALL SELECT 7, 'order_payments', count(*)::bigint, COALESCE(sum(pg_column_size(x.*)), 0)::bigint FROM public.order_payments x WHERE user_id = u
    UNION ALL SELECT 8, 'parties', count(*)::bigint, COALESCE(sum(pg_column_size(x.*)), 0)::bigint FROM public.parties x WHERE user_id = u
    UNION ALL SELECT 9, 'party_bills', count(*)::bigint, COALESCE(sum(pg_column_size(x.*)), 0)::bigint FROM public.party_bills x WHERE user_id = u
    UNION ALL SELECT 10, 'party_notes', count(*)::bigint, COALESCE(sum(pg_column_size(x.*)), 0)::bigint FROM public.party_notes x WHERE user_id = u
    UNION ALL SELECT 11, 'notes', count(*)::bigint, COALESCE(sum(pg_column_size(x.*)), 0)::bigint FROM public.notes x WHERE user_id = u
    UNION ALL SELECT 12, 'note_folders', count(*)::bigint, COALESCE(sum(pg_column_size(x.*)), 0)::bigint FROM public.note_folders x WHERE user_id = u
    UNION ALL SELECT 13, 'note_groups', count(*)::bigint, COALESCE(sum(pg_column_size(x.*)), 0)::bigint FROM public.note_groups x WHERE user_id = u
    UNION ALL SELECT 14, 'shop_tasks', count(*)::bigint, COALESCE(sum(pg_column_size(x.*)), 0)::bigint FROM public.shop_tasks x WHERE user_id = u
    UNION ALL SELECT 15, 'quick_tasks', count(*)::bigint, COALESCE(sum(pg_column_size(x.*)), 0)::bigint FROM public.quick_tasks x WHERE user_id = u
    UNION ALL SELECT 16, 'user_settings', count(*)::bigint, COALESCE(sum(pg_column_size(x.*)), 0)::bigint FROM public.user_settings x WHERE user_id = u
  ) t;

  SELECT (
    COALESCE((SELECT sum(pg_column_size(x.*))::bigint FROM public.job_quotations x WHERE user_id = u AND deleted_at IS NOT NULL), 0) +
    COALESCE((SELECT sum(pg_column_size(x.*))::bigint FROM public.custom_quotations x WHERE user_id = u AND deleted_at IS NOT NULL), 0) +
    COALESCE((SELECT sum(pg_column_size(x.*))::bigint FROM public.gang_layouts x WHERE user_id = u AND deleted_at IS NOT NULL), 0) +
    COALESCE((SELECT sum(pg_column_size(x.*))::bigint FROM public.magazine_plans x WHERE user_id = u AND deleted_at IS NOT NULL), 0) +
    COALESCE((SELECT sum(pg_column_size(x.*))::bigint FROM public.digital_jobs x WHERE user_id = u AND deleted_at IS NOT NULL), 0) +
    COALESCE((SELECT sum(pg_column_size(x.*))::bigint FROM public.notes x WHERE user_id = u AND deleted_at IS NOT NULL), 0) +
    COALESCE((SELECT sum(pg_column_size(x.*))::bigint FROM public.note_folders x WHERE user_id = u AND deleted_at IS NOT NULL), 0)
  ) INTO trash;

  RETURN jsonb_build_object('files', files, 'rows', rows, 'trash_bytes', trash);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.storage_usage(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.storage_usage(uuid) TO authenticated, service_role;

-- 4. Server-enforced PIN unlocks for PIN-protected areas (orders, parties, notes, quick, settings, delete).
CREATE TABLE IF NOT EXISTS public.app_pin_unlocks (
  user_id uuid NOT NULL,
  session_id text NOT NULL,
  area text NOT NULL CHECK (area IN ('orders', 'parties', 'notes', 'quick', 'settings', 'delete')),
  expires_at timestamp with time zone NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, session_id, area)
);

REVOKE ALL ON public.app_pin_unlocks FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.app_pin_unlocks TO service_role;

ALTER TABLE public.app_pin_unlocks ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.current_pin_session()
RETURNS text
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT COALESCE(
    NULLIF(auth.jwt() ->> 'session_id', ''),
    NULLIF(auth.jwt() ->> 'jti', ''),
    NULLIF(auth.jwt() ->> 'iat', '')
  )
$$;

REVOKE EXECUTE ON FUNCTION public.current_pin_session() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_pin_session() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.area_pin_unlocked(p_area text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    NOT EXISTS (
      SELECT 1
      FROM public.app_locks l
      WHERE l.user_id = (SELECT auth.uid())
        AND l.pin_hash <> ''
        AND COALESCE((l.locks ->> p_area)::boolean, false) = true
    )
    OR (
      public.current_pin_session() IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM public.app_pin_unlocks u
        WHERE u.user_id = (SELECT auth.uid())
          AND u.session_id = public.current_pin_session()
          AND u.area = p_area
          AND u.expires_at > now()
      )
    )
$$;

REVOKE EXECUTE ON FUNCTION public.area_pin_unlocked(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.area_pin_unlocked(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_area_unlocked(p_area text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;
  IF p_area NOT IN ('orders', 'parties', 'notes', 'quick', 'settings', 'delete') THEN
    RETURN false;
  END IF;
  RETURN public.area_pin_unlocked(p_area);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.is_area_unlocked(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_area_unlocked(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.unlock_app_area(p_area text, p_pin text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_sid text := public.current_pin_session();
  v_hash text;
  v_locked boolean;
BEGIN
  IF v_uid IS NULL OR v_sid IS NULL THEN
    RETURN false;
  END IF;
  IF p_area NOT IN ('orders', 'parties', 'notes', 'quick', 'settings', 'delete') THEN
    RETURN false;
  END IF;

  SELECT l.pin_hash, COALESCE((l.locks ->> p_area)::boolean, false)
  INTO v_hash, v_locked
  FROM public.app_locks l
  WHERE l.user_id = v_uid;

  IF NOT FOUND OR COALESCE(v_hash, '') = '' OR NOT v_locked THEN
    RETURN true;
  END IF;

  IF p_pin IS NULL OR v_hash <> extensions.crypt(p_pin, v_hash) THEN
    RETURN false;
  END IF;

  DELETE FROM public.app_pin_unlocks WHERE user_id = v_uid AND expires_at <= now();

  INSERT INTO public.app_pin_unlocks (user_id, session_id, area, expires_at)
  VALUES (v_uid, v_sid, p_area, now() + interval '4 hours')
  ON CONFLICT (user_id, session_id, area)
  DO UPDATE SET expires_at = excluded.expires_at, created_at = now();

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.unlock_app_area(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.unlock_app_area(text, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.lock_app_areas()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_sid text := public.current_pin_session();
BEGIN
  IF v_uid IS NULL THEN
    RETURN;
  END IF;
  IF v_sid IS NOT NULL THEN
    DELETE FROM public.app_pin_unlocks WHERE user_id = v_uid AND session_id = v_sid;
  ELSE
    DELETE FROM public.app_pin_unlocks WHERE user_id = v_uid;
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.lock_app_areas() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lock_app_areas() TO authenticated, service_role;

-- Revoke active PIN unlock grants whenever PIN or lock settings change or are reset.
CREATE OR REPLACE FUNCTION public.set_app_locks(p_old text, p_new text, p_locks jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE cur text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT pin_hash INTO cur FROM public.app_locks WHERE user_id = auth.uid();
  IF COALESCE(cur, '') <> '' AND cur <> extensions.crypt(COALESCE(p_old, ''), cur) THEN RAISE EXCEPTION 'Wrong PIN'; END IF;
  IF p_new IS NOT NULL AND p_new <> '' AND p_new !~ '^[0-9]{4}$' THEN RAISE EXCEPTION 'PIN must be 4 digits'; END IF;
  INSERT INTO public.app_locks(user_id, pin_hash, locks, updated_at)
  VALUES(
    auth.uid(),
    CASE WHEN p_new IS NULL THEN COALESCE(cur, '') WHEN p_new = '' THEN '' ELSE extensions.crypt(p_new, extensions.gen_salt('bf')) END,
    COALESCE(p_locks, '{}'::jsonb),
    now()
  )
  ON CONFLICT(user_id) DO UPDATE SET pin_hash = excluded.pin_hash, locks = excluded.locks, updated_at = now();
  DELETE FROM public.app_pin_unlocks WHERE user_id = auth.uid();
END;
$$;

CREATE OR REPLACE FUNCTION public.reset_app_pin()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  UPDATE public.app_locks SET pin_hash = '', locks = '{}'::jsonb, updated_at = now() WHERE user_id = auth.uid();
  DELETE FROM public.app_pin_unlocks WHERE user_id = auth.uid();
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_reset_app_pin(p_user uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN RAISE EXCEPTION 'Admin only'; END IF;
  UPDATE public.app_locks SET pin_hash = '', locks = '{}'::jsonb, updated_at = now() WHERE user_id = p_user;
  DELETE FROM public.app_pin_unlocks WHERE user_id = p_user;
END;
$$;

-- Restrictive RLS guards enforcing server-side PIN unlocks on PIN-locked tables.
DROP POLICY IF EXISTS "pin_lock_guard" ON public.shop_orders;
CREATE POLICY "pin_lock_guard"
ON public.shop_orders
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (
  (user_id <> (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  OR (SELECT public.area_pin_unlocked('orders'))
)
WITH CHECK ((SELECT public.area_pin_unlocked('orders')));

DROP POLICY IF EXISTS "pin_lock_guard" ON public.shop_tasks;
CREATE POLICY "pin_lock_guard"
ON public.shop_tasks
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (
  (user_id <> (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  OR (SELECT public.area_pin_unlocked('orders'))
)
WITH CHECK ((SELECT public.area_pin_unlocked('orders')));

DROP POLICY IF EXISTS "pin_lock_guard" ON public.order_payments;
CREATE POLICY "pin_lock_guard"
ON public.order_payments
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (
  (user_id <> (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  OR (SELECT public.area_pin_unlocked('orders'))
)
WITH CHECK ((SELECT public.area_pin_unlocked('orders')));

DROP POLICY IF EXISTS "pin_lock_guard" ON public.parties;
CREATE POLICY "pin_lock_guard"
ON public.parties
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (
  (user_id <> (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  OR (SELECT public.area_pin_unlocked('parties'))
)
WITH CHECK ((SELECT public.area_pin_unlocked('parties')));

DROP POLICY IF EXISTS "pin_lock_guard" ON public.party_notes;
CREATE POLICY "pin_lock_guard"
ON public.party_notes
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (
  (user_id <> (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  OR (SELECT public.area_pin_unlocked('parties'))
)
WITH CHECK ((SELECT public.area_pin_unlocked('parties')));

DROP POLICY IF EXISTS "pin_lock_guard" ON public.party_bills;
CREATE POLICY "pin_lock_guard"
ON public.party_bills
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (
  (user_id <> (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  OR (SELECT public.area_pin_unlocked('parties'))
)
WITH CHECK ((SELECT public.area_pin_unlocked('parties')));

DROP POLICY IF EXISTS "pin_lock_guard" ON public.note_folders;
CREATE POLICY "pin_lock_guard"
ON public.note_folders
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (
  (user_id <> (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  OR (SELECT public.area_pin_unlocked('notes'))
)
WITH CHECK ((SELECT public.area_pin_unlocked('notes')));

DROP POLICY IF EXISTS "pin_lock_guard" ON public.note_groups;
CREATE POLICY "pin_lock_guard"
ON public.note_groups
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (
  (user_id <> (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  OR (SELECT public.area_pin_unlocked('notes'))
)
WITH CHECK ((SELECT public.area_pin_unlocked('notes')));

DROP POLICY IF EXISTS "pin_lock_guard" ON public.notes;
CREATE POLICY "pin_lock_guard"
ON public.notes
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (
  (user_id <> (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  OR (SELECT public.area_pin_unlocked('notes'))
)
WITH CHECK ((SELECT public.area_pin_unlocked('notes')));

DROP POLICY IF EXISTS "pin_lock_guard" ON public.quick_tasks;
CREATE POLICY "pin_lock_guard"
ON public.quick_tasks
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (
  (user_id <> (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  OR (SELECT public.area_pin_unlocked('quick'))
)
WITH CHECK ((SELECT public.area_pin_unlocked('quick')));
