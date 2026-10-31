REVOKE EXECUTE ON FUNCTION public.bin_cycle_start_for(uuid) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_activate_member(uuid, date, date, numeric, text, text) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_activate_member(uuid, date, date, numeric, text) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_activate_member(uuid, date, date, numeric, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_activate_member(uuid, date, date, numeric, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.bin_cycle_start_for(uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.trial_grace(uuid) FROM anon, authenticated, PUBLIC;