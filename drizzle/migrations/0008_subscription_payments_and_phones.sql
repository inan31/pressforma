CREATE TABLE public.subscription_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  paid_on date NOT NULL DEFAULT CURRENT_DATE,
  amount numeric NOT NULL DEFAULT 0,
  days_added integer NOT NULL DEFAULT 0,
  new_end date,
  note text NOT NULL DEFAULT '',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.subscription_payments TO authenticated;
GRANT ALL ON public.subscription_payments TO service_role;
ALTER TABLE public.subscription_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read payments" ON public.subscription_payments FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE INDEX subscription_payments_user_idx ON public.subscription_payments(user_id, paid_on DESC);
ALTER TABLE public.profiles ADD COLUMN phones jsonb NOT NULL DEFAULT '[]'::jsonb;
UPDATE public.profiles SET phones = jsonb_build_array(jsonb_build_object('label','WhatsApp','number',phone)) WHERE phone <> '' AND phones = '[]'::jsonb;