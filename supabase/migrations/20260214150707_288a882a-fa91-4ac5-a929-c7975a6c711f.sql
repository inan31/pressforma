
-- Create hubs table for blog hub management
CREATE TABLE IF NOT EXISTS public.hubs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  title_bn TEXT NOT NULL,
  slug TEXT UNIQUE,
  description TEXT,
  icon TEXT,
  color TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.hubs ENABLE ROW LEVEL SECURITY;

-- Public read access for hubs
CREATE POLICY "Hubs are publicly readable" ON public.hubs FOR SELECT USING (true);

-- Admin write access for hubs
CREATE POLICY "Admins can manage hubs" ON public.hubs FOR ALL USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
);

-- Add hub columns to blog_posts
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS hub_id TEXT;
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS hub_ids TEXT[];

-- Seed some default hubs
INSERT INTO public.hubs (title, title_bn, slug, sort_order) VALUES
  ('Basic Learning', 'বেসিক শিখুন', 'basic-learning', 1),
  ('Skill System & RPL', 'স্কিল সিস্টেম ও RPL-সার্টিফিকেট সিস্টেম', 'skill-system-rpl', 2),
  ('Free Training & Course', 'ফ্রি ট্রেনিং ও কোর্স', 'free-training-course', 3),
  ('Trade Door Practice', 'ট্রেড ডোর প্র্যাকটিস', 'trade-door-practice', 4),
  ('Foreign Work: Skill & Preparation', 'বিদেশে কাজ: স্কিল ও প্রস্তুতি', 'foreign-work-skill', 5),
  ('News & Notice', 'নিউজ ও নোটিশ', 'news-notice', 6)
ON CONFLICT (slug) DO NOTHING;
