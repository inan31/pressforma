DROP POLICY IF EXISTS "Read own job quotations or admin reads all" ON public.job_quotations;
CREATE POLICY "Read own job quotations or admin reads all" ON public.job_quotations
  FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
  );

DROP POLICY IF EXISTS "Read own custom quotations or admin reads all" ON public.custom_quotations;
CREATE POLICY "Read own custom quotations or admin reads all" ON public.custom_quotations
  FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
  );