ALTER TABLE public.app_defaults DROP CONSTRAINT app_defaults_id_check;
ALTER TABLE public.app_defaults ADD CONSTRAINT app_defaults_id_check CHECK (id IN (1,2));

ALTER TABLE public.quick_tasks ADD COLUMN sort_order integer NOT NULL DEFAULT 0;
ALTER TABLE public.admin_customer_notes ADD COLUMN sort_order integer;
ALTER TABLE public.user_devices ADD COLUMN last_ip text NOT NULL DEFAULT '';
ALTER TABLE public.user_devices ADD COLUMN last_place text NOT NULL DEFAULT '';

CREATE OR REPLACE FUNCTION public.admin_reorder_members(p_offset integer, p_ids uuid[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin permission required'; END IF;
IF p_offset<0 OR cardinality(p_ids)>100 THEN RAISE EXCEPTION 'Invalid order'; END IF;
INSERT INTO public.admin_customer_notes(user_id,note,payment_note,has_arrears,arrears_note,sort_order)
SELECT u.id,'','',false,'',p_offset+u.n FROM unnest(p_ids) WITH ORDINALITY u(id,n) WHERE EXISTS(SELECT 1 FROM public.profiles WHERE id=u.id)
ON CONFLICT(user_id) DO UPDATE SET sort_order=excluded.sort_order;
END $$;
REVOKE ALL ON FUNCTION public.admin_reorder_members(integer,uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_reorder_members(integer,uuid[]) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_admin(p_user uuid, p_on boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin permission required'; END IF;
IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=p_user) THEN RAISE EXCEPTION 'Member not found'; END IF;
PERFORM pg_advisory_xact_lock(hashtext('pressforma_admin_roles'));
IF p_on THEN
 INSERT INTO public.user_roles(user_id,role) SELECT p_user,'admin' WHERE NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=p_user AND role='admin');
ELSE
 IF p_user=auth.uid() THEN RAISE EXCEPTION 'Cannot remove yourself'; END IF;
 IF (SELECT count(*) FROM public.user_roles WHERE role='admin')<=1 THEN RAISE EXCEPTION 'Last admin'; END IF;
 DELETE FROM public.user_roles WHERE user_id=p_user AND role='admin';
END IF;
INSERT INTO public.admin_audit(actor_id,target_id,action,details) VALUES(auth.uid(),p_user,CASE WHEN p_on THEN 'admin_granted' ELSE 'admin_revoked' END,'{}'::jsonb);
END $$;
REVOKE ALL ON FUNCTION public.admin_set_admin(uuid,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_admin(uuid,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.log_password_change()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
INSERT INTO public.admin_audit(actor_id,target_id,action,details) VALUES(auth.uid(),auth.uid(),'password_changed','{}'::jsonb);
END $$;
REVOKE ALL ON FUNCTION public.log_password_change() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_password_change() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_members_list(p_search text DEFAULT ''::text, p_filter text DEFAULT 'all'::text, p_sort text DEFAULT 'newest'::text, p_page integer DEFAULT 1)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE result jsonb;
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin permission required'; END IF;
WITH members AS (
 SELECT p.*,to_jsonb(a) AS access,COALESCE(n.has_arrears,false) AS has_arrears,n.arrears_note,n.sort_order AS admin_sort,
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
 SELECT * FROM filtered ORDER BY CASE WHEN p_sort='custom' THEN COALESCE(admin_sort,2147483647) END ASC,CASE WHEN p_sort='name' THEN COALESCE(NULLIF(full_name,''),email) END ASC,CASE WHEN p_sort='ending' THEN (access->>'subscription_end')::date END ASC NULLS LAST,CASE WHEN p_sort='oldest' THEN created_at END ASC,CASE WHEN p_sort IN ('newest','custom') THEN created_at END DESC,id LIMIT 25 OFFSET (greatest(p_page,1)-1)*25
)
SELECT jsonb_build_object('rows',COALESCE((SELECT jsonb_agg(to_jsonb(x)) FROM paged x),'[]'::jsonb),'total',(SELECT count(*) FROM filtered),'summary',jsonb_build_object('total',(SELECT count(*) FROM members),'active',(SELECT count(*) FROM members WHERE access->>'status'='active' AND sub_state<>'expired'),'expired',(SELECT count(*) FROM members WHERE sub_state='expired'),'soon',(SELECT count(*) FROM members WHERE sub_state='soon'),'hold',(SELECT count(*) FROM members WHERE access->>'status'='hold'),'arrears',(SELECT count(*) FROM members WHERE has_arrears),'no_payment',(SELECT count(*) FROM members WHERE last_paid IS NULL),'new_month',(SELECT count(*) FROM members WHERE created_at>=date_trunc('month',now())),'paid_month',(SELECT COALESCE(sum(amount),0) FROM public.subscription_payments WHERE paid_on>=date_trunc('month',CURRENT_DATE)::date),'online',(SELECT count(*) FROM members WHERE last_seen>now()-interval '3 minutes'))) INTO result;
RETURN result;
END $function$;