
-- Create product_voices table
CREATE TABLE public.product_voices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL,
  url TEXT NOT NULL,
  caption TEXT,
  mime_type TEXT,
  file_size BIGINT,
  duration_seconds INTEGER,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_voices TO authenticated;
GRANT ALL ON public.product_voices TO service_role;

ALTER TABLE public.product_voices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated read product_voices"
  ON public.product_voices FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "Admins manage product_voices"
  ON public.product_voices FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Create private storage bucket for product voice files
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-voices', 'product-voices', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies (authenticated read; admin write)
CREATE POLICY "Authenticated read product-voices"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'product-voices');

CREATE POLICY "Admins upload product-voices"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'product-voices' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins update product-voices"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'product-voices' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins delete product-voices"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'product-voices' AND has_role(auth.uid(), 'admin'::app_role));
