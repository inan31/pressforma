-- Add bekarjobs_id column to free_courses table
ALTER TABLE public.free_courses 
ADD COLUMN bekarjobs_id TEXT UNIQUE;

-- Add bekarjobs_id column to rpl_centers table
ALTER TABLE public.rpl_centers 
ADD COLUMN bekarjobs_id TEXT UNIQUE;