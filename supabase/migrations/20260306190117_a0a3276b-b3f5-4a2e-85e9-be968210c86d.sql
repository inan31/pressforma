-- Create faq_videos table
CREATE TABLE public.faq_videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  youtube_url text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.faq_videos ENABLE ROW LEVEL SECURITY;

-- Public read active videos
CREATE POLICY "Public read active faq_videos" ON public.faq_videos
  FOR SELECT USING (is_active = true);

-- Admin CRUD
CREATE POLICY "Admins can read all faq_videos" ON public.faq_videos
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert faq_videos" ON public.faq_videos
  FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update faq_videos" ON public.faq_videos
  FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete faq_videos" ON public.faq_videos
  FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

-- Auto sort order trigger
CREATE OR REPLACE FUNCTION public.set_faq_video_sort_order()
  RETURNS trigger
  LANGUAGE plpgsql
  SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.sort_order IS NULL OR NEW.sort_order = 0 THEN
    SELECT COALESCE(MAX(sort_order), -1) + 1 INTO NEW.sort_order FROM public.faq_videos;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER set_faq_video_sort_order_trigger
  BEFORE INSERT ON public.faq_videos
  FOR EACH ROW
  EXECUTE FUNCTION public.set_faq_video_sort_order();