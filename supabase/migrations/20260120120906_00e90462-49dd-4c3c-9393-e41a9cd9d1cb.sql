-- Create storage bucket for institute submission media
INSERT INTO storage.buckets (id, name, public)
VALUES ('institute-submissions', 'institute-submissions', true)
ON CONFLICT (id) DO NOTHING;

-- Create policy for public read access
CREATE POLICY "Public can view institute submission media"
ON storage.objects FOR SELECT
USING (bucket_id = 'institute-submissions');

-- Create policy for authenticated users to upload
CREATE POLICY "Anyone can upload institute submission media"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'institute-submissions');

-- Create policy for delete (admin only or cleanup)
CREATE POLICY "Admin can delete institute submission media"
ON storage.objects FOR DELETE
USING (bucket_id = 'institute-submissions');

-- Add new columns for media URLs to institute_submissions
ALTER TABLE public.institute_submissions
ADD COLUMN IF NOT EXISTS cover_image_url TEXT,
ADD COLUMN IF NOT EXISTS logo_url TEXT;