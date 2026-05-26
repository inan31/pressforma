-- Create storage bucket for SEO images
INSERT INTO storage.buckets (id, name, public)
VALUES ('seo-images', 'seo-images', true)
ON CONFLICT (id) DO NOTHING;

-- RLS Policy for public read
CREATE POLICY "Anyone can read seo-images" ON storage.objects
FOR SELECT USING (bucket_id = 'seo-images');

-- RLS Policy for admin upload
CREATE POLICY "Admins can upload seo-images" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'seo-images' AND public.has_role(auth.uid(), 'admin'::public.app_role));

-- RLS Policy for admin update
CREATE POLICY "Admins can update seo-images" ON storage.objects
FOR UPDATE USING (bucket_id = 'seo-images' AND public.has_role(auth.uid(), 'admin'::public.app_role));

-- RLS Policy for admin delete
CREATE POLICY "Admins can delete seo-images" ON storage.objects
FOR DELETE USING (bucket_id = 'seo-images' AND public.has_role(auth.uid(), 'admin'::public.app_role));