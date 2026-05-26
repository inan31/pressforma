
-- Create promo_banners table
CREATE TABLE public.promo_banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text,
  icon_name text DEFAULT 'Briefcase',
  gradient text,
  link text,
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.promo_banners ENABLE ROW LEVEL SECURITY;

-- Public can read active banners
CREATE POLICY "Public read active promo_banners"
  ON public.promo_banners FOR SELECT
  USING (is_active = true);

-- Admins can read all
CREATE POLICY "Admins can read all promo_banners"
  ON public.promo_banners FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Admins can insert
CREATE POLICY "Admins can insert promo_banners"
  ON public.promo_banners FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Admins can update
CREATE POLICY "Admins can update promo_banners"
  ON public.promo_banners FOR UPDATE
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Admins can delete
CREATE POLICY "Admins can delete promo_banners"
  ON public.promo_banners FOR DELETE
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Seed existing hardcoded banners
INSERT INTO public.promo_banners (title, subtitle, icon_name, gradient, link, sort_order) VALUES
  ('ভিজিটিং কার্ড', 'মাত্র ৳3 থেকে শুরু — প্রিমিয়াম কোয়ালিটি', 'CreditCard', 'linear-gradient(135deg, hsl(270 60% 30%) 0%, hsl(280 70% 45%) 100%)', '/printing-products-service-bd', 1),
  ('প্যাকেজিং সলিউশন', 'ফুড বক্স, পিৎজা বক্স, কাস্টম প্যাকেজিং', 'Package', 'linear-gradient(135deg, hsl(25 80% 35%) 0%, hsl(35 90% 50%) 100%)', '/printing-products-service-bd', 2),
  ('সাইনবোর্ড ও ব্যানার', 'সারাদেশে ডেলিভারি — যেকোনো সাইজ', 'PanelTop', 'linear-gradient(135deg, hsl(210 70% 25%) 0%, hsl(200 80% 45%) 100%)', '/printing-products-service-bd', 3),
  ('WhatsApp এ অর্ডার করুন', 'সহজ ও দ্রুত — এখনই মেসেজ দিন', 'MessageCircle', 'linear-gradient(135deg, hsl(145 60% 25%) 0%, hsl(155 70% 40%) 100%)', '/printing-products-service-bd', 4);
