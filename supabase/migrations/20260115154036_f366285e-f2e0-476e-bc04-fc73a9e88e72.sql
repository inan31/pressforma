-- Step 1: Add reporter_ip column to reported_issues table
ALTER TABLE public.reported_issues 
ADD COLUMN reporter_ip text;

-- Step 2: Create rate limit check function
CREATE OR REPLACE FUNCTION public.check_report_rate_limit(check_ip text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  report_count integer;
BEGIN
  -- Count reports from this IP in the last hour
  SELECT COUNT(*)
  INTO report_count
  FROM public.reported_issues
  WHERE reporter_ip = check_ip
    AND created_at > (now() - interval '1 hour');
  
  -- Allow if less than 3 reports (return true), block if 3+ (return false)
  RETURN report_count < 3;
END;
$$;

-- Step 3: Drop old INSERT policy
DROP POLICY IF EXISTS "Anyone can insert reported_issues" ON public.reported_issues;

-- Step 4: Create new rate-limited INSERT policy
CREATE POLICY "Rate limited insert reported_issues"
ON public.reported_issues
FOR INSERT
WITH CHECK (
  check_report_rate_limit(reporter_ip)
);