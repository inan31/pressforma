
-- ============ ADD 'staff' to app_role enum ============
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'staff';

-- ============ ADD PRICING COLUMNS TO products ============
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS my_price_min numeric,
  ADD COLUMN IF NOT EXISTS my_price_max numeric,
  ADD COLUMN IF NOT EXISTS my_price_unit text;

-- ============ NEW TABLE: product_videos ============
CREATE TABLE public.product_videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  url text NOT NULL,
  video_type text NOT NULL DEFAULT 'youtube',
  caption text,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.product_videos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated read product_videos" ON public.product_videos
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage product_videos" ON public.product_videos
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- ============ NEW TABLE: product_source_files ============
CREATE TABLE public.product_source_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  file_type text NOT NULL DEFAULT 'OTHER',
  storage_type text NOT NULL DEFAULT 'upload',
  url text NOT NULL,
  label text,
  file_size bigint,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.product_source_files ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated read product_source_files" ON public.product_source_files
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage product_source_files" ON public.product_source_files
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- ============ NEW TABLE: vendor_quotes ============
CREATE TABLE public.vendor_quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  screenshot_url text NOT NULL,
  caption text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.vendor_quotes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated read vendor_quotes" ON public.vendor_quotes
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage vendor_quotes" ON public.vendor_quotes
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- ============ NEW TABLE: product_pricing_slabs ============
CREATE TABLE public.product_pricing_slabs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  min_qty integer NOT NULL,
  max_qty integer,
  price numeric NOT NULL,
  unit text,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.product_pricing_slabs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated read pricing_slabs" ON public.product_pricing_slabs
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage pricing_slabs" ON public.product_pricing_slabs
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- ============ NEW TABLE: product_internal_notes ============
CREATE TABLE public.product_internal_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL UNIQUE REFERENCES public.products(id) ON DELETE CASCADE,
  content text DEFAULT '',
  updated_by uuid,
  updated_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.product_internal_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated read internal_notes" ON public.product_internal_notes
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage internal_notes" ON public.product_internal_notes
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- ============ LOCK DOWN EXISTING TABLES (authenticated-only) ============
-- products
DROP POLICY IF EXISTS "Public read products" ON public.products;
CREATE POLICY "Authenticated read products" ON public.products
  FOR SELECT TO authenticated USING (is_active = true);

-- product_categories
DROP POLICY IF EXISTS "Public read product_categories" ON public.product_categories;
CREATE POLICY "Authenticated read product_categories" ON public.product_categories
  FOR SELECT TO authenticated USING (is_active = true);

-- product_images
DROP POLICY IF EXISTS "Public read product_images" ON public.product_images;
CREATE POLICY "Authenticated read product_images" ON public.product_images
  FOR SELECT TO authenticated USING (true);

-- product_specifications
DROP POLICY IF EXISTS "Public read product_specifications" ON public.product_specifications;
CREATE POLICY "Authenticated read product_specifications" ON public.product_specifications
  FOR SELECT TO authenticated USING (true);

-- product_features
DROP POLICY IF EXISTS "Public read product_features" ON public.product_features;
CREATE POLICY "Authenticated read product_features" ON public.product_features
  FOR SELECT TO authenticated USING (true);

-- product_options
DROP POLICY IF EXISTS "Public read product_options" ON public.product_options;
CREATE POLICY "Authenticated read product_options" ON public.product_options
  FOR SELECT TO authenticated USING (true);

-- product_sections
DROP POLICY IF EXISTS "Public read product_sections" ON public.product_sections;
CREATE POLICY "Authenticated read product_sections" ON public.product_sections
  FOR SELECT TO authenticated USING (true);

-- site_settings
DROP POLICY IF EXISTS "Public read site_settings" ON public.site_settings;
CREATE POLICY "Authenticated read site_settings" ON public.site_settings
  FOR SELECT TO authenticated USING (true);

-- ============ PRIVATE STORAGE BUCKETS ============
INSERT INTO storage.buckets (id, name, public) VALUES
  ('product-source-files', 'product-source-files', false),
  ('vendor-screenshots', 'vendor-screenshots', false),
  ('product-videos', 'product-videos', false)
ON CONFLICT (id) DO NOTHING;

-- Authenticated read; admin manage
CREATE POLICY "Auth read product-source-files" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'product-source-files');
CREATE POLICY "Admin write product-source-files" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-source-files' AND public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admin update product-source-files" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'product-source-files' AND public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admin delete product-source-files" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'product-source-files' AND public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Auth read vendor-screenshots" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'vendor-screenshots');
CREATE POLICY "Admin write vendor-screenshots" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'vendor-screenshots' AND public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admin update vendor-screenshots" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'vendor-screenshots' AND public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admin delete vendor-screenshots" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'vendor-screenshots' AND public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Auth read product-videos" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'product-videos');
CREATE POLICY "Admin write product-videos" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-videos' AND public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admin update product-videos" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'product-videos' AND public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admin delete product-videos" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'product-videos' AND public.has_role(auth.uid(), 'admin'::app_role));
