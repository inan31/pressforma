ALTER TABLE public.account_access ADD COLUMN IF NOT EXISTS app_full boolean NOT NULL DEFAULT true, ADD COLUMN IF NOT EXISTS addon_market boolean NOT NULL DEFAULT false;
UPDATE public.account_access SET app_full = (plan_scope<>'market'), addon_market = (plan_scope='market');
COMMENT ON COLUMN public.account_access.plan_scope IS 'DEPRECATED: replaced by app_full + addon_market';

CREATE OR REPLACE FUNCTION public.account_is_active()
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $f$
SELECT public.has_role(auth.uid(),'admin') OR EXISTS(SELECT 1 FROM public.account_access WHERE user_id=auth.uid() AND app_full AND (
 (status='active' AND (subscription_end IS NULL OR subscription_end >= CURRENT_DATE)) OR
 (status<>'blocked' AND trial_ends_at IS NOT NULL AND trial_ends_at > now() AND (trial_starts_at IS NULL OR trial_starts_at <= now()))))
$f$;

CREATE OR REPLACE FUNCTION public.admin_set_plan(p_user uuid, p_full boolean, p_market boolean)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
 IF NOT p_full AND NOT p_market THEN RAISE EXCEPTION 'At least one plan'; END IF;
 UPDATE public.account_access SET app_full=p_full, addon_market=p_market, plan_scope=CASE WHEN p_full THEN 'full' ELSE 'market' END, updated_at=now() WHERE user_id=p_user;
 INSERT INTO public.admin_audit(actor_id,target_id,action,details) VALUES(auth.uid(),p_user,'plan_changed',jsonb_build_object('full',p_full,'market',p_market));
END $f$;

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT '', ADD COLUMN IF NOT EXISTS zip text NOT NULL DEFAULT '', ADD COLUMN IF NOT EXISTS country text NOT NULL DEFAULT '';
UPDATE public.profiles p SET city=left(s.city,80), zip=left(s.zip,20), country=left(s.country,80),
 address=CASE WHEN s.address<>'' THEN left(s.address,300) ELSE p.address END
 FROM public.intl_signups s WHERE s.user_id=p.id AND p.city='' AND p.country='';

CREATE OR REPLACE FUNCTION public.validate_profile()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $f$ BEGIN IF length(NEW.full_name)>200 OR length(NEW.company)>300 OR length(NEW.phone)>50 OR length(NEW.address)>2000 OR length(NEW.city)>80 OR length(NEW.zip)>20 OR length(NEW.country)>80 THEN RAISE EXCEPTION 'Profile field too long'; END IF; NEW.updated_at=now(); RETURN NEW; END $f$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$
DECLARE m jsonb := COALESCE(NEW.raw_user_meta_data,'{}'::jsonb); self boolean := NEW.email_confirmed_at IS NULL;
BEGIN
  INSERT INTO public.profiles(id,email,full_name,company,phone,address,city,zip,country,phones) VALUES(NEW.id,COALESCE(NEW.email,''),left(COALESCE(m->>'full_name',''),120),left(COALESCE(m->>'business',''),160),left(COALESCE(m->>'phone',''),40),left(COALESCE(m->>'address',''),300),left(COALESCE(m->>'city',''),80),left(COALESCE(m->>'zip',''),20),left(COALESCE(m->>'country',''),80),
   CASE WHEN COALESCE(m->>'phone','')<>'' THEN jsonb_build_array(jsonb_build_object('label','','number',left(m->>'phone',40))) ELSE '[]'::jsonb END) ON CONFLICT(id) DO NOTHING;
  IF self THEN
    INSERT INTO public.account_access(user_id,started_at,status,hold_reason) VALUES(NEW.id,NEW.created_at,'hold','Self registration — subscription pending') ON CONFLICT DO NOTHING;
    INSERT INTO public.intl_signups(user_id,email,full_name,business,country,city,phone,work_type,machines,plan,region,address,zip)
    VALUES(NEW.id,COALESCE(NEW.email,''),left(COALESCE(m->>'full_name',''),120),left(COALESCE(m->>'business',''),160),left(COALESCE(m->>'country',''),80),left(COALESCE(m->>'city',''),80),left(COALESCE(m->>'phone',''),40),'','',left(COALESCE(m->>'plan',''),20),CASE WHEN m->>'country' ~* '^bangladesh$' THEN 'bd' ELSE 'intl' END,left(COALESCE(m->>'address',''),200),left(COALESCE(m->>'zip',''),20))
    ON CONFLICT DO NOTHING;
  ELSE
    INSERT INTO public.account_access(user_id,started_at) VALUES(NEW.id,NEW.created_at) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $f$;

