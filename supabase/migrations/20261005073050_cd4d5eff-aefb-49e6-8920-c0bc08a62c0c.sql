CREATE TABLE public.parties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL DEFAULT 'customer',
  name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.parties TO authenticated;
GRANT ALL ON public.parties TO service_role;
ALTER TABLE public.parties ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own parties" ON public.parties FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER update_parties_updated_at BEFORE UPDATE ON public.parties FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.party_bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  party_id uuid REFERENCES public.parties(id) ON DELETE SET NULL,
  order_id uuid REFERENCES public.shop_orders(id) ON DELETE CASCADE,
  step text NOT NULL DEFAULT '',
  amount numeric NOT NULL DEFAULT 0,
  note text NOT NULL DEFAULT '',
  billed_on date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.party_bills TO authenticated;
GRANT ALL ON public.party_bills TO service_role;
ALTER TABLE public.party_bills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own party bills" ON public.party_bills FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.shop_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL DEFAULT '',
  order_id uuid REFERENCES public.shop_orders(id) ON DELETE CASCADE,
  party_id uuid REFERENCES public.parties(id) ON DELETE SET NULL,
  due_date date,
  done boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shop_tasks TO authenticated;
GRANT ALL ON public.shop_tasks TO service_role;
ALTER TABLE public.shop_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own shop tasks" ON public.shop_tasks FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.order_payments ADD COLUMN party_id uuid REFERENCES public.parties(id) ON DELETE SET NULL;
ALTER TABLE public.order_payments ALTER COLUMN order_id DROP NOT NULL;
ALTER TABLE public.order_payments ADD COLUMN category text NOT NULL DEFAULT '';
ALTER TABLE public.shop_orders ADD COLUMN customer_id uuid REFERENCES public.parties(id) ON DELETE SET NULL;