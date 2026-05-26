
-- WIPE EXISTING DATA
TRUNCATE TABLE
  public.product_images,
  public.product_specifications,
  public.product_features,
  public.product_options,
  public.product_sections,
  public.products,
  public.product_categories
RESTART IDENTITY CASCADE;

-- DROP PUBLIC-FACING TABLES
DROP TABLE IF EXISTS public.blog_posts CASCADE;
DROP TABLE IF EXISTS public.hubs CASCADE;
DROP TABLE IF EXISTS public.customer_reviews CASCADE;
DROP TABLE IF EXISTS public.product_reviews CASCADE;
DROP TABLE IF EXISTS public.customer_showcases CASCADE;
DROP TABLE IF EXISTS public.client_logos CASCADE;
DROP TABLE IF EXISTS public.promo_banners CASCADE;
DROP TABLE IF EXISTS public.featured_slides CASCADE;
DROP TABLE IF EXISTS public.news_ticker CASCADE;
DROP TABLE IF EXISTS public.faqs CASCADE;
DROP TABLE IF EXISTS public.faq_videos CASCADE;
DROP TABLE IF EXISTS public.page_seo CASCADE;
DROP TABLE IF EXISTS public.quotation_requests CASCADE;

-- DROP ORPHAN TRIGGER FUNCTIONS
DROP FUNCTION IF EXISTS public.set_blog_post_sort_order() CASCADE;
DROP FUNCTION IF EXISTS public.set_customer_showcase_sort_order() CASCADE;
DROP FUNCTION IF EXISTS public.set_promo_banner_sort_order() CASCADE;
DROP FUNCTION IF EXISTS public.set_faq_sort_order() CASCADE;
DROP FUNCTION IF EXISTS public.set_faq_video_sort_order() CASCADE;
DROP FUNCTION IF EXISTS public.set_news_ticker_sort_order() CASCADE;
DROP FUNCTION IF EXISTS public.set_rpl_center_sort_order() CASCADE;
DROP FUNCTION IF EXISTS public.get_approved_reviews(uuid) CASCADE;

-- DROP UNUSED COLUMNS FROM products
ALTER TABLE public.products
  DROP COLUMN IF EXISTS whatsapp_message_template,
  DROP COLUMN IF EXISTS og_image,
  DROP COLUMN IF EXISTS meta_title,
  DROP COLUMN IF EXISTS meta_description,
  DROP COLUMN IF EXISTS meta_keywords,
  DROP COLUMN IF EXISTS is_featured_slide,
  DROP COLUMN IF EXISTS is_popular;

-- DROP UNUSED COLUMNS FROM product_categories
ALTER TABLE public.product_categories
  DROP COLUMN IF EXISTS meta_title,
  DROP COLUMN IF EXISTS meta_description,
  DROP COLUMN IF EXISTS meta_keywords,
  DROP COLUMN IF EXISTS og_image,
  DROP COLUMN IF EXISTS seo_content,
  DROP COLUMN IF EXISTS seo_content_bn;

-- CLEAN site_settings unused keys
DELETE FROM public.site_settings WHERE key LIKE 'seo_%' OR key LIKE 'og_%' OR key LIKE 'sitemap_%' OR key LIKE 'blog_%';
