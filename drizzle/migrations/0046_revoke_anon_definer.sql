REVOKE EXECUTE ON FUNCTION public.admin_set_plan(uuid,boolean,boolean) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_set_plan_scope(uuid,text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.resolve_cancel_request(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.audit_cancel_request() FROM anon, public, authenticated;
REVOKE EXECUTE ON FUNCTION public.start_trial_on_confirm() FROM anon, public, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_plan(uuid,boolean,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_plan_scope(uuid,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_cancel_request(uuid) TO authenticated;