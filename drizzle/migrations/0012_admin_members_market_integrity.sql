ALTER TABLE public.admin_customer_notes ADD COLUMN IF NOT EXISTS has_arrears boolean NOT NULL DEFAULT false, ADD COLUMN IF NOT EXISTS arrears_note text NOT NULL DEFAULT '';
ALTER TABLE public.subscription_payments ADD COLUMN IF NOT EXISTS request_id uuid;
CREATE UNIQUE INDEX IF NOT EXISTS subscription_payments_request_unique ON public.subscription_payments(request_id) WHERE request_id IS NOT NULL;
CREATE OR REPLACE FUNCTION public.admin_members_list(p_search text DEFAULT '',p_filter text DEFAULT 'all',p_sort text DEFAULT 'newest',p_page integer DEFAULT 1) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb;
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin permission required'; END IF;
WITH members AS (
 SELECT p.*,to_jsonb(a) AS access,COALESCE(n.has_arrears,false) AS has_arrears,n.arrears_note,
 EXISTS(SELECT 1 FROM public.user_roles r WHERE r.user_id=p.id AND r.role='admin') AS is_admin,
 CASE WHEN a.subscription_end IS NULL THEN 'none' WHEN a.subscription_end<CURRENT_DATE THEN 'expired' WHEN a.subscription_end<=CURRENT_DATE+7 THEN 'soon' ELSE 'active' END AS sub_state,
 (SELECT max(paid_on) FROM public.subscription_payments pay WHERE pay.user_id=p.id AND amount>0) AS last_paid
 FROM public.profiles p LEFT JOIN public.account_access a ON a.user_id=p.id LEFT JOIN public.admin_customer_notes n ON n.user_id=p.id
), filtered AS (
 SELECT * FROM members m WHERE (p_search='' OR concat_ws(' ',full_name,company,email,phone,phones::text) ILIKE '%'||p_search||'%') AND
 CASE p_filter WHEN 'all' THEN true WHEN 'new' THEN created_at>=now()-interval '30 days' WHEN 'active' THEN access->>'status'='active' AND sub_state<>'expired' WHEN 'hold' THEN access->>'status'='hold' WHEN 'no_payment' THEN last_paid IS NULL WHEN 'unpaid' THEN has_arrears WHEN 'arrears' THEN has_arrears WHEN 'none' THEN sub_state='none' WHEN 'expired' THEN sub_state='expired' WHEN 'soon' THEN sub_state='soon' ELSE false END
), paged AS (
 SELECT * FROM filtered ORDER BY CASE WHEN p_sort='name' THEN COALESCE(NULLIF(full_name,''),email) END ASC,CASE WHEN p_sort='ending' THEN (access->>'subscription_end')::date END ASC NULLS LAST,CASE WHEN p_sort='oldest' THEN created_at END ASC,CASE WHEN p_sort='newest' THEN created_at END DESC,id LIMIT 25 OFFSET (greatest(p_page,1)-1)*25
)
SELECT jsonb_build_object('rows',COALESCE((SELECT jsonb_agg(to_jsonb(x)) FROM paged x),'[]'::jsonb),'total',(SELECT count(*) FROM filtered),'summary',jsonb_build_object('total',(SELECT count(*) FROM members),'active',(SELECT count(*) FROM members WHERE access->>'status'='active' AND sub_state<>'expired'),'expired',(SELECT count(*) FROM members WHERE sub_state='expired'),'soon',(SELECT count(*) FROM members WHERE sub_state='soon'),'hold',(SELECT count(*) FROM members WHERE access->>'status'='hold'),'arrears',(SELECT count(*) FROM members WHERE has_arrears),'no_payment',(SELECT count(*) FROM members WHERE last_paid IS NULL),'new_month',(SELECT count(*) FROM members WHERE created_at>=date_trunc('month',now())),'paid_month',(SELECT COALESCE(sum(amount),0) FROM public.subscription_payments WHERE paid_on>=date_trunc('month',CURRENT_DATE)::date))) INTO result;
RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.admin_members_list(text,text,text,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_members_list(text,text,text,integer) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.admin_extend_membership(p_user uuid,p_days integer,p_amount numeric,p_note text,p_request uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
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
UPDATE public.account_access SET subscription_end=new_end,subscription_start=CASE WHEN a.subscription_end>=CURRENT_DATE THEN COALESCE(a.subscription_start,CURRENT_DATE) ELSE CURRENT_DATE END,updated_at=now() WHERE user_id=p_user;
INSERT INTO public.subscription_payments(user_id,paid_on,amount,days_added,new_end,note,created_by,request_id) VALUES(p_user,CURRENT_DATE,p_amount,p_days,new_end,COALESCE(p_note,''),auth.uid(),p_request);
INSERT INTO public.admin_audit(actor_id,target_id,action,details) VALUES(auth.uid(),p_user,'subscription_extended',jsonb_build_object('days',p_days,'amount',p_amount,'new_end',new_end));
RETURN jsonb_build_object('ok',true,'end',new_end);
END $$;
REVOKE ALL ON FUNCTION public.admin_extend_membership(uuid,integer,numeric,text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_extend_membership(uuid,integer,numeric,text,uuid) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.admin_save_member(p_user uuid,p_profile jsonb,p_notes jsonb,p_started timestamptz,p_start date,p_end date) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin permission required'; END IF;
IF p_started IS NULL OR (p_start IS NOT NULL AND p_end IS NOT NULL AND p_start>p_end) THEN RAISE EXCEPTION 'Invalid membership dates'; END IF;
IF COALESCE(length(trim(p_profile->>'full_name')),0)=0 OR jsonb_typeof(p_profile->'phones')<>'array' OR jsonb_array_length(p_profile->'phones')>10 THEN RAISE EXCEPTION 'Invalid profile'; END IF;
UPDATE public.profiles SET full_name=p_profile->>'full_name',company=COALESCE(p_profile->>'company',''),address=COALESCE(p_profile->>'address',''),phone=COALESCE(p_profile->'phones'->0->>'number',''),phones=p_profile->'phones',updated_at=now() WHERE id=p_user;
IF NOT FOUND THEN RAISE EXCEPTION 'Member not found'; END IF;
INSERT INTO public.admin_customer_notes(user_id,note,payment_note,has_arrears,arrears_note) VALUES(p_user,COALESCE(p_notes->>'note',''),COALESCE(p_notes->>'payment_note',''),COALESCE((p_notes->>'has_arrears')::boolean,false),COALESCE(p_notes->>'arrears_note','')) ON CONFLICT(user_id) DO UPDATE SET note=excluded.note,payment_note=excluded.payment_note,has_arrears=excluded.has_arrears,arrears_note=excluded.arrears_note;
UPDATE public.account_access SET started_at=p_started,subscription_start=p_start,subscription_end=p_end,updated_at=now() WHERE user_id=p_user;
INSERT INTO public.admin_audit(actor_id,target_id,action,details) VALUES(auth.uid(),p_user,'profile_updated',jsonb_build_object('has_arrears',COALESCE((p_notes->>'has_arrears')::boolean,false)));
END $$;
REVOKE ALL ON FUNCTION public.admin_save_member(uuid,jsonb,jsonb,timestamptz,date,date) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_save_member(uuid,jsonb,jsonb,timestamptz,date,date) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.admin_publish_market(p_data jsonb,p_expected jsonb) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE k text; previous jsonb; current_stamp timestamptz; changed integer:=0; old_item jsonb; new_item jsonb; old_price text; new_price text; item_name text;
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin permission required'; END IF;
PERFORM pg_advisory_xact_lock(hashtext('pressforma_market_publish'));
FOREACH k IN ARRAY ARRAY['papers','plates','sizes','costGroups'] LOOP
 IF jsonb_typeof(p_data->k) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid market section'; END IF;
 SELECT data,updated_at INTO previous,current_stamp FROM public.central_presets WHERE kind=k FOR UPDATE;
 IF current_stamp IS DISTINCT FROM NULLIF(p_expected->>k,'')::timestamptz THEN RAISE EXCEPTION 'Market was changed; reload before saving'; END IF;
 IF previous IS NOT DISTINCT FROM p_data->k THEN CONTINUE; END IF;
 IF k='costGroups' THEN
 FOR new_item IN SELECT i||jsonb_build_object('name',g->>'name'||' → '||i->>'name') FROM jsonb_array_elements(p_data->k) g CROSS JOIN LATERAL jsonb_array_elements(g->'items') i LOOP
 SELECT i INTO old_item FROM jsonb_array_elements(COALESCE(previous,'[]'::jsonb)) g CROSS JOIN LATERAL jsonb_array_elements(g->'items') i WHERE i->>'id'=new_item->>'id' LIMIT 1;
 old_price:=COALESCE(old_item->'f'::text,old_item->>'total',''); new_price:=COALESCE(new_item->'f'::text,new_item->>'total','');
 IF old_item IS NOT NULL AND old_price<>new_price THEN INSERT INTO public.central_price_history(kind,item_id,name,old_price,new_price) VALUES(k,new_item->>'id',new_item->>'name',old_price,new_price); END IF;
 END LOOP;
 ELSE
 FOR new_item IN SELECT value FROM jsonb_array_elements(p_data->k) LOOP
 SELECT value INTO old_item FROM jsonb_array_elements(COALESCE(previous,'[]'::jsonb)) WHERE value->>'id'=new_item->>'id' LIMIT 1;
 IF k='papers' THEN old_price:=COALESCE(old_item->>'price','')||' / '||COALESCE(old_item->>'qty',CASE WHEN old_item->>'unit'='sheet' THEN '1' ELSE '500' END); new_price:=COALESCE(new_item->>'price','')||' / '||COALESCE(new_item->>'qty',CASE WHEN new_item->>'unit'='sheet' THEN '1' ELSE '500' END);
 ELSIF k='sizes' THEN old_price:=COALESCE(old_item->>'w','')||'×'||COALESCE(old_item->>'h',''); new_price:=COALESCE(new_item->>'w','')||'×'||COALESCE(new_item->>'h','');
 ELSE old_price:=COALESCE(old_item->>'price','');new_price:=COALESCE(new_item->>'price',''); END IF;
 IF old_item IS NOT NULL AND old_price<>new_price THEN INSERT INTO public.central_price_history(kind,item_id,name,old_price,new_price) VALUES(k,new_item->>'id',new_item->>'name',old_price,new_price); END IF;
 END LOOP;
 END IF;
 INSERT INTO public.central_presets(kind,data,updated_at) VALUES(k,p_data->k,now()) ON CONFLICT(kind) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at;
 changed:=changed+1;
END LOOP;
INSERT INTO public.admin_audit(actor_id,action,details) VALUES(auth.uid(),'market_published',jsonb_build_object('sections_changed',changed));
RETURN changed;
END $$;
REVOKE ALL ON FUNCTION public.admin_publish_market(jsonb,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_publish_market(jsonb,jsonb) TO authenticated,service_role;