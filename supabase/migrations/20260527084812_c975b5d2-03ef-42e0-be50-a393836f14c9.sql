
CREATE TABLE public.quick_snippets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  category TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.quick_snippets TO authenticated;
GRANT ALL ON public.quick_snippets TO service_role;

ALTER TABLE public.quick_snippets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated read quick_snippets"
  ON public.quick_snippets FOR SELECT TO authenticated USING (is_active = true);

CREATE POLICY "Admins manage quick_snippets"
  ON public.quick_snippets FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER quick_snippets_updated_at
  BEFORE UPDATE ON public.quick_snippets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
