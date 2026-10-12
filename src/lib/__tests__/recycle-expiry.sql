BEGIN;
-- Seed an aged synthetic row while bypassing insert timestamp normalization.
SET LOCAL session_replication_role = replica;
INSERT INTO public.job_quotations(id,user_id,job_name,deleted_at) VALUES
 ('b070a8c7-9e40-4487-a660-4dcfe6310611','b070a8c7-9e40-4487-a660-4dcfe6310612','Expiry test',now()-interval '30 days');
SET LOCAL session_replication_role = origin;
SELECT set_config('request.jwt.claims','{"sub":"b070a8c7-9e40-4487-a660-4dcfe6310612","role":"authenticated"}',true);
SET LOCAL ROLE authenticated;
DO $$ DECLARE blocked boolean := false; BEGIN
 BEGIN PERFORM public.quotation_trash_action('job','restore','b070a8c7-9e40-4487-a660-4dcfe6310611'); EXCEPTION WHEN OTHERS THEN blocked := true; END;
 IF NOT blocked THEN RAISE EXCEPTION 'Expired restore was allowed'; END IF;
END $$;
RESET ROLE;
SELECT public.purge_expired_quotations();
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.job_quotations WHERE id='b070a8c7-9e40-4487-a660-4dcfe6310611') THEN RAISE EXCEPTION 'Expired row was not purged'; END IF;
END $$;
ROLLBACK;