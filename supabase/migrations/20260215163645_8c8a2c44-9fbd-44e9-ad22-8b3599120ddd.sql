
ALTER TABLE public.products ADD COLUMN is_featured_slide boolean DEFAULT false;

-- Copy existing featured products to featured_slide so slider doesn't break
UPDATE public.products SET is_featured_slide = true WHERE is_featured = true;
