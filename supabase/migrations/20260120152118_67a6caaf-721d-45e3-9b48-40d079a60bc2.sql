-- Add project_program column to free_course_submissions table
ALTER TABLE public.free_course_submissions 
ADD COLUMN IF NOT EXISTS project_program TEXT;