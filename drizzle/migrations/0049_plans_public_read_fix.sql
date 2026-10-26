DROP POLICY IF EXISTS "Anyone reads enabled plans" ON public.subscription_plans;
CREATE POLICY "Anyone reads enabled plans" ON public.subscription_plans FOR SELECT TO anon, authenticated USING (enabled);
CREATE POLICY "Admins read all plans" ON public.subscription_plans FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));