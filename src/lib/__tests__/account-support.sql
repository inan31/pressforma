-- Transaction rolls back test requests; no user data is changed.
BEGIN;
DO $$
DECLARE owner_id uuid; other_id uuid; admin_id uuid; request_id uuid; count_rows int;
BEGIN
 SELECT user_id INTO admin_id FROM public.user_roles WHERE role='admin' LIMIT 1;
 SELECT id INTO owner_id FROM public.profiles WHERE id<>admin_id ORDER BY created_at LIMIT 1;
 SELECT id INTO other_id FROM public.profiles WHERE id<>admin_id AND id<>owner_id ORDER BY created_at LIMIT 1;
 IF owner_id IS NULL OR other_id IS NULL OR admin_id IS NULL THEN RAISE EXCEPTION 'Three test identities required'; END IF;
 PERFORM set_config('request.jwt.claim.sub',owner_id::text,true);
 SET LOCAL ROLE authenticated;
 INSERT INTO public.account_support_requests(user_id) VALUES(owner_id) RETURNING id INTO request_id;
 BEGIN
  INSERT INTO public.account_support_requests(user_id) VALUES(owner_id);
  RAISE EXCEPTION 'Duplicate pending request allowed';
 EXCEPTION WHEN unique_violation THEN NULL; END;
 PERFORM set_config('request.jwt.claim.sub',other_id::text,true);
 SELECT count(*) INTO count_rows FROM public.account_support_requests WHERE id=request_id;
 IF count_rows<>0 THEN RAISE EXCEPTION 'Other user can read request'; END IF;
 BEGIN
  PERFORM public.resolve_account_support(request_id);
  RAISE EXCEPTION 'Non-admin resolved request';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claim.sub',admin_id::text,true);
 PERFORM public.resolve_account_support(request_id);
 SELECT count(*) INTO count_rows FROM public.account_support_requests WHERE id=request_id AND status='resolved' AND resolved_by=admin_id AND resolved_at IS NOT NULL;
 IF count_rows<>1 THEN RAISE EXCEPTION 'Admin resolution failed'; END IF;
 RESET ROLE;
 SELECT count(*) INTO count_rows FROM public.admin_audit WHERE action='support-resolve' AND details->>'request_id'=request_id::text AND actor_id=admin_id;
 IF count_rows<>1 THEN RAISE EXCEPTION 'Audit missing'; END IF;
END $$;
ROLLBACK;