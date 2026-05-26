
-- Drop pricing extras
ALTER TABLE public.products
  DROP COLUMN IF EXISTS my_price_min,
  DROP COLUMN IF EXISTS my_price_max,
  DROP COLUMN IF EXISTS my_price_unit,
  DROP COLUMN IF EXISTS price_unit_text,
  DROP COLUMN IF EXISTS price_range_min,
  DROP COLUMN IF EXISTS price_range_max,
  DROP COLUMN IF EXISTS original_price_text,
  DROP COLUMN IF EXISTS discount_percentage;

-- Drop pricing slabs entirely
DROP TABLE IF EXISTS public.product_pricing_slabs;

-- Drop old vendor_quotes table
DROP TABLE IF EXISTS public.vendor_quotes;

-- New vendor_entries
CREATE TABLE public.vendor_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL,
  vendor_name text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vendor_entries TO authenticated;
GRANT ALL ON public.vendor_entries TO service_role;
ALTER TABLE public.vendor_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage vendor_entries" ON public.vendor_entries
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Authenticated read vendor_entries" ON public.vendor_entries
  FOR SELECT TO authenticated USING (true);

-- New vendor_quote_images
CREATE TABLE public.vendor_quote_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_entry_id uuid NOT NULL REFERENCES public.vendor_entries(id) ON DELETE CASCADE,
  screenshot_url text NOT NULL,
  sort_order integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vendor_quote_images TO authenticated;
GRANT ALL ON public.vendor_quote_images TO service_role;
ALTER TABLE public.vendor_quote_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage vendor_quote_images" ON public.vendor_quote_images
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Authenticated read vendor_quote_images" ON public.vendor_quote_images
  FOR SELECT TO authenticated USING (true);

-- Allow multiple notes per product
ALTER TABLE public.product_internal_notes
  DROP CONSTRAINT IF EXISTS product_internal_notes_product_id_key;
