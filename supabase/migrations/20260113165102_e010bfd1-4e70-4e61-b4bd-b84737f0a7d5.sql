-- Create static_routes table for database-driven sitemap generation
CREATE TABLE public.static_routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  path TEXT UNIQUE NOT NULL,
  page_name TEXT NOT NULL,
  page_seo_key TEXT,
  priority NUMERIC(2,1) DEFAULT 0.5,
  changefreq TEXT DEFAULT 'weekly',
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Insert default static routes (home page stays hardcoded in edge function)
INSERT INTO public.static_routes (path, page_name, page_seo_key, priority, changefreq, sort_order) VALUES
  ('/training-institutes-bd', 'Search Institutes', 'institutes', 0.9, 'daily', 1),
  ('/free-training-courses-bd', 'Free Courses', 'free-courses', 0.9, 'daily', 2),
  ('/rpl-assessment-centers-bd', 'RPL Centers', 'rpl-centers', 0.9, 'daily', 3),
  ('/job-categories', 'Job Categories', 'job-categories', 0.8, 'weekly', 4),
  ('/skill-centre', 'Skill Centre', NULL, 0.7, 'weekly', 5),
  ('/about', 'About Us', NULL, 0.5, 'monthly', 6),
  ('/contact', 'Contact', NULL, 0.5, 'monthly', 7),
  ('/terms-privacy', 'Terms and Privacy', NULL, 0.3, 'monthly', 8);

-- Enable RLS
ALTER TABLE public.static_routes ENABLE ROW LEVEL SECURITY;

-- Anyone can read static routes (needed for sitemap generation)
CREATE POLICY "Anyone can read static_routes" 
ON public.static_routes 
FOR SELECT 
USING (true);

-- Only admins can manage static routes
CREATE POLICY "Admins can manage static_routes" 
ON public.static_routes 
FOR ALL 
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Add trigger for updated_at
CREATE TRIGGER update_static_routes_updated_at
BEFORE UPDATE ON public.static_routes
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();