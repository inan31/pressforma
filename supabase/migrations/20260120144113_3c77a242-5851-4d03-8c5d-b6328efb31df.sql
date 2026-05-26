-- Fix function search path for rate limit function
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
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;