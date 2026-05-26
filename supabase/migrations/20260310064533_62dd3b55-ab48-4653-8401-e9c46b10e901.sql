
CREATE OR REPLACE FUNCTION public.get_approved_reviews(p_product_id uuid)
RETURNS TABLE(
  id uuid, product_id uuid, reviewer_name text, 
  rating integer, review_text text, review_images text[], 
  created_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT id, product_id, reviewer_name, rating, review_text, review_images, created_at
  FROM public.product_reviews
  WHERE product_id = p_product_id AND is_approved = true
  ORDER BY created_at DESC;
$$;

DROP POLICY "Public read approved product_reviews" ON public.product_reviews;