CREATE OR REPLACE FUNCTION public.admin_save_member(p_user uuid, p_profile jsonb, p_notes jsonb, p_started timestamp with time zone, p_start date, p_end date)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin permission required'; END IF;
IF p_started IS NULL OR (p_start IS NOT NULL AND p_end IS NOT NULL AND p_start>p_end) THEN RAISE EXCEPTION 'Invalid membership dates'; END IF;
IF COALESCE(length(trim(p_profile->>'full_name')),0)=0 OR jsonb_typeof(p_profile->'phones')<>'array' OR jsonb_array_length(p_profile->'phones')>10 THEN RAISE EXCEPTION 'Invalid profile'; END IF;
UPDATE public.profiles SET full_name=p_profile->>'full_name',company=COALESCE(p_profile->>'company',''),address=COALESCE(p_profile->>'address',''),city=COALESCE(p_profile->>'city',city),zip=COALESCE(p_profile->>'zip',zip),country=COALESCE(p_profile->>'country',country),phone=COALESCE(p_profile->'phones'->0->>'number',''),phones=p_profile->'phones',updated_at=now() WHERE id=p_user;
IF NOT FOUND THEN RAISE EXCEPTION 'Member not found'; END IF;
INSERT INTO public.admin_customer_notes(user_id,note,payment_note,has_arrears,arrears_note) VALUES(p_user,COALESCE(p_notes->>'note',''),COALESCE(p_notes->>'payment_note',''),COALESCE((p_notes->>'has_arrears')::boolean,false),COALESCE(p_notes->>'arrears_note','')) ON CONFLICT(user_id) DO UPDATE SET note=excluded.note,payment_note=excluded.payment_note,has_arrears=excluded.has_arrears,arrears_note=excluded.arrears_note;
UPDATE public.account_access SET started_at=p_started,subscription_start=p_start,subscription_end=p_end,updated_at=now() WHERE user_id=p_user;
INSERT INTO public.admin_audit(actor_id,target_id,action,details) VALUES(auth.uid(),p_user,'profile_updated',jsonb_build_object('has_arrears',COALESCE((p_notes->>'has_arrears')::boolean,false)));
END $f$;

CREATE TABLE public.subscription_cancel_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 reason text NOT NULL DEFAULT '',
 status text NOT NULL DEFAULT 'pending',
 created_at timestamptz NOT NULL DEFAULT now(),
 resolved_at timestamptz
);
CREATE UNIQUE INDEX subscription_cancel_one_pending ON public.subscription_cancel_requests(user_id) WHERE status='pending';
GRANT SELECT, INSERT ON public.subscription_cancel_requests TO authenticated;
GRANT ALL ON public.subscription_cancel_requests TO service_role;
ALTER TABLE public.subscription_cancel_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own or admin read cancel" ON public.subscription_cancel_requests FOR SELECT TO authenticated USING (user_id=auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "own insert cancel" ON public.subscription_cancel_requests FOR INSERT TO authenticated WITH CHECK (user_id=auth.uid() AND status='pending' AND length(reason)<=1000);

CREATE OR REPLACE FUNCTION public.audit_cancel_request()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$ BEGIN NEW.created_at=now(); NEW.resolved_at=NULL; INSERT INTO public.admin_audit(actor_id,target_id,action,details) VALUES(NEW.user_id,NEW.user_id,'subscription_cancel_requested','{}'::jsonb); RETURN NEW; END $f$;
CREATE TRIGGER cancel_request_audit BEFORE INSERT ON public.subscription_cancel_requests FOR EACH ROW EXECUTE FUNCTION public.audit_cancel_request();

CREATE OR REPLACE FUNCTION public.resolve_cancel_request(p_id uuid)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$ DECLARE t uuid; BEGIN IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
 UPDATE public.subscription_cancel_requests SET status='done', resolved_at=now() WHERE id=p_id AND status='pending' RETURNING user_id INTO t;
 IF t IS NOT NULL THEN INSERT INTO public.admin_audit(actor_id,target_id,action,details) VALUES(auth.uid(),t,'subscription_cancel_resolved','{}'::jsonb); END IF; END $f$;