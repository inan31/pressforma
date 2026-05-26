-- Create rpl_submissions table for RPL center information submissions
CREATE TABLE public.rpl_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_type TEXT NOT NULL CHECK (submission_type IN ('new', 'update')),
  bekarjobs_id TEXT, -- RP-XXXX format for updates
  
  -- Section 1: Circular/Notice (Primary submission method)
  circular_image_urls TEXT[],
  
  -- Section 2: Representative Info (MANDATORY)
  is_institution_representative BOOLEAN DEFAULT true,
  representative_name TEXT NOT NULL,
  representative_designation TEXT NOT NULL,
  
  -- Section 3: Contact
  contact_phone TEXT NOT NULL,
  contact_email TEXT,
  website_links TEXT, -- Multiple links comma-separated
  
  -- Section 4: Project/Program
  project_program TEXT, -- SICIP / ASSET / NSDA / BTEB / নিজস্ব
  
  -- Section 5: Additional Info Decision
  wants_additional_info BOOLEAN DEFAULT false,
  
  -- Section 6: Institution Info (if circular doesn't have)
  institution_name TEXT,
  institution_address TEXT,
  institution_type TEXT,
  institution_about TEXT, -- NSDA/BTEB code, approval info
  
  -- Section 7: RPL Assessment & Schedule
  trades_with_levels TEXT, -- Paragraph: ট্রেড + লেভেল list
  assessment_fee TEXT,
  application_start TEXT,
  application_end TEXT,
  orientation_date TEXT,
  assessment_date TEXT,
  
  -- Section 8: Additional Info
  additional_info TEXT,
  
  -- Update flow specific
  update_sections TEXT[], -- Which sections to update
  direct_update_text TEXT, -- Direct text for updates
  
  -- Declaration
  declaration_accepted BOOLEAN NOT NULL DEFAULT false,
  
  -- Status & Admin
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_notes TEXT,
  is_read BOOLEAN DEFAULT false,
  reporter_ip TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.rpl_submissions ENABLE ROW LEVEL SECURITY;

-- Create rate limit function for RPL submissions
CREATE OR REPLACE FUNCTION public.check_rpl_submission_rate_limit(check_ip text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  submission_count INTEGER;
BEGIN
  SELECT COUNT(*)
  INTO submission_count
  FROM public.rpl_submissions
  WHERE reporter_ip = check_ip
    AND created_at > (now() - interval '1 hour');
  
  RETURN submission_count < 3;
END;
$$;

-- Public insert with rate limiting
CREATE POLICY "Allow public RPL submission inserts with rate limit"
ON public.rpl_submissions
FOR INSERT
WITH CHECK (check_rpl_submission_rate_limit(reporter_ip));

-- Public can view their own submissions by IP (for confirmation)
CREATE POLICY "Users can view recent submissions by IP"
ON public.rpl_submissions
FOR SELECT
USING (reporter_ip = current_setting('request.headers', true)::json->>'x-forwarded-for');

-- Admin full access
CREATE POLICY "Admin full access to RPL submissions"
ON public.rpl_submissions
FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Trigger for updated_at
CREATE TRIGGER update_rpl_submissions_updated_at
BEFORE UPDATE ON public.rpl_submissions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();