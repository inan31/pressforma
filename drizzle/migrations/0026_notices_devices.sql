CREATE TABLE public.notices(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 title_bn text NOT NULL DEFAULT '',
 body_bn text NOT NULL DEFAULT '',
 title_en text NOT NULL DEFAULT '',
 body_en text NOT NULL DEFAULT '',
 level text NOT NULL DEFAULT 'info',
 starts_on date,
 ends_on date,
 enabled boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.notices TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.notices TO authenticated;
GRANT ALL ON public.notices TO service_role;
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read live notices" ON public.notices FOR SELECT TO authenticated USING ((enabled AND (starts_on IS NULL OR starts_on<=CURRENT_DATE) AND (ends_on IS NULL OR ends_on>=CURRENT_DATE)) OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin insert notices" ON public.notices FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin update notices" ON public.notices FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin delete notices" ON public.notices FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.user_devices(
 user_id uuid NOT NULL,
 device_id text NOT NULL,
 label text NOT NULL DEFAULT '',
 first_seen timestamptz NOT NULL DEFAULT now(),
 last_seen timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,device_id)
);
GRANT SELECT, INSERT, UPDATE ON public.user_devices TO authenticated;
GRANT ALL ON public.user_devices TO service_role;
ALTER TABLE public.user_devices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own or admin read devices" ON public.user_devices FOR SELECT TO authenticated USING (user_id=auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "own device insert" ON public.user_devices FOR INSERT TO authenticated WITH CHECK (user_id=auth.uid() AND length(device_id)<=64 AND length(label)<=120);
CREATE POLICY "own device update" ON public.user_devices FOR UPDATE TO authenticated USING (user_id=auth.uid()) WITH CHECK (user_id=auth.uid() AND length(device_id)<=64 AND length(label)<=120);

CREATE OR REPLACE FUNCTION public.admin_members_list(p_search text DEFAULT ''::text, p_filter text DEFAULT 'all'::text, p_sort text DEFAULT 'newest'::text, p_page integer DEFAULT 1)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE result jsonb;
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin permission required'; END IF;
WITH members AS (
 SELECT p.*,to_jsonb(a) AS access,COALESCE(n.has_arrears,false) AS has_arrears,n.arrears_note,
 EXISTS(SELECT 1 FROM public.user_roles r WHERE r.user_id=p.id AND r.role='admin') AS is_admin,
 CASE WHEN a.subscription_end IS NULL THEN 'none' WHEN a.subscription_end<CURRENT_DATE THEN 'expired' WHEN a.subscription_end<=CURRENT_DATE+7 THEN 'soon' ELSE 'active' END AS sub_state,
 (SELECT max(paid_on) FROM public.subscription_payments pay WHERE pay.user_id=p.id AND amount>0) AS last_paid,
 (SELECT max(last_seen) FROM public.user_devices d WHERE d.user_id=p.id) AS last_seen,
 (SELECT count(*) FROM public.user_devices d WHERE d.user_id=p.id AND d.last_seen>now()-interval '30 days') AS device_count
 FROM public.profiles p LEFT JOIN public.account_access a ON a.user_id=p.id LEFT JOIN public.admin_customer_notes n ON n.user_id=p.id
), filtered AS (
 SELECT * FROM members m WHERE (p_search='' OR concat_ws(' ',full_name,company,email,phone,phones::text) ILIKE '%'||p_search||'%') AND
 CASE p_filter WHEN 'all' THEN true WHEN 'new' THEN created_at>=now()-interval '30 days' WHEN 'active' THEN access->>'status'='active' AND sub_state<>'expired' WHEN 'hold' THEN access->>'status'='hold' WHEN 'no_payment' THEN last_paid IS NULL WHEN 'unpaid' THEN has_arrears WHEN 'arrears' THEN has_arrears WHEN 'none' THEN sub_state='none' WHEN 'expired' THEN sub_state='expired' WHEN 'soon' THEN sub_state='soon' ELSE false END
), paged AS (
 SELECT * FROM filtered ORDER BY CASE WHEN p_sort='name' THEN COALESCE(NULLIF(full_name,''),email) END ASC,CASE WHEN p_sort='ending' THEN (access->>'subscription_end')::date END ASC NULLS LAST,CASE WHEN p_sort='oldest' THEN created_at END ASC,CASE WHEN p_sort='newest' THEN created_at END DESC,id LIMIT 25 OFFSET (greatest(p_page,1)-1)*25
)
SELECT jsonb_build_object('rows',COALESCE((SELECT jsonb_agg(to_jsonb(x)) FROM paged x),'[]'::jsonb),'total',(SELECT count(*) FROM filtered),'summary',jsonb_build_object('total',(SELECT count(*) FROM members),'active',(SELECT count(*) FROM members WHERE access->>'status'='active' AND sub_state<>'expired'),'expired',(SELECT count(*) FROM members WHERE sub_state='expired'),'soon',(SELECT count(*) FROM members WHERE sub_state='soon'),'hold',(SELECT count(*) FROM members WHERE access->>'status'='hold'),'arrears',(SELECT count(*) FROM members WHERE has_arrears),'no_payment',(SELECT count(*) FROM members WHERE last_paid IS NULL),'new_month',(SELECT count(*) FROM members WHERE created_at>=date_trunc('month',now())),'paid_month',(SELECT COALESCE(sum(amount),0) FROM public.subscription_payments WHERE paid_on>=date_trunc('month',CURRENT_DATE)::date),'online',(SELECT count(*) FROM members WHERE last_seen>now()-interval '3 minutes'))) INTO result;
RETURN result;
END $function$;