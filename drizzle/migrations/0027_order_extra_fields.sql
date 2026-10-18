ALTER TABLE public.shop_orders ADD COLUMN IF NOT EXISTS phones jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.shop_orders ADD COLUMN IF NOT EXISTS confirmed_on date;
ALTER TABLE public.shop_orders ADD COLUMN IF NOT EXISTS images text[] NOT NULL DEFAULT '{}';
UPDATE public.shop_orders SET phones = jsonb_build_array(phone) WHERE phone <> '' AND phones = '[]'::jsonb;