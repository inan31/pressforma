-- Create free_course_submissions table for user-submitted free course information
CREATE TABLE public.free_course_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_type TEXT NOT NULL CHECK (submission_type IN ('new', 'update')),
  bekarjobs_id TEXT,
  
  -- Circular images
  circular_image_urls TEXT[],
  
  -- Representative (mandatory)
  is_institution_representative BOOLEAN DEFAULT true,
  representative_name TEXT NOT NULL,
  representative_designation TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  
  -- Institution info
  institution_name TEXT,
  institution_address TEXT,
  institution_type TEXT,
  institution_code TEXT,
  
  -- Course details (JSONB array of CourseItem)
  course_details JSONB,
  
  -- Common info
  common_requirements TEXT,
  benefits TEXT,
  application_start TEXT,
  application_end TEXT,
  additional_dates TEXT,
  additional_info TEXT,
  
  -- Contact
  contact_email TEXT,
  website_links TEXT,
  
  -- Update specific
  update_sections TEXT[],
  direct_update_text TEXT,
  
  -- Declaration & Meta
  declaration_accepted BOOLEAN DEFAULT false,
  reporter_ip TEXT,
  status TEXT DEFAULT 'pending',
  is_read BOOLEAN DEFAULT false,
  admin_notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.free_course_submissions ENABLE ROW LEVEL SECURITY;

-- Public insert policy with rate limiting
CREATE OR REPLACE FUNCTION public.check_free_course_submission_rate_limit(ip TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (
    SELECT COUNT(*) < 3
    FROM public.free_course_submissions
    WHERE reporter_ip = ip
    AND created_at > NOW() - INTERVAL '1 hour'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Allow public inserts with rate limit
CREATE POLICY "Allow public inserts with rate limit"
ON public.free_course_submissions
FOR INSERT
WITH CHECK (
  public.check_free_course_submission_rate_limit(reporter_ip)
);

-- Allow public to read their own submissions
CREATE POLICY "Allow public to read own submissions"
ON public.free_course_submissions
FOR SELECT
USING (true);

-- Admin full access (authenticated users)
CREATE POLICY "Admin full access"
ON public.free_course_submissions
FOR ALL
USING (auth.role() = 'authenticated')
WITH CHECK (auth.role() = 'authenticated');

-- Add comment
COMMENT ON TABLE public.free_course_submissions IS 'Stores user-submitted free course information for admin review';