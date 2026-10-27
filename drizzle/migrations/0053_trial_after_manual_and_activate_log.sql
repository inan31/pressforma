CREATE OR REPLACE FUNCTION public.trial_grace(p_user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
SELECT EXISTS(
 SELECT 1 FROM public.account_access a
 WHERE a.user_id=p_user AND a.trial_ends_at IS NOT NULL AND a.trial_ends_at <= now()
   AND a.status<>'blocked' AND NOT (a.status='hold' AND COALESCE(a.hold_reason,'') NOT ILIKE 'Self registration%')
   AND COALESCE((SELECT data->>(COALESCE((SELECT s.region FROM public.intl_signups s WHERE s.user_id=p_user),'bd')||'_after') FROM public.site_pages WHERE slug='trial-rules'),'auto')='manual')
$$;
REVOKE ALL ON FUNCTION public.trial_grace(uuid) FROM public, anon;

CREATE OR REPLACE FUNCTION public.my_trial_grace()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$ SELECT public.trial_grace(auth.uid()) $$;
REVOKE ALL ON FUNCTION public.my_trial_grace() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_trial_grace() TO authenticated;

CREATE OR REPLACE FUNCTION public.account_is_active()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
SELECT public.has_role(auth.uid(),'admin') OR EXISTS(SELECT 1 FROM public.account_access WHERE user_id=auth.uid() AND app_full AND (
 (status='active' AND (subscription_end IS NULL OR subscription_end >= CURRENT_DATE)) OR
 (status<>'blocked' AND NOT (status='hold' AND COALESCE(hold_reason,'') NOT ILIKE 'Self registration%')
   AND trial_ends_at IS NOT NULL AND trial_ends_at > now() AND (trial_starts_at IS NULL OR trial_starts_at <= now())))) 
 OR public.trial_grace(auth.uid())
$$;

CREATE OR REPLACE FUNCTION public.admin_activate_member(p_user uuid, p_start date, p_end date, p_amount numeric, p_note text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE a public.account_access%ROWTYPE;
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin permission required'; END IF;
IF p_start IS NULL OR p_end IS NULL OR p_end < p_start OR p_end - p_start > 3660 OR COALESCE(p_amount,0) < 0 OR length(COALESCE(p_note,''))>2000 THEN RAISE EXCEPTION 'Invalid dates'; END IF;
SELECT * INTO a FROM public.account_access WHERE user_id=p_user FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Account not found'; END IF;
UPDATE public.account_access SET subscription_start=p_start, subscription_end=p_end, status='active', hold_reason='', updated_at=now() WHERE user_id=p_user;
UPDATE public.intl_signups SET status='active', updated_at=now() WHERE user_id=p_user AND status<>'active';
INSERT INTO public.subscription_payments(user_id,paid_on,amount,days_added,new_end,note,created_by,request_id)
 VALUES(p_user,(now() AT TIME ZONE 'Asia/Dhaka')::date,COALESCE(p_amount,0),greatest(p_end-p_start,1),p_end,COALESCE(NULLIF(trim(p_note),''),'সদস্য করা হয়েছে'),auth.uid(),gen_random_uuid());
INSERT INTO public.admin_audit(actor_id,target_id,action,details) VALUES(auth.uid(),p_user,'member_activated',jsonb_build_object('start',p_start,'end',p_end,'amount',p_amount));
RETURN jsonb_build_object('ok',true,'end',p_end);
END $$;
REVOKE ALL ON FUNCTION public.admin_activate_member(uuid,date,date,numeric,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_activate_member(uuid,date,date,numeric,text) TO authenticated;