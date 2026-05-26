
-- Step 1: Normalize existing sort_order values (0, 1, 2, 3, 4...)
WITH ordered AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY sort_order ASC NULLS LAST, created_at ASC) - 1 AS new_order
  FROM public.blog_posts
)
UPDATE public.blog_posts
SET sort_order = ordered.new_order
FROM ordered
WHERE blog_posts.id = ordered.id;

-- Step 2: Create trigger to auto-assign sort_order for new articles
CREATE OR REPLACE FUNCTION public.set_blog_post_sort_order()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.sort_order IS NULL OR NEW.sort_order = 0 THEN
    SELECT COALESCE(MAX(sort_order), -1) + 1 INTO NEW.sort_order FROM public.blog_posts;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trigger_set_blog_post_sort_order ON public.blog_posts;
CREATE TRIGGER trigger_set_blog_post_sort_order
BEFORE INSERT ON public.blog_posts
FOR EACH ROW
EXECUTE FUNCTION public.set_blog_post_sort_order();
