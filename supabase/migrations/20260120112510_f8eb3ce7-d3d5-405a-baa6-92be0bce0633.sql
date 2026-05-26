-- Create table for institute submissions
CREATE TABLE public.institute_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Submission Type: new = নতুন তথ্য যোগ, update = তথ্য আপডেট
  submission_type TEXT NOT NULL CHECK (submission_type IN ('new', 'update')),
  
  -- For Update: Link to existing institute
  bekarjobs_id TEXT,           -- INS-1000 format (for update submissions)
  
  -- Section 1: প্রতিষ্ঠানের প্রাথমিক তথ্য
  institute_name TEXT NOT NULL,
  institute_type TEXT,         -- সরকারি/বেসরকারি/এনজিও etc
  
  -- প্রতিনিধি তথ্য
  representative_name TEXT NOT NULL,
  representative_designation TEXT NOT NULL,
  
  -- Contact Information
  contact_phone TEXT NOT NULL,
  contact_email TEXT,
  website_facebook TEXT,       -- Multiple links comma-separated
  
  -- Section 2: অবস্থান ও ঠিকানা
  full_address TEXT NOT NULL,
  google_map_link TEXT,
  
  -- Section 3: Parent Organization
  has_parent_org BOOLEAN DEFAULT false,
  parent_org_name TEXT,
  about_institute TEXT,
  
  -- Section 4: অনুমোদন ও স্বীকৃতি
  approvals TEXT[] DEFAULT '{}',    -- Array: ['nsda', 'bteb', 'rpl', 'other', 'none']
  nsda_reg_number TEXT,
  bteb_code TEXT,
  other_approval_details TEXT,
  approval_document_url TEXT,       -- Uploaded document URL
  
  -- Section 5: কোর্স তালিকা (JSON array of courses)
  courses JSONB DEFAULT '[]',
  facilities_note TEXT,
  
  -- Section 6: বর্তমান ট্যাগ
  tags TEXT[] DEFAULT '{}',         -- ['free_course', 'rpl_batch', 'new_batch', 'batch_closing_soon', 'evening_batch', 'online_batch']
  
  -- Media
  cover_image_url TEXT,
  logo_url TEXT,
  
  -- For Update Form Only: Which sections to update
  update_sections TEXT[] DEFAULT '{}',  -- Which sections user wants to update
  direct_update_text TEXT,              -- Free text for direct updates (Section 14)
  recent_admission_update TEXT,         -- Section 13: সাম্প্রতিক ভর্তি
  
  -- Declaration
  declaration_accepted BOOLEAN DEFAULT false,
  
  -- Status & Tracking
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'reviewing', 'approved', 'rejected', 'needs_info')),
  admin_notes TEXT,
  is_read BOOLEAN DEFAULT false,
  reporter_ip TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create index for faster queries
CREATE INDEX idx_institute_submissions_status ON public.institute_submissions(status);
CREATE INDEX idx_institute_submissions_type ON public.institute_submissions(submission_type);
CREATE INDEX idx_institute_submissions_created ON public.institute_submissions(created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.institute_submissions ENABLE ROW LEVEL SECURITY;

-- Rate limiting function for submissions
CREATE OR REPLACE FUNCTION public.check_submission_rate_limit(check_ip TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  submission_count INTEGER;
BEGIN
  -- Count submissions from this IP in the last hour
  SELECT COUNT(*)
  INTO submission_count
  FROM public.institute_submissions
  WHERE reporter_ip = check_ip
    AND created_at > (now() - interval '1 hour');
  
  -- Allow if less than 3 submissions (return true), block if 3+ (return false)
  RETURN submission_count < 3;
END;
$$;

-- Public can insert with rate limiting
CREATE POLICY "Public can insert institute_submissions"
ON public.institute_submissions
FOR INSERT
TO public
WITH CHECK (check_submission_rate_limit(reporter_ip));

-- Admin can do everything
CREATE POLICY "Admin full access to institute_submissions"
ON public.institute_submissions
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Trigger for updated_at
CREATE TRIGGER update_institute_submissions_updated_at
BEFORE UPDATE ON public.institute_submissions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();