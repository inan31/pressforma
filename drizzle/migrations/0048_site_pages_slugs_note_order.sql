ALTER TABLE public.site_pages DROP CONSTRAINT site_pages_slug_check;
ALTER TABLE public.site_pages ADD CONSTRAINT site_pages_slug_check CHECK (slug = ANY (ARRAY['about','terms','refund','contact','bd-signup','business-info','trial','trial-rules']));
ALTER TABLE public.admin_member_notes ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;
UPDATE public.admin_member_notes n SET sort_order = s.rn FROM (SELECT id, row_number() OVER (PARTITION BY user_id ORDER BY created_at DESC) rn FROM public.admin_member_notes) s WHERE s.id = n.id;