
-- quick_media_groups
CREATE TABLE public.quick_media_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quick_media_groups TO authenticated;
GRANT ALL ON public.quick_media_groups TO service_role;
ALTER TABLE public.quick_media_groups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated read quick_media_groups" ON public.quick_media_groups
  FOR SELECT TO authenticated USING (is_active = true);
CREATE POLICY "Admins manage quick_media_groups" ON public.quick_media_groups
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- quick_media_items
CREATE TABLE public.quick_media_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.quick_media_groups(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'image', -- image | video | voice | file
  url text NOT NULL,
  storage_path text,
  caption text,
  mime_type text,
  file_size bigint,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quick_media_items TO authenticated;
GRANT ALL ON public.quick_media_items TO service_role;
ALTER TABLE public.quick_media_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated read quick_media_items" ON public.quick_media_items
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage quick_media_items" ON public.quick_media_items
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX idx_quick_media_items_group ON public.quick_media_items(group_id, sort_order);

CREATE TRIGGER update_quick_media_groups_updated_at
  BEFORE UPDATE ON public.quick_media_groups
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('quick-media', 'quick-media', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read quick-media" ON storage.objects
  FOR SELECT USING (bucket_id = 'quick-media');
CREATE POLICY "Admins upload quick-media" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'quick-media' AND has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins update quick-media" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'quick-media' AND has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins delete quick-media" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'quick-media' AND has_role(auth.uid(), 'admin'::app_role));
