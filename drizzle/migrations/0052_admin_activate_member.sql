CREATE OR REPLACE FUNCTION public.admin_activate_member(p_user uuid, p_start date, p_end date, p_amount numeric, p_note text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE a public.account_access%ROWTYPE;
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin permission required'; END IF;
IF p_start IS NULL OR p_end IS NULL OR p_end < p_start OR p_end - p_start > 3660 OR COALESCE(p_amount,0) < 0 THEN RAISE EXCEPTION 'Invalid dates'; END IF;
SELECT * INTO a FROM public.account_access WHERE user_id=p_user FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Account not found'; END IF;
UPDATE public.account_access SET subscription_start=p_start, subscription_end=p_end, status='active', hold_reason='', updated_at=now() WHERE user_id=p_user;
UPDATE public.intl_signups SET status='active', updated_at=now() WHERE user_id=p_user AND status<>'active';
INSERT INTO public.subscription_payments(user_id,paid_on,amount,days_added,new_end,note,created_by,request_id)
 VALUES(p_user,CURRENT_DATE,COALESCE(p_amount,0),greatest(p_end-p_start,1),p_end,COALESCE(p_note,''),auth.uid(),gen_random_uuid());
INSERT INTO public.admin_audit(actor_id,target_id,action,details) VALUES(auth.uid(),p_user,'member_activated',jsonb_build_object('start',p_start,'end',p_end,'amount',p_amount));
RETURN jsonb_build_object('ok',true,'end',p_end);
END $$;
REVOKE ALL ON FUNCTION public.admin_activate_member(uuid,date,date,numeric,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_activate_member(uuid,date,date,numeric,text) TO authenticated;