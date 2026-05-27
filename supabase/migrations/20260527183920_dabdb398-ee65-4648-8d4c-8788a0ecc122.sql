
CREATE TABLE public.vendor_voices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_entry_id uuid NOT NULL,
  url text NOT NULL,
  caption text,
  mime_type text,
  file_size bigint,
  duration_seconds int,
  sort_order int DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vendor_voices TO authenticated;
GRANT ALL ON public.vendor_voices TO service_role;
ALTER TABLE public.vendor_voices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage vendor_voices" ON public.vendor_voices
  FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE POLICY "Authenticated read vendor_voices" ON public.vendor_voices
  FOR SELECT TO authenticated USING (true);

INSERT INTO storage.buckets (id, name, public) VALUES ('vendor-voices','vendor-voices', false)
  ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Admins read vendor-voices" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id='vendor-voices' AND has_role(auth.uid(),'admin'));
CREATE POLICY "Admins insert vendor-voices" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id='vendor-voices' AND has_role(auth.uid(),'admin'));
CREATE POLICY "Admins update vendor-voices" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id='vendor-voices' AND has_role(auth.uid(),'admin'));
CREATE POLICY "Admins delete vendor-voices" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id='vendor-voices' AND has_role(auth.uid(),'admin'));
