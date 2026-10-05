ALTER TABLE public.shop_orders ADD COLUMN quotation_id uuid;
CREATE UNIQUE INDEX shop_orders_user_quotation_uidx ON public.shop_orders(user_id, quotation_id) WHERE quotation_id IS NOT NULL;
ALTER TABLE public.order_payments ADD COLUMN details text NOT NULL DEFAULT '';
ALTER TABLE public.order_payments ADD COLUMN images text[] NOT NULL DEFAULT '{}';

CREATE POLICY "Order files read own" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'order-files' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Order files insert own" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'order-files' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Order files delete own" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'order-files' AND (storage.foldername(name))[1] = auth.uid()::text);