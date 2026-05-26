
-- ============================================
-- STEP A: Normalize existing sort_order data
-- ============================================

-- 1. Normalize product_categories: parent categories (parent_category_id IS NULL)
WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY sort_order, created_at) - 1 AS new_order
  FROM public.product_categories
  WHERE parent_category_id IS NULL
)
UPDATE public.product_categories SET sort_order = ranked.new_order
FROM ranked WHERE product_categories.id = ranked.id;

-- 2. Normalize product_categories: sub-categories per parent
WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY parent_category_id ORDER BY sort_order, created_at) - 1 AS new_order
  FROM public.product_categories
  WHERE parent_category_id IS NOT NULL
)
UPDATE public.product_categories SET sort_order = ranked.new_order
FROM ranked WHERE product_categories.id = ranked.id;

-- 3. Normalize products per category
WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY category_id ORDER BY sort_order, created_at) - 1 AS new_order
  FROM public.products
)
UPDATE public.products SET sort_order = ranked.new_order
FROM ranked WHERE products.id = ranked.id;

-- 4. Normalize faqs
WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY sort_order, created_at) - 1 AS new_order
  FROM public.faqs
)
UPDATE public.faqs SET sort_order = ranked.new_order
FROM ranked WHERE faqs.id = ranked.id;

-- 5. Normalize news_ticker
WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY sort_order, created_at) - 1 AS new_order
  FROM public.news_ticker
)
UPDATE public.news_ticker SET sort_order = ranked.new_order
FROM ranked WHERE news_ticker.id = ranked.id;

-- 6. Normalize promo_banners
WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY sort_order, created_at) - 1 AS new_order
  FROM public.promo_banners
)
UPDATE public.promo_banners SET sort_order = ranked.new_order
FROM ranked WHERE promo_banners.id = ranked.id;

-- ============================================
-- STEP B: Create auto sort_order triggers
-- ============================================

-- Trigger function for product_categories
CREATE OR REPLACE FUNCTION public.set_product_category_sort_order()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.sort_order IS NULL OR NEW.sort_order = 0 THEN
    IF NEW.parent_category_id IS NULL THEN
      SELECT COALESCE(MAX(sort_order), -1) + 1 INTO NEW.sort_order
      FROM public.product_categories WHERE parent_category_id IS NULL;
    ELSE
      SELECT COALESCE(MAX(sort_order), -1) + 1 INTO NEW.sort_order
      FROM public.product_categories WHERE parent_category_id = NEW.parent_category_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER trigger_set_product_category_sort_order
BEFORE INSERT ON public.product_categories
FOR EACH ROW
EXECUTE FUNCTION public.set_product_category_sort_order();

-- Trigger function for products
CREATE OR REPLACE FUNCTION public.set_product_sort_order()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.sort_order IS NULL OR NEW.sort_order = 0 THEN
    SELECT COALESCE(MAX(sort_order), -1) + 1 INTO NEW.sort_order
    FROM public.products WHERE category_id IS NOT DISTINCT FROM NEW.category_id;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER trigger_set_product_sort_order
BEFORE INSERT ON public.products
FOR EACH ROW
EXECUTE FUNCTION public.set_product_sort_order();

-- Trigger for faqs
CREATE OR REPLACE FUNCTION public.set_faq_sort_order()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.sort_order IS NULL OR NEW.sort_order = 0 THEN
    SELECT COALESCE(MAX(sort_order), -1) + 1 INTO NEW.sort_order FROM public.faqs;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER trigger_set_faq_sort_order
BEFORE INSERT ON public.faqs
FOR EACH ROW
EXECUTE FUNCTION public.set_faq_sort_order();

-- Trigger for news_ticker
CREATE OR REPLACE FUNCTION public.set_news_ticker_sort_order()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.sort_order IS NULL OR NEW.sort_order = 0 THEN
    SELECT COALESCE(MAX(sort_order), -1) + 1 INTO NEW.sort_order FROM public.news_ticker;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER trigger_set_news_ticker_sort_order
BEFORE INSERT ON public.news_ticker
FOR EACH ROW
EXECUTE FUNCTION public.set_news_ticker_sort_order();

-- Trigger for promo_banners
CREATE OR REPLACE FUNCTION public.set_promo_banner_sort_order()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.sort_order IS NULL OR NEW.sort_order = 0 THEN
    SELECT COALESCE(MAX(sort_order), -1) + 1 INTO NEW.sort_order FROM public.promo_banners;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER trigger_set_promo_banner_sort_order
BEFORE INSERT ON public.promo_banners
FOR EACH ROW
EXECUTE FUNCTION public.set_promo_banner_sort_order();
