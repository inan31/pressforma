CREATE TABLE public.book_edits_en (
  user_id uuid PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.book_edits_en TO authenticated;
GRANT ALL ON public.book_edits_en TO service_role;
ALTER TABLE public.book_edits_en ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own english book edits" ON public.book_edits_en FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);