DROP POLICY "Public can insert product_reviews" ON public.product_reviews;
CREATE POLICY "Public can insert product_reviews" 
  ON public.product_reviews FOR INSERT 
  TO public WITH CHECK (is_approved = false);