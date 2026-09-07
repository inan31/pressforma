DROP POLICY IF EXISTS "Admin can delete institute submission media" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can upload institute submission media" ON storage.objects;
DROP POLICY IF EXISTS "Public can view institute submission media" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view job media" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload job media" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update job media" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete job media" ON storage.objects;

DROP POLICY IF EXISTS "Authenticated users can upload article-images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update article-images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete article-images" ON storage.objects;
CREATE POLICY "Admins can upload article-images" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'article-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update article-images" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'article-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete article-images" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'article-images' AND public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete product images" ON storage.objects;
CREATE POLICY "Admins can upload product images" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update product images" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'product-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete product images" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'product-images' AND public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Anyone can upload review images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete review images" ON storage.objects;
CREATE POLICY "Authenticated can upload review images" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'review-images' AND owner_id = auth.uid()::text);
CREATE POLICY "Admins can delete review images" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'review-images' AND public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Anyone can upload quotation files" ON storage.objects;
DROP POLICY IF EXISTS "Public read quotation files" ON storage.objects;
CREATE POLICY "Authenticated can upload quotation files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'quotation-files' AND owner_id = auth.uid()::text);
CREATE POLICY "Owners and admins read quotation files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'quotation-files' AND (owner_id = auth.uid()::text OR public.has_role(auth.uid(), 'admin')));
CREATE POLICY "Owners and admins delete quotation files" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'quotation-files' AND (owner_id = auth.uid()::text OR public.has_role(auth.uid(), 'admin')));

REVOKE ALL ON FUNCTION public.handle_new_user() FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM anon;