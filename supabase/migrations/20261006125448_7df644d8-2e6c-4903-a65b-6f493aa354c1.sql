ALTER TABLE public.note_folders
ADD COLUMN IF NOT EXISTS group_label text NOT NULL DEFAULT '';

ALTER TABLE public.notes
ADD COLUMN IF NOT EXISTS audio_path text,
ADD COLUMN IF NOT EXISTS media_type text NOT NULL DEFAULT '',
ADD COLUMN IF NOT EXISTS duration_seconds integer NOT NULL DEFAULT 0;

CREATE TABLE public.note_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT note_groups_user_name_unique UNIQUE (user_id, name)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.note_groups TO authenticated;
GRANT ALL ON public.note_groups TO service_role;
ALTER TABLE public.note_groups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own note groups"
ON public.note_groups FOR ALL TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER update_note_groups_updated_at
BEFORE UPDATE ON public.note_groups
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE POLICY "Users read their own note audio"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'note-audio' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users upload their own note audio"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'note-audio' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users update their own note audio"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'note-audio' AND auth.uid()::text = (storage.foldername(name))[1])
WITH CHECK (bucket_id = 'note-audio' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users delete their own note audio"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'note-audio' AND auth.uid()::text = (storage.foldername(name))[1]);