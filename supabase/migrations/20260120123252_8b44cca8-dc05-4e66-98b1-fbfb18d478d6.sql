-- Add columns for multiple cover images and approval documents
ALTER TABLE public.institute_submissions 
ADD COLUMN IF NOT EXISTS cover_image_urls TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS approval_document_urls TEXT[] DEFAULT '{}';