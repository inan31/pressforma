-- Add BekarJobs ID column to institutes table
ALTER TABLE public.institutes 
ADD COLUMN bekarjobs_id TEXT UNIQUE;