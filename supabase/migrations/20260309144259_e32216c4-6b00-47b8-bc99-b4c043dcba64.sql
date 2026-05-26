-- Create customer_showcases table
CREATE TABLE public.customer_showcases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name text NOT NULL,
  image_url text NOT NULL,
  caption text,
  category text DEFAULT 'general',
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.customer_showcases ENABLE ROW LEVEL SECURITY;

-- Public read active
CREATE POLICY "Public read active customer_showcases" ON public.customer_showcases
  FOR SELECT TO public USING (is_active = true);

-- Admin CRUD
CREATE POLICY "Admins can insert customer_showcases" ON public.customer_showcases
  FOR INSERT TO public WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update customer_showcases" ON public.customer_showcases
  FOR UPDATE TO public USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete customer_showcases" ON public.customer_showcases
  FOR DELETE TO public USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can read all customer_showcases" ON public.customer_showcases
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

-- Auto sort order trigger
CREATE OR REPLACE FUNCTION public.set_customer_showcase_sort_order()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NEW.sort_order IS NULL OR NEW.sort_order = 0 THEN
    SELECT COALESCE(MAX(sort_order), -1) + 1 INTO NEW.sort_order FROM public.customer_showcases;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_customer_showcase_sort_order_trigger
  BEFORE INSERT ON public.customer_showcases
  FOR EACH ROW EXECUTE FUNCTION public.set_customer_showcase_sort_order();

-- Storage bucket for showcase images
INSERT INTO storage.buckets (id, name, public) VALUES ('customer-showcases', 'customer-showcases', true);

-- Storage RLS
CREATE POLICY "Public read customer-showcases" ON storage.objects
  FOR SELECT TO public USING (bucket_id = 'customer-showcases');

CREATE POLICY "Admins upload customer-showcases" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'customer-showcases' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins update customer-showcases" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'customer-showcases' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins delete customer-showcases" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'customer-showcases' AND has_role(auth.uid(), 'admin'::app_role));