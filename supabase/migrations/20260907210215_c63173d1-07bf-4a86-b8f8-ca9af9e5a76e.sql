ALTER TABLE public.job_quotations ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'draft';
ALTER TABLE public.job_quotations DROP CONSTRAINT IF EXISTS job_quotations_status_chk;
ALTER TABLE public.job_quotations ADD CONSTRAINT job_quotations_status_chk CHECK (status IN ('draft','final'));