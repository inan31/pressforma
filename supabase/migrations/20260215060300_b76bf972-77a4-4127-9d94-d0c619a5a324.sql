
-- Create storage bucket for quotation file uploads
INSERT INTO storage.buckets (id, name, public) VALUES ('quotation-files', 'quotation-files', true)
ON CONFLICT (id) DO NOTHING;

-- Allow anyone to upload to quotation-files bucket
CREATE POLICY "Anyone can upload quotation files"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'quotation-files');

-- Allow public read access
CREATE POLICY "Public read quotation files"
ON storage.objects FOR SELECT
USING (bucket_id = 'quotation-files');
