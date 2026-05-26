-- Fix: Restrict public read to active products only
DROP POLICY IF EXISTS "Public read products" ON products;
CREATE POLICY "Public read products" ON products FOR SELECT TO public USING (is_active = true);

-- Fix: Restrict public read to active categories only
DROP POLICY IF EXISTS "Public read product_categories" ON product_categories;
CREATE POLICY "Public read product_categories" ON product_categories FOR SELECT TO public USING (is_active = true);

-- Fix: Restrict public read to active customer reviews only
DROP POLICY IF EXISTS "Public read customer_reviews" ON customer_reviews;
CREATE POLICY "Public read customer_reviews" ON customer_reviews FOR SELECT TO public USING (is_active = true);