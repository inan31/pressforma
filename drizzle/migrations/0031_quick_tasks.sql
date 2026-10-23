CREATE TABLE public.quick_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL DEFAULT '',
  details text NOT NULL DEFAULT '',
  due_at timestamptz,
  done_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.quick_tasks TO authenticated;
GRANT ALL ON public.quick_tasks TO service_role;
ALTER TABLE public.quick_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own quick tasks read" ON public.quick_tasks FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "own quick tasks add" ON public.quick_tasks FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND public.account_is_active());
CREATE POLICY "own quick tasks edit" ON public.quick_tasks FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid() AND public.account_is_active());
CREATE INDEX quick_tasks_user_idx ON public.quick_tasks(user_id, done_at);
CREATE OR REPLACE FUNCTION public.guard_quick_task() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN IF length(NEW.title)>300 OR length(NEW.details)>5000 THEN RAISE EXCEPTION 'Too long'; END IF; IF btrim(NEW.title)='' THEN RAISE EXCEPTION 'Title required'; END IF; RETURN NEW; END $$;
CREATE TRIGGER quick_task_guard BEFORE INSERT OR UPDATE ON public.quick_tasks FOR EACH ROW EXECUTE FUNCTION public.guard_quick_task();
CREATE OR REPLACE FUNCTION public.purge_expired_quotations()
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE c timestamptz := coalesce(public.bin_cycle_start(), now()-interval '30 days');
BEGIN
 c := greatest(c, now()-interval '30 days');
 DELETE FROM public.job_quotations WHERE deleted_at <= c;
 DELETE FROM public.custom_quotations WHERE deleted_at <= c;
 DELETE FROM public.gang_layouts WHERE deleted_at <= c;
 DELETE FROM public.magazine_plans WHERE deleted_at <= c;
 DELETE FROM public.digital_jobs WHERE deleted_at <= c;
 DELETE FROM public.notes WHERE deleted_at <= c;
 DELETE FROM public.note_folders WHERE deleted_at <= c;
 DELETE FROM public.quick_tasks WHERE done_at <= now()-interval '30 days';
END $function$;