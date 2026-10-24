DROP FUNCTION IF EXISTS public.admin_members_list(text,text,text,integer);

CREATE OR REPLACE FUNCTION public.admin_members_list(p_search text DEFAULT ''::text, p_filter text DEFAULT 'all'::text, p_sort text DEFAULT 'newest'::text, p_page integer DEFAULT 1, p_region text DEFAULT 'all'::text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE result jsonb;
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin permission required'; END IF;
WITH base AS (
 SELECT p.*,to_jsonb(a) AS access,COALESCE(n.has_arrears,false) AS has_arrears,n.arrears_note,n.sort_order AS admin_sort,
 EXISTS(SELECT 1 FROM public.user_roles r WHERE r.user_id=p.id AND r.role='admin') AS is_admin,
 CASE WHEN a.subscription_end IS NULL THEN 'none' WHEN a.subscription_end<CURRENT_DATE THEN 'expired' WHEN a.subscription_end<=CURRENT_DATE+7 THEN 'soon' ELSE 'active' END AS sub_state,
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
  WHEN a_status='active' AND a_end>CURRENT_DATE+7 THEN 'active'
  WHEN a_status='active' AND a_end>=CURRENT_DATE THEN 'soon'
  WHEN a_trial IS NOT NULL AND a_trial>now() THEN 'trial'
  WHEN a_status='active' THEN 'expired'
  WHEN a_trial IS NOT NULL THEN 'trial_over'
  ELSE 'new' END AS state
 FROM base b WHERE p_region='all' OR b.region=p_region
), filtered AS (
 SELECT * FROM members m WHERE (p_search='' OR concat_ws(' ',full_name,company,email,phone,phones::text) ILIKE '%'||p_search||'%') AND
 CASE p_filter WHEN 'all' THEN true WHEN 'admins' THEN is_admin WHEN 'active' THEN state IN ('active','soon') WHEN 'no_payment' THEN last_paid IS NULL WHEN 'unpaid' THEN has_arrears WHEN 'arrears' THEN has_arrears WHEN 'none' THEN sub_state='none'
  WHEN 'new' THEN state='new' WHEN 'unverified' THEN state='unverified' WHEN 'trial' THEN state='trial' WHEN 'trial_over' THEN state='trial_over' WHEN 'soon' THEN state='soon' WHEN 'expired' THEN state='expired' WHEN 'hold' THEN state='hold' ELSE false END
), paged AS (
 SELECT * FROM filtered ORDER BY CASE WHEN p_sort='custom' THEN COALESCE(admin_sort,2147483647) END ASC,CASE WHEN p_sort='name' THEN COALESCE(NULLIF(full_name,''),email) END ASC,CASE WHEN p_sort='ending' THEN (access->>'subscription_end')::date END ASC NULLS LAST,CASE WHEN p_sort='oldest' THEN created_at END ASC,CASE WHEN p_sort IN ('newest','custom') THEN created_at END DESC,id LIMIT 25 OFFSET (greatest(p_page,1)-1)*25
)
SELECT jsonb_build_object('rows',COALESCE((SELECT jsonb_agg(to_jsonb(x) - 'a_status' - 'a_reason' - 'a_trial' - 'a_end') FROM paged x),'[]'::jsonb),'total',(SELECT count(*) FROM filtered),'summary',jsonb_build_object(
 'total',(SELECT count(*) FROM members),
 'active',(SELECT count(*) FROM members WHERE state IN ('active','soon')),
 'soon',(SELECT count(*) FROM members WHERE state='soon'),
 'expired',(SELECT count(*) FROM members WHERE state='expired'),
 'hold',(SELECT count(*) FROM members WHERE state='hold'),
 'new',(SELECT count(*) FROM members WHERE state='new'),
 'unverified',(SELECT count(*) FROM members WHERE state='unverified'),
 'trial',(SELECT count(*) FROM members WHERE state='trial'),
 'trial_over',(SELECT count(*) FROM members WHERE state='trial_over'),
 'admins',(SELECT count(*) FROM members WHERE is_admin),
 'arrears',(SELECT count(*) FROM members WHERE has_arrears),
 'no_payment',(SELECT count(*) FROM members WHERE last_paid IS NULL),
 'new_month',(SELECT count(*) FROM members WHERE created_at>=date_trunc('month',now())),
 'paid_month',(SELECT COALESCE(sum(amount),0) FROM public.subscription_payments WHERE paid_on>=date_trunc('month',CURRENT_DATE)::date),
 'online',(SELECT count(*) FROM members WHERE last_seen>now()-interval '3 minutes'))) INTO result;
RETURN result;
END $function$;
REVOKE ALL ON FUNCTION public.admin_members_list(text,text,text,integer,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_members_list(text,text,text,integer,text) TO authenticated;

-- Taking a payment switches the account on (except a hard block) and closes the sign-up request.
CREATE OR REPLACE FUNCTION public.admin_extend_membership(p_user uuid, p_days integer, p_amount numeric, p_note text, p_request uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE a public.account_access%ROWTYPE; existing public.subscription_payments%ROWTYPE; new_end date;
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin permission required'; END IF;
IF p_days IS NULL OR p_days<1 OR p_days>3660 OR p_amount IS NULL OR p_amount<0 OR p_amount>100000000 OR p_request IS NULL THEN RAISE EXCEPTION 'Invalid renewal'; END IF;
SELECT * INTO a FROM public.account_access WHERE user_id=p_user FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Account not found'; END IF;
SELECT * INTO existing FROM public.subscription_payments WHERE request_id=p_request;
IF FOUND THEN
 IF existing.user_id<>p_user OR existing.days_added<>p_days OR existing.amount<>p_amount OR existing.note<>COALESCE(p_note,'') THEN RAISE EXCEPTION 'Request conflict'; END IF;
 RETURN jsonb_build_object('ok',true,'end',existing.new_end);
END IF;
new_end:=greatest(COALESCE(a.subscription_end,CURRENT_DATE),CURRENT_DATE)+p_days;
UPDATE public.account_access SET subscription_end=new_end,subscription_start=CASE WHEN a.subscription_end>=CURRENT_DATE THEN COALESCE(a.subscription_start,CURRENT_DATE) ELSE CURRENT_DATE END,
 status=CASE WHEN a.status='blocked' THEN a.status ELSE 'active' END, hold_reason=CASE WHEN a.status='blocked' THEN a.hold_reason ELSE '' END, updated_at=now() WHERE user_id=p_user;
UPDATE public.intl_signups SET status='active', updated_at=now() WHERE user_id=p_user AND status<>'active';
INSERT INTO public.subscription_payments(user_id,paid_on,amount,days_added,new_end,note,created_by,request_id) VALUES(p_user,CURRENT_DATE,p_amount,p_days,new_end,COALESCE(p_note,''),auth.uid(),p_request);
INSERT INTO public.admin_audit(actor_id,target_id,action,details) VALUES(auth.uid(),p_user,'subscription_extended',jsonb_build_object('days',p_days,'amount',p_amount,'new_end',new_end));
RETURN jsonb_build_object('ok',true,'end',new_end);
END $function$;
REVOKE EXECUTE ON FUNCTION public.admin_extend_membership(uuid,integer,numeric,text,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_extend_membership(uuid,integer,numeric,text,uuid) TO authenticated;