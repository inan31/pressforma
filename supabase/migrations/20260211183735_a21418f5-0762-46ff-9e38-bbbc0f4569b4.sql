
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS moq text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS moq_bn text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS tags text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS tags_bn text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS delivery_info text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS delivery_info_bn text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS sku text;
