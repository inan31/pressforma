CREATE TABLE public.intl_signups (
  user_id uuid PRIMARY KEY,
  email text NOT NULL DEFAULT '',
  full_name text NOT NULL DEFAULT '',
  business text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  work_type text NOT NULL DEFAULT '',
  machines text NOT NULL DEFAULT '',
  plan text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.intl_signups TO authenticated;
GRANT ALL ON public.intl_signups TO service_role;
ALTER TABLE public.intl_signups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner or admin reads signup" ON public.intl_signups FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin updates signup" ON public.intl_signups FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- Self sign-ups (email not yet confirmed at creation) start on hold; admin-created accounts stay active.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE m jsonb := COALESCE(NEW.raw_user_meta_data,'{}'::jsonb); self boolean := NEW.email_confirmed_at IS NULL;
BEGIN
  INSERT INTO public.profiles(id,email,full_name) VALUES(NEW.id,COALESCE(NEW.email,''),left(COALESCE(m->>'full_name',''),120)) ON CONFLICT(id) DO NOTHING;
  IF self THEN
    INSERT INTO public.account_access(user_id,started_at,status,hold_reason) VALUES(NEW.id,NEW.created_at,'hold','International registration — payment pending') ON CONFLICT DO NOTHING;
    INSERT INTO public.intl_signups(user_id,email,full_name,business,country,city,phone,work_type,machines,plan)
    VALUES(NEW.id,COALESCE(NEW.email,''),left(COALESCE(m->>'full_name',''),120),left(COALESCE(m->>'business',''),160),left(COALESCE(m->>'country',''),80),left(COALESCE(m->>'city',''),80),left(COALESCE(m->>'phone',''),40),left(COALESCE(m->>'work_type',''),120),left(COALESCE(m->>'machines',''),20),left(COALESCE(m->>'plan',''),20))
    ON CONFLICT DO NOTHING;
  ELSE
    INSERT INTO public.account_access(user_id,started_at) VALUES(NEW.id,NEW.created_at) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;