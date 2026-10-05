ALTER TABLE public.shop_orders ADD COLUMN IF NOT EXISTS items jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE public.party_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  party_id uuid NOT NULL REFERENCES public.parties(id) ON DELETE CASCADE,
  on_date date NOT NULL DEFAULT CURRENT_DATE,
  details text NOT NULL DEFAULT '',
  images text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.party_notes TO authenticated;
GRANT ALL ON public.party_notes TO service_role;
ALTER TABLE public.party_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own party notes" ON public.party_notes FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER update_party_notes_updated_at BEFORE UPDATE ON public.party_notes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();