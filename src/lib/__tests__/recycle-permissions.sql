-- Transactional integration test: only synthetic records, rolled back.
BEGIN;
INSERT INTO public.job_quotations(id,user_id,job_name) VALUES
 ('b070a8c7-9e40-4487-a660-4dcfe6310601','b070a8c7-9e40-4487-a660-4dcfe6310602','Trash permission test'),
 ('b070a8c7-9e40-4487-a660-4dcfe6310603','b070a8c7-9e40-4487-a660-4dcfe6310604','Other owner test');
SELECT set_config('request.jwt.claims','{"sub":"b070a8c7-9e40-4487-a660-4dcfe6310602","role":"authenticated"}',true);
SET LOCAL ROLE authenticated;
DO $$
DECLARE blocked boolean := false; n integer;
BEGIN
 BEGIN
  PERFORM public.quotation_trash_action('job','trash','b070a8c7-9e40-4487-a660-4dcfe6310603');
 EXCEPTION WHEN OTHERS THEN blocked := true;
 END;
 IF NOT blocked THEN RAISE EXCEPTION 'Other owner trash was allowed'; END IF;
 PERFORM public.quotation_trash_action('job','trash','b070a8c7-9e40-4487-a660-4dcfe6310601');
 SELECT count(*) INTO n FROM public.list_quotation_trash();
 IF n <> 1 THEN RAISE EXCEPTION 'Own trash list mismatch'; END IF;
 PERFORM public.quotation_trash_action('job','restore','b070a8c7-9e40-4487-a660-4dcfe6310601');
 IF NOT EXISTS(SELECT 1 FROM public.job_quotations WHERE id='b070a8c7-9e40-4487-a660-4dcfe6310601' AND deleted_at IS NULL) THEN RAISE EXCEPTION 'Restore failed'; END IF;
 PERFORM public.quotation_trash_action('job','trash','b070a8c7-9e40-4487-a660-4dcfe6310601');
 n := public.quotation_trash_action('job','empty');
 IF n <> 1 THEN RAISE EXCEPTION 'Empty count mismatch'; END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.job_quotations WHERE id='b070a8c7-9e40-4487-a660-4dcfe6310603' AND deleted_at IS NULL) THEN RAISE EXCEPTION 'Other owner record changed'; END IF;
END $$;
ROLLBACK;