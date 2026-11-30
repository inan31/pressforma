CREATE TABLE IF NOT EXISTS public.guest_signups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_hash text NOT NULL,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS guest_signups_ip_created_idx
  ON public.guest_signups (ip_hash, created_at DESC);

GRANT ALL ON public.guest_signups TO service_role;

ALTER TABLE public.guest_signups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view guest signups"
  ON public.guest_signups
  FOR SELECT
  TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE m jsonb := COALESCE(NEW.raw_user_meta_data,'{}'::jsonb);
 is_guest boolean := COALESCE(NEW.raw_app_meta_data->>'guest','') = 'true';
 self boolean := NOT is_guest AND NEW.email_confirmed_at IS NULL AND COALESCE(NEW.raw_app_meta_data->>'admin_created','') <> 'true';
 ph jsonb := '[]'::jsonb;
 r jsonb;
 d int; h int; pl text; s timestamptz; e timestamptz;
BEGIN
  IF COALESCE(m->>'phone','')<>'' THEN ph := jsonb_build_array(jsonb_build_object('label','','number',left(m->>'phone',40))); END IF;
  IF jsonb_typeof(m->'extra_phones') = 'array' THEN
    SELECT ph || COALESCE(jsonb_agg(jsonb_build_object('label','','number',left(x,40))), '[]'::jsonb) INTO ph
    FROM (SELECT trim(v) x FROM jsonb_array_elements_text(m->'extra_phones') WITH ORDINALITY t(v,i) WHERE trim(v) <> '' AND i <= 4) s;
  END IF;
  INSERT INTO public.profiles(id,email,full_name,company,phone,address,city,zip,country,phones)
  VALUES(NEW.id,COALESCE(NEW.email,''),left(COALESCE(m->>'full_name',''),120),left(COALESCE(m->>'business',''),160),left(COALESCE(m->>'phone',''),40),left(COALESCE(m->>'address',''),300),left(COALESCE(m->>'city',''),80),left(COALESCE(m->>'zip',''),20),left(COALESCE(m->>'country',''),80),ph)
  ON CONFLICT(id) DO NOTHING;

  IF is_guest THEN
    r := COALESCE((SELECT data FROM public.site_pages WHERE slug='trial-rules'),'{}'::jsonb);
    d := COALESCE(NULLIF(regexp_replace(COALESCE(r->>'intl_days', r->>'bd_days', ''),'[^0-9]','','g'),'')::int, 30);
    h := LEAST(COALESCE(NULLIF(regexp_replace(COALESCE(r->>'intl_hours', r->>'bd_hours', ''),'[^0-9]','','g'),'')::int, 0), 23);
    IF d = 0 AND h = 0 THEN d := 30; END IF;
    pl := COALESCE(NULLIF(r->>'intl_plan',''), NULLIF(r->>'bd_plan',''), 'both');
    s := now();
    e := s + make_interval(days => d, hours => h);
    INSERT INTO public.account_access(user_id,started_at,status,hold_reason,trial_starts_at,trial_ends_at,app_full,addon_market)
    VALUES(NEW.id,NEW.created_at,'hold','Self registration — guest trial',s,e,(pl IN ('app','both')),(pl IN ('market','both')))
    ON CONFLICT DO NOTHING;
  ELSIF self THEN
    INSERT INTO public.account_access(user_id,started_at,status,hold_reason) VALUES(NEW.id,NEW.created_at,'hold','Self registration — subscription pending') ON CONFLICT DO NOTHING;
    INSERT INTO public.intl_signups(user_id,email,full_name,business,country,city,phone,work_type,machines,plan,region,address,zip)
    VALUES(NEW.id,COALESCE(NEW.email,''),left(COALESCE(m->>'full_name',''),120),left(COALESCE(m->>'business',''),160),left(COALESCE(m->>'country',''),80),left(COALESCE(m->>'city',''),80),left(COALESCE(m->>'phone',''),40),'','',left(COALESCE(m->>'plan',''),20),CASE WHEN m->>'country' ~* '^bangladesh$' THEN 'bd' ELSE 'intl' END,left(COALESCE(m->>'address',''),200),left(COALESCE(m->>'zip',''),20))
    ON CONFLICT DO NOTHING;
  ELSE
    INSERT INTO public.account_access(user_id,started_at) VALUES(NEW.id,NEW.created_at) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.admin_members_list(p_search text DEFAULT ''::text, p_filter text DEFAULT 'all'::text, p_sort text DEFAULT 'newest'::text, p_page integer DEFAULT 1, p_region text DEFAULT 'all'::text, p_scope text DEFAULT 'members'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE result jsonb;
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin permission required'; END IF;
WITH base AS (
 SELECT p.*,to_jsonb(a) AS access,COALESCE(n.has_arrears,false) AS has_arrears,n.arrears_note,n.sort_order AS admin_sort,
 EXISTS(SELECT 1 FROM public.user_roles r WHERE r.user_id=p.id AND r.role='admin') AS is_admin,
 COALESCE((u.raw_app_meta_data->>'guest')::boolean,false) AS is_guest,
 CASE WHEN a.subscription_end IS NULL THEN 'none' WHEN a.subscription_end<CURRENT_DATE THEN 'expired' WHEN a.subscription_end<=CURRENT_DATE+3 THEN 'soon' ELSE 'active' END AS sub_state,
 (u.email_confirmed_at IS NOT NULL) AS email_ok,
 COALESCE(s.region,'bd') AS region,
 to_jsonb(s) - 'user_id' AS signup,
 a.status AS a_status, a.hold_reason AS a_reason, a.trial_ends_at AS a_trial, a.subscription_end AS a_end,
 (SELECT max(paid_on) FROM public.subscription_payments pay WHERE pay.user_id=p.id AND amount>0) AS last_paid,
 (SELECT max(last_seen) FROM public.user_devices d WHERE d.user_id=p.id) AS last_seen,
 (SELECT count(*) FROM public.user_devices d WHERE d.user_id=p.id AND d.last_seen>now()-interval '30 days') AS device_count
 FROM public.profiles p LEFT JOIN public.account_access a ON a.user_id=p.id LEFT JOIN public.admin_customer_notes n ON n.user_id=p.id
 LEFT JOIN auth.users u ON u.id=p.id LEFT JOIN public.intl_signups s ON s.user_id=p.id
), members AS (
 SELECT b.*, CASE
  WHEN is_admin THEN 'admin'
  WHEN NOT email_ok THEN 'unverified'
  WHEN a_status IN ('hold','blocked') AND COALESCE(a_reason,'') NOT LIKE 'Self registration%' THEN 'hold'
  WHEN a_status='active' AND a_end IS NULL THEN 'active'
  WHEN a_status='active' AND a_end>CURRENT_DATE+3 THEN 'active'
  WHEN a_status='active' AND a_end>=CURRENT_DATE THEN 'soon'
  WHEN a_trial IS NOT NULL AND a_trial>now() THEN 'trial'
  WHEN a_status='active' THEN 'expired'
  WHEN a_trial IS NOT NULL THEN 'trial_over'
  ELSE 'new' END AS state
 FROM base b
), everyone AS (
 SELECT m.*, (m.signup IS NOT NULL AND NOT m.is_admin AND m.last_paid IS NULL AND m.a_end IS NULL) AS applicant FROM members m
), scoped AS (
 SELECT * FROM everyone e WHERE (p_region='all' OR e.region=p_region) AND (CASE WHEN p_scope='applicants' THEN e.applicant ELSE NOT e.applicant END)
), filtered AS (
 SELECT * FROM scoped m WHERE (p_search='' OR concat_ws(' ',full_name,company,email,phone,phones::text) ILIKE '%'||p_search||'%' OR (length(regexp_replace(p_search,'\D','','g'))>=6 AND regexp_replace(concat_ws(' ',phone,phones::text),'\D','','g') LIKE '%'||right(regexp_replace(p_search,'\D','','g'),10)||'%')) AND
 CASE p_filter WHEN 'all' THEN true WHEN 'admins' THEN is_admin WHEN 'active' THEN state IN ('active','soon') WHEN 'no_payment' THEN last_paid IS NULL WHEN 'unpaid' THEN has_arrears WHEN 'arrears' THEN has_arrears WHEN 'none' THEN sub_state='none'
  WHEN 'new' THEN state='new' WHEN 'unverified' THEN state='unverified' WHEN 'trial' THEN state='trial' WHEN 'trial_over' THEN state='trial_over' WHEN 'soon' THEN state='soon' WHEN 'expired' THEN state='expired' WHEN 'hold' THEN state='hold' ELSE false END
), paged AS (
 SELECT * FROM filtered ORDER BY CASE WHEN p_sort='custom' THEN COALESCE(admin_sort,2147483647) END ASC,CASE WHEN p_sort='name' THEN COALESCE(NULLIF(full_name,''),email) END ASC,CASE WHEN p_sort='ending' THEN (access->>'subscription_end')::date END ASC NULLS LAST,CASE WHEN p_sort='oldest' THEN created_at END ASC,CASE WHEN p_sort IN ('newest','custom') THEN created_at END DESC,id LIMIT 25 OFFSET (greatest(p_page,1)-1)*25
)
SELECT jsonb_build_object('rows',COALESCE((SELECT jsonb_agg(to_jsonb(x) - 'a_status' - 'a_reason' - 'a_trial' - 'a_end' - 'applicant') FROM paged x),'[]'::jsonb),'total',(SELECT count(*) FROM filtered),'summary',jsonb_build_object(
 'total',(SELECT count(*) FROM scoped),
 'active',(SELECT count(*) FROM scoped WHERE state IN ('active','soon')),
 'soon',(SELECT count(*) FROM scoped WHERE state='soon'),
 'expired',(SELECT count(*) FROM scoped WHERE state='expired'),
 'hold',(SELECT count(*) FROM scoped WHERE state='hold'),
 'new',(SELECT count(*) FROM scoped WHERE state='new'),
 'unverified',(SELECT count(*) FROM scoped WHERE state='unverified'),
 'trial',(SELECT count(*) FROM scoped WHERE state='trial'),
 'trial_over',(SELECT count(*) FROM scoped WHERE state='trial_over'),
 'admins',(SELECT count(*) FROM scoped WHERE is_admin),
 'arrears',(SELECT count(*) FROM scoped WHERE has_arrears),
 'no_payment',(SELECT count(*) FROM scoped WHERE last_paid IS NULL),
 'new_month',(SELECT count(*) FROM scoped WHERE created_at>=date_trunc('month',now())),
 'paid_month',(SELECT COALESCE(sum(amount),0) FROM public.subscription_payments WHERE paid_on>=date_trunc('month',CURRENT_DATE)::date),
 'app_bd',(SELECT count(*) FROM everyone WHERE applicant AND region='bd'),
 'app_intl',(SELECT count(*) FROM everyone WHERE applicant AND region='intl'),
 'app_trial',(SELECT count(*) FROM everyone WHERE applicant AND state='trial'),
 'app_trial_over',(SELECT count(*) FROM everyone WHERE applicant AND state='trial_over'),
 'online',(SELECT count(*) FROM scoped WHERE last_seen>now()-interval '3 minutes'))) INTO result;
RETURN result;
END $function$;