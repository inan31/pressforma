ALTER TABLE public.job_quotations ADD COLUMN deleted_at timestamptz;
ALTER TABLE public.custom_quotations ADD COLUMN deleted_at timestamptz;
ALTER TABLE public.gang_layouts ADD COLUMN deleted_at timestamptz;
ALTER TABLE public.magazine_plans ADD COLUMN deleted_at timestamptz;
CREATE FUNCTION public.guard_quotation_trash() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF TG_OP='INSERT' THEN NEW.deleted_at := NULL; RETURN NEW; END IF;
 IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN NEW.deleted_at := now();
 ELSIF OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS NULL THEN
  IF OLD.deleted_at <= now() - interval '30 days' THEN RAISE EXCEPTION 'Restore period expired'; END IF;
 ELSIF OLD.deleted_at IS NOT NULL THEN RAISE EXCEPTION 'Restore quotation before editing';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER job_trash_guard BEFORE INSERT OR UPDATE ON public.job_quotations FOR EACH ROW EXECUTE FUNCTION public.guard_quotation_trash();
CREATE TRIGGER custom_trash_guard BEFORE INSERT OR UPDATE ON public.custom_quotations FOR EACH ROW EXECUTE FUNCTION public.guard_quotation_trash();
CREATE TRIGGER gang_trash_guard BEFORE INSERT OR UPDATE ON public.gang_layouts FOR EACH ROW EXECUTE FUNCTION public.guard_quotation_trash();
CREATE TRIGGER magazine_trash_guard BEFORE INSERT OR UPDATE ON public.magazine_plans FOR EACH ROW EXECUTE FUNCTION public.guard_quotation_trash();
CREATE FUNCTION public.quotation_trash_action(p_kind text,p_action text,p_id uuid DEFAULT NULL) RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE n integer;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 IF p_action NOT IN ('trash','restore','delete','empty') OR p_kind NOT IN ('job','custom','gang','magazine') THEN RAISE EXCEPTION 'Invalid action'; END IF;
 IF p_action<>'empty' AND p_id IS NULL THEN RAISE EXCEPTION 'Record required'; END IF;
 IF p_kind='job' THEN
  IF p_action='trash' THEN UPDATE public.job_quotations SET deleted_at=now() WHERE id=p_id AND user_id=auth.uid() AND deleted_at IS NULL;
  ELSIF p_action='restore' THEN UPDATE public.job_quotations SET deleted_at=NULL WHERE id=p_id AND user_id=auth.uid() AND deleted_at>now()-interval '30 days';
  ELSE DELETE FROM public.job_quotations WHERE user_id=auth.uid() AND deleted_at IS NOT NULL AND (p_action='empty' OR id=p_id); END IF;
 ELSIF p_kind='custom' THEN
  IF p_action='trash' THEN UPDATE public.custom_quotations SET deleted_at=now() WHERE id=p_id AND user_id=auth.uid() AND deleted_at IS NULL;
  ELSIF p_action='restore' THEN UPDATE public.custom_quotations SET deleted_at=NULL WHERE id=p_id AND user_id=auth.uid() AND deleted_at>now()-interval '30 days';
  ELSE DELETE FROM public.custom_quotations WHERE user_id=auth.uid() AND deleted_at IS NOT NULL AND (p_action='empty' OR id=p_id); END IF;
 ELSIF p_kind='gang' THEN
  IF p_action='trash' THEN UPDATE public.gang_layouts SET deleted_at=now() WHERE id=p_id AND user_id=auth.uid() AND deleted_at IS NULL;
  ELSIF p_action='restore' THEN UPDATE public.gang_layouts SET deleted_at=NULL WHERE id=p_id AND user_id=auth.uid() AND deleted_at>now()-interval '30 days';
  ELSE DELETE FROM public.gang_layouts WHERE user_id=auth.uid() AND deleted_at IS NOT NULL AND (p_action='empty' OR id=p_id); END IF;
 ELSE
  IF p_action='trash' THEN UPDATE public.magazine_plans SET deleted_at=now() WHERE id=p_id AND user_id=auth.uid() AND deleted_at IS NULL;
  ELSIF p_action='restore' THEN UPDATE public.magazine_plans SET deleted_at=NULL WHERE id=p_id AND user_id=auth.uid() AND deleted_at>now()-interval '30 days';
  ELSE DELETE FROM public.magazine_plans WHERE user_id=auth.uid() AND deleted_at IS NOT NULL AND (p_action='empty' OR id=p_id); END IF;
 END IF;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF p_action<>'empty' AND n=0 THEN RAISE EXCEPTION 'Quotation not available or permission denied'; END IF;
 RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.quotation_trash_action(text,text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.quotation_trash_action(text,text,uuid) TO authenticated;
CREATE FUNCTION public.list_quotation_trash() RETURNS TABLE(id uuid,kind text,title text,customer text,grand_total numeric,deleted_at timestamptz,server_now timestamptz) LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
 SELECT id,'job',job_name,customer,grand_total,deleted_at,now() FROM public.job_quotations WHERE user_id=auth.uid() AND deleted_at IS NOT NULL
 UNION ALL SELECT id,'custom',number,client_name,grand_total,deleted_at,now() FROM public.custom_quotations WHERE user_id=auth.uid() AND deleted_at IS NOT NULL
 UNION ALL SELECT id,'gang',name,customer,grand_total,deleted_at,now() FROM public.gang_layouts WHERE user_id=auth.uid() AND deleted_at IS NOT NULL
 UNION ALL SELECT id,'magazine',name,'',grand_total,deleted_at,now() FROM public.magazine_plans WHERE user_id=auth.uid() AND deleted_at IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.list_quotation_trash() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.list_quotation_trash() TO authenticated;
CREATE FUNCTION public.purge_expired_quotations() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 DELETE FROM public.job_quotations WHERE deleted_at <= now()-interval '30 days';
 DELETE FROM public.custom_quotations WHERE deleted_at <= now()-interval '30 days';
 DELETE FROM public.gang_layouts WHERE deleted_at <= now()-interval '30 days';
 DELETE FROM public.magazine_plans WHERE deleted_at <= now()-interval '30 days';
END $$;
REVOKE ALL ON FUNCTION public.purge_expired_quotations() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.purge_expired_quotations() TO service_role;
CREATE EXTENSION IF NOT EXISTS pg_cron;