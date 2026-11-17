CREATE TABLE public.book_edits (
  user_id uuid PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.book_edits TO authenticated;
GRANT ALL ON public.book_edits TO service_role;
ALTER TABLE public.book_edits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own book edits" ON public.book_edits FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "own book images read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'book-images' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "own book images insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'book-images' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "own book images delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'book-images' AND (storage.foldername(name))[1] = auth.uid()::text);