
-- Add new columns to blog_posts
ALTER TABLE public.blog_posts 
ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS show_in_recent boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS is_popular boolean DEFAULT false;

-- Create article-images storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('article-images', 'article-images', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for article-images
CREATE POLICY "Public read article-images"
ON storage.objects FOR SELECT
USING (bucket_id = 'article-images');

CREATE POLICY "Authenticated users can upload article-images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'article-images');

CREATE POLICY "Authenticated users can update article-images"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'article-images');

CREATE POLICY "Authenticated users can delete article-images"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'article-images');
