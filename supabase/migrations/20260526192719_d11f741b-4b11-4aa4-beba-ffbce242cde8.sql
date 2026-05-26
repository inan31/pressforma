
-- Add caption column to product_images
ALTER TABLE public.product_images ADD COLUMN IF NOT EXISTS caption text;

-- Create product_media_attachments table
CREATE TABLE public.product_media_attachments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  media_type text NOT NULL CHECK (media_type IN ('image', 'video')),
  media_id uuid NOT NULL,
  attachment_type text NOT NULL CHECK (attachment_type IN ('upload', 'drive', 'youtube')),
  url text NOT NULL,
  label text,
  file_size bigint,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX idx_pma_media ON public.product_media_attachments (media_type, media_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_media_attachments TO authenticated;
GRANT ALL ON public.product_media_attachments TO service_role;

ALTER TABLE public.product_media_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage product_media_attachments"
ON public.product_media_attachments
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authenticated read product_media_attachments"
ON public.product_media_attachments
FOR SELECT
TO authenticated
USING (true);
