-- product-source-files
CREATE POLICY "source_files_owner_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-source-files' AND owner_id::uuid = auth.uid());
CREATE POLICY "source_files_owner_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'product-source-files' AND owner_id::uuid = auth.uid())
  WITH CHECK (bucket_id = 'product-source-files' AND owner_id::uuid = auth.uid());
CREATE POLICY "source_files_owner_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'product-source-files' AND owner_id::uuid = auth.uid());

-- product-videos
CREATE POLICY "product_videos_owner_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-videos' AND owner_id::uuid = auth.uid());
CREATE POLICY "product_videos_owner_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'product-videos' AND owner_id::uuid = auth.uid())
  WITH CHECK (bucket_id = 'product-videos' AND owner_id::uuid = auth.uid());
CREATE POLICY "product_videos_owner_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'product-videos' AND owner_id::uuid = auth.uid());

-- product-voices
CREATE POLICY "product_voices_owner_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-voices' AND owner_id::uuid = auth.uid());
CREATE POLICY "product_voices_owner_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'product-voices' AND owner_id::uuid = auth.uid())
  WITH CHECK (bucket_id = 'product-voices' AND owner_id::uuid = auth.uid());
CREATE POLICY "product_voices_owner_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'product-voices' AND owner_id::uuid = auth.uid());

-- vendor-screenshots
CREATE POLICY "vendor_screenshots_owner_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'vendor-screenshots' AND owner_id::uuid = auth.uid());
CREATE POLICY "vendor_screenshots_owner_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'vendor-screenshots' AND owner_id::uuid = auth.uid())
  WITH CHECK (bucket_id = 'vendor-screenshots' AND owner_id::uuid = auth.uid());
CREATE POLICY "vendor_screenshots_owner_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'vendor-screenshots' AND owner_id::uuid = auth.uid());

-- vendor-voices
CREATE POLICY "vendor_voices_owner_select" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'vendor-voices' AND owner_id::uuid = auth.uid());
CREATE POLICY "vendor_voices_owner_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'vendor-voices' AND owner_id::uuid = auth.uid());
CREATE POLICY "vendor_voices_owner_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'vendor-voices' AND owner_id::uuid = auth.uid())
  WITH CHECK (bucket_id = 'vendor-voices' AND owner_id::uuid = auth.uid());
CREATE POLICY "vendor_voices_owner_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'vendor-voices' AND owner_id::uuid = auth.uid());