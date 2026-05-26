
-- Create quotation_requests table
CREATE TABLE public.quotation_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES public.products(id),
  product_name TEXT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  quantity TEXT,
  description TEXT,
  file_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.quotation_requests ENABLE ROW LEVEL SECURITY;

-- Public can insert quotation requests
CREATE POLICY "Public can insert quotation_requests"
ON public.quotation_requests
FOR INSERT
WITH CHECK (true);

-- Admins can read all
CREATE POLICY "Admins can read quotation_requests"
ON public.quotation_requests
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Admins can update
CREATE POLICY "Admins can update quotation_requests"
ON public.quotation_requests
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Admins can delete
CREATE POLICY "Admins can delete quotation_requests"
ON public.quotation_requests
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));
