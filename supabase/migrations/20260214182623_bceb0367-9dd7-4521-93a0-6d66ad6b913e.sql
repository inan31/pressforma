
-- Add review_images column to product_reviews
ALTER TABLE public.product_reviews ADD COLUMN review_images text[] DEFAULT '{}';

-- Create review-images storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('review-images', 'review-images', true);

-- Allow anyone to upload to review-images bucket
CREATE POLICY "Anyone can upload review images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'review-images');

-- Allow public read access
CREATE POLICY "Review images are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'review-images');

-- Allow delete for authenticated admins
CREATE POLICY "Admins can delete review images"
ON storage.objects FOR DELETE
USING (bucket_id = 'review-images' AND auth.role() = 'authenticated');
