-- Create page_seo table for dynamic SEO configuration
CREATE TABLE public.page_seo (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_key TEXT UNIQUE NOT NULL,
  page_name TEXT NOT NULL,
  meta_title TEXT,
  meta_description TEXT,
  meta_keywords TEXT,
  og_title TEXT,
  og_description TEXT,
  og_image TEXT,
  og_image_alt TEXT,
  canonical_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Insert default rows for each page
INSERT INTO public.page_seo (page_key, page_name, meta_title, meta_description) VALUES
  ('job-categories', 'Job Categories Page', 'পেশার তালিকা | BekarJobs', 'বাংলাদেশে বিভিন্ন পেশার ক্যাটাগরি দেখুন এবং আপনার ক্যারিয়ার গাইডলাইন খুঁজুন।'),
  ('institutes', 'Search Institutes Page', 'প্রশিক্ষণ প্রতিষ্ঠান খুঁজুন | BekarJobs', 'বাংলাদেশের BTEB অনুমোদিত ও NSDA স্বীকৃত প্রশিক্ষণ প্রতিষ্ঠান খুঁজুন।'),
  ('free-courses', 'Free Courses Page', 'ফ্রি প্রশিক্ষণ কোর্স | BekarJobs', 'সরকারি ও বেসরকারি ফ্রি প্রশিক্ষণ কোর্সের তালিকা দেখুন।'),
  ('rpl-centers', 'RPL Centers Page', 'RPL সেন্টার খুঁজুন | BekarJobs', 'RPL ও অ্যাসেসমেন্ট সেন্টারের তালিকা দেখুন।');

-- Enable RLS
ALTER TABLE public.page_seo ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Anyone can read page_seo" ON public.page_seo FOR SELECT USING (true);
CREATE POLICY "Admins can update page_seo" ON public.page_seo FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Add trigger for updated_at
CREATE TRIGGER update_page_seo_updated_at
  BEFORE UPDATE ON public.page_seo
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Rollback: Drop SEO columns from institutes table
ALTER TABLE public.institutes DROP COLUMN IF EXISTS meta_title;
ALTER TABLE public.institutes DROP COLUMN IF EXISTS meta_description;
ALTER TABLE public.institutes DROP COLUMN IF EXISTS meta_keywords;
ALTER TABLE public.institutes DROP COLUMN IF EXISTS og_image;
ALTER TABLE public.institutes DROP COLUMN IF EXISTS og_image_alt;
ALTER TABLE public.institutes DROP COLUMN IF EXISTS slug;
DROP INDEX IF EXISTS institutes_slug_key;

-- Rollback: Drop SEO columns from free_courses table
ALTER TABLE public.free_courses DROP COLUMN IF EXISTS meta_title;
ALTER TABLE public.free_courses DROP COLUMN IF EXISTS meta_description;
ALTER TABLE public.free_courses DROP COLUMN IF EXISTS meta_keywords;
ALTER TABLE public.free_courses DROP COLUMN IF EXISTS og_image;
ALTER TABLE public.free_courses DROP COLUMN IF EXISTS og_image_alt;
ALTER TABLE public.free_courses DROP COLUMN IF EXISTS slug;
DROP INDEX IF EXISTS free_courses_slug_key;

-- Rollback: Drop SEO columns from rpl_centers table
ALTER TABLE public.rpl_centers DROP COLUMN IF EXISTS meta_title;
ALTER TABLE public.rpl_centers DROP COLUMN IF EXISTS meta_description;
ALTER TABLE public.rpl_centers DROP COLUMN IF EXISTS meta_keywords;
ALTER TABLE public.rpl_centers DROP COLUMN IF EXISTS og_image;
ALTER TABLE public.rpl_centers DROP COLUMN IF EXISTS og_image_alt;
ALTER TABLE public.rpl_centers DROP COLUMN IF EXISTS slug;
DROP INDEX IF EXISTS rpl_centers_slug_key;