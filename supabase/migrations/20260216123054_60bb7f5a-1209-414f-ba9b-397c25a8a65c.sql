-- Add INSERT and DELETE policies for admins on page_seo table
CREATE POLICY "Admins can insert page_seo"
ON public.page_seo
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete page_seo"
ON public.page_seo
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));