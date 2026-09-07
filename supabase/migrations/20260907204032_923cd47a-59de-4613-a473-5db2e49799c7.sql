-- 1. Remove all storage policies that depend on the broken has_role() helper
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT policyname FROM pg_policies
    WHERE schemaname='storage' AND tablename='objects'
      AND (coalesce(qual,'') || coalesce(with_check,'')) ILIKE '%has_role%'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', r.policyname);
  END LOOP;
END $$;

-- 2. Quotation files: owner-only access
DROP POLICY IF EXISTS "Owners read quotation files" ON storage.objects;
CREATE POLICY "Owners read quotation files"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'quotation-files' AND owner_id = (auth.uid())::text);

DROP POLICY IF EXISTS "Owners delete quotation files" ON storage.objects;
CREATE POLICY "Owners delete quotation files"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'quotation-files' AND owner_id = (auth.uid())::text);

-- 3. Private buckets: replace broad authenticated reads with owner-scoped reads
DROP POLICY IF EXISTS "Auth read product-source-files" ON storage.objects;
DROP POLICY IF EXISTS "Auth read vendor-screenshots" ON storage.objects;
DROP POLICY IF EXISTS "Auth read product-videos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated read product-voices" ON storage.objects;

CREATE POLICY "Owners read product-source-files"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'product-source-files' AND owner_id = (auth.uid())::text);

CREATE POLICY "Owners read vendor-screenshots"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'vendor-screenshots' AND owner_id = (auth.uid())::text);

CREATE POLICY "Owners read product-videos"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'product-videos' AND owner_id = (auth.uid())::text);

CREATE POLICY "Owners read product-voices"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'product-voices' AND owner_id = (auth.uid())::text);

-- 4. Review images: ownership-scoped upload / update / delete
DROP POLICY IF EXISTS "Authenticated can upload review images" ON storage.objects;
CREATE POLICY "Owners upload review images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'review-images'
  AND owner_id = (auth.uid())::text
  AND (storage.foldername(name))[1] = (auth.uid())::text
);

DROP POLICY IF EXISTS "Owners update review images" ON storage.objects;
CREATE POLICY "Owners update review images"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'review-images' AND owner_id = (auth.uid())::text)
WITH CHECK (bucket_id = 'review-images' AND owner_id = (auth.uid())::text);

DROP POLICY IF EXISTS "Owners delete review images" ON storage.objects;
CREATE POLICY "Owners delete review images"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'review-images' AND owner_id = (auth.uid())::text);

-- 5. Stop signed-in users from executing the SECURITY DEFINER helper
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC;