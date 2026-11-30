GRANT SELECT ON public.app_defaults TO anon;

CREATE POLICY "Guests read starter defaults"
ON public.app_defaults
FOR SELECT
TO anon
USING (id = 1);