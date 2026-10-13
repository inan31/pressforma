ALTER TABLE public.shop_orders ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;
UPDATE public.shop_orders o SET sort_order = s.rn FROM (SELECT id, row_number() OVER (PARTITION BY user_id ORDER BY created_at DESC) AS rn FROM public.shop_orders) s WHERE s.id = o.id;
ALTER TABLE public.parties ADD COLUMN IF NOT EXISTS images text[] NOT NULL DEFAULT '{}';
ALTER PUBLICATION supabase_realtime ADD TABLE public.central_presets;