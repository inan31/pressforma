
-- Product Options table (Size, Paper, Color, Delivery options like Canvas site)
CREATE TABLE public.product_options (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  option_group TEXT NOT NULL,
  option_group_en TEXT,
  option_value TEXT NOT NULL,
  option_value_bn TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Product Features table (bullet point features like Diamu/Diadye)
CREATE TABLE public.product_features (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  feature_text TEXT NOT NULL,
  feature_text_bn TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.product_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_features ENABLE ROW LEVEL SECURITY;

-- Public read policies
CREATE POLICY "Public read product_options" ON public.product_options FOR SELECT USING (true);
CREATE POLICY "Public read product_features" ON public.product_features FOR SELECT USING (true);

-- Admin write policies for product_options
CREATE POLICY "Admins can insert product_options" ON public.product_options FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update product_options" ON public.product_options FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete product_options" ON public.product_options FOR DELETE USING (has_role(auth.uid(), 'admin'::app_role));

-- Admin write policies for product_features
CREATE POLICY "Admins can insert product_features" ON public.product_features FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update product_features" ON public.product_features FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete product_features" ON public.product_features FOR DELETE USING (has_role(auth.uid(), 'admin'::app_role));
