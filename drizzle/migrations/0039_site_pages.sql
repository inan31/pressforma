CREATE TABLE public.site_pages (
  slug text PRIMARY KEY CHECK (slug IN ('about','terms','refund','contact')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_pages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_pages TO authenticated;
GRANT ALL ON public.site_pages TO service_role;
ALTER TABLE public.site_pages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "site pages public read" ON public.site_pages FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "site pages admin insert" ON public.site_pages FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "site pages admin update" ON public.site_pages FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "site pages admin delete" ON public.site_pages FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));