ALTER TABLE public.shop_orders ADD COLUMN IF NOT EXISTS favorite boolean NOT NULL DEFAULT false;
ALTER TABLE public.parties ADD COLUMN IF NOT EXISTS group_label text NOT NULL DEFAULT '';
ALTER TABLE public.parties ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;
ALTER TABLE public.parties ADD COLUMN IF NOT EXISTS favorite boolean NOT NULL DEFAULT false;
ALTER TABLE public.party_notes ADD COLUMN IF NOT EXISTS at_time text NOT NULL DEFAULT '';