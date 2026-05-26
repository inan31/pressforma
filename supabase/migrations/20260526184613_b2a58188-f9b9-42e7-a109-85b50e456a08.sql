
-- Drop unused product description columns (notes cover this now)
ALTER TABLE public.products
  DROP COLUMN IF EXISTS description_bn,
  DROP COLUMN IF EXISTS description,
  DROP COLUMN IF EXISTS short_description,
  DROP COLUMN IF EXISTS short_description_bn;

-- Drop single-note column on vendor_entries (replaced by vendor_notes table)
ALTER TABLE public.vendor_entries DROP COLUMN IF EXISTS notes;

-- Multi-note table for vendors
CREATE TABLE IF NOT EXISTS public.vendor_notes (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  vendor_entry_id uuid NOT NULL,
  content text DEFAULT ''::text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vendor_notes TO authenticated;
GRANT ALL ON public.vendor_notes TO service_role;

ALTER TABLE public.vendor_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage vendor_notes" ON public.vendor_notes
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authenticated read vendor_notes" ON public.vendor_notes
  FOR SELECT TO authenticated USING (true);

-- Videos per vendor
CREATE TABLE IF NOT EXISTS public.vendor_quote_videos (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  vendor_entry_id uuid NOT NULL,
  video_type text NOT NULL DEFAULT 'mp4'::text,
  url text NOT NULL,
  caption text,
  sort_order integer DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vendor_quote_videos TO authenticated;
GRANT ALL ON public.vendor_quote_videos TO service_role;

ALTER TABLE public.vendor_quote_videos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage vendor_quote_videos" ON public.vendor_quote_videos
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authenticated read vendor_quote_videos" ON public.vendor_quote_videos
  FOR SELECT TO authenticated USING (true);
