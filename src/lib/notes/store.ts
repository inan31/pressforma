// Private notes: cloud groups, text, images and audio, all scoped to the signed-in user.
import { supabase } from "@/integrations/supabase/client";

export type NoteFolder = {
  id: string;
  title: string;
  subtitle: string;
  groupLabel: string;
  sortOrder: number;
  updatedAt: string;
};

export type Note = {
  id: string;
  folderId: string;
  kind: "text" | "image" | "audio";
  body: string;
  imagePath: string | null;
  audioPath: string | null;
  mediaType: string;
  durationSeconds: number;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type NoteGroup = { id: string; name: string; sortOrder: number };
const IMAGE_BUCKET = "note-images";
const AUDIO_BUCKET = "note-audio";

type FolderRow = {
  id: string; title: string | null; subtitle: string | null; group_label: string | null;
  sort_order: number | null; updated_at: string;
};
type NoteRow = {
  id: string; folder_id: string; kind: string; body: string | null;
  image_path: string | null; audio_path: string | null; media_type: string | null;
  duration_seconds: number | null; sort_order: number | null; created_at: string; updated_at: string;
};

const toFolder = (r: FolderRow): NoteFolder => ({
  id: r.id,
  title: r.title ?? "",
  subtitle: r.subtitle ?? "",
  groupLabel: r.group_label ?? "",
  sortOrder: r.sort_order ?? 0,
  updatedAt: r.updated_at,
});

const toNote = (r: NoteRow): Note => ({
  id: r.id,
  folderId: r.folder_id,
  kind: r.kind === "image" ? "image" : r.kind === "audio" ? "audio" : "text",
  body: r.body ?? "",
  imagePath: r.image_path,
  audioPath: r.audio_path,
  mediaType: r.media_type ?? "",
  durationSeconds: r.duration_seconds ?? 0,
  sortOrder: r.sort_order ?? 0,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

async function uid(): Promise<string> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Not signed in");
  return data.user.id;
}

/* ---------------- folders ---------------- */

export async function listFolders(): Promise<NoteFolder[]> {
  const { data, error } = await supabase
    .from("note_folders")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data as FolderRow[]).map(toFolder);
}

export async function getFolder(id: string): Promise<NoteFolder | null> {
  const { data, error } = await supabase
    .from("note_folders").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? toFolder(data as FolderRow) : null;
}

export async function createFolder(title: string, subtitle = "", groupLabel = ""): Promise<NoteFolder> {
  const user_id = await uid();
  const { data, error } = await supabase
    .from("note_folders")
    .insert({ user_id, title, subtitle, group_label: groupLabel, sort_order: Date.now() % 1_000_000 })
    .select("*")
    .single();
  if (error) throw error;
  return toFolder(data as FolderRow);
}

export async function updateFolder(id: string, patch: { title?: string; subtitle?: string; groupLabel?: string }) {
  const row = { ...patch, ...(patch.groupLabel !== undefined ? { group_label: patch.groupLabel } : {}) };
  delete (row as { groupLabel?: string }).groupLabel;
  const { error } = await supabase.from("note_folders").update(row).eq("id", id);
  if (error) throw error;
}

export async function deleteFolder(id: string) {
  // Remove the folder's images from storage first, then the rows (cascade).
  const notes = await listNotes(id);
  const paths = notes.map((n) => n.imagePath).filter(Boolean) as string[];
  const audio = notes.map((n) => n.audioPath).filter(Boolean) as string[];
  if (paths.length) await supabase.storage.from(IMAGE_BUCKET).remove(paths);
  if (audio.length) await supabase.storage.from(AUDIO_BUCKET).remove(audio);
  const { error } = await supabase.from("note_folders").delete().eq("id", id);
  if (error) throw error;
}

export async function listGroups(): Promise<NoteGroup[]> {
  const { data, error } = await supabase.from("note_groups").select("id,name,sort_order").order("sort_order").order("created_at");
  if (error) throw error;
  return (data ?? []).map((g) => ({ id: g.id, name: g.name, sortOrder: g.sort_order }));
}

export async function createGroup(name: string): Promise<NoteGroup> {
  const user_id = await uid();
  const { data, error } = await supabase.from("note_groups").insert({ user_id, name, sort_order: Date.now() % 1_000_000 }).select("id,name,sort_order").single();
  if (error) throw error;
  return { id: data.id, name: data.name, sortOrder: data.sort_order };
}

export async function renameGroup(id: string, oldName: string, name: string) {
  const { error } = await supabase.from("note_groups").update({ name }).eq("id", id);
  if (error) throw error;
  const moved = await supabase.from("note_folders").update({ group_label: name }).eq("group_label", oldName);
  if (moved.error) throw moved.error;
}

export async function deleteGroup(id: string, name: string) {
  const moved = await supabase.from("note_folders").update({ group_label: "" }).eq("group_label", name);
  if (moved.error) throw moved.error;
  const { error } = await supabase.from("note_groups").delete().eq("id", id);
  if (error) throw error;
}

/* ---------------- notes ---------------- */

export async function listNotes(folderId: string): Promise<Note[]> {
  const { data, error } = await supabase
    .from("notes")
    .select("*")
    .eq("folder_id", folderId)
    .order("sort_order", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as NoteRow[]).map(toNote);
}

export async function createTextNote(folderId: string, body: string): Promise<Note> {
  const user_id = await uid();
  const { data, error } = await supabase
    .from("notes")
    .insert({ user_id, folder_id: folderId, kind: "text", body, sort_order: Date.now() % 2_000_000_000 })
    .select("*")
    .single();
  if (error) throw error;
  return toNote(data as NoteRow);
}

export async function updateNote(id: string, body: string, sortOrder?: number) {
  const { error } = await supabase.from("notes").update({ body, ...(sortOrder === undefined ? {} : { sort_order: sortOrder }) }).eq("id", id);
  if (error) throw error;
}

export async function deleteNote(note: Note) {
  if (note.imagePath) await supabase.storage.from(IMAGE_BUCKET).remove([note.imagePath]);
  if (note.audioPath) await supabase.storage.from(AUDIO_BUCKET).remove([note.audioPath]);
  const { error } = await supabase.from("notes").delete().eq("id", note.id);
  if (error) throw error;
}

/* ---------------- images ---------------- */

export async function uploadImage(folderId: string, file: File, caption = ""): Promise<Note> {
  const user_id = await uid();
  const ext = (file.name.split(".").pop() || "png").toLowerCase().slice(0, 5);
  const path = `${user_id}/${folderId}/${crypto.randomUUID()}.${ext}`;
  const up = await supabase.storage.from(IMAGE_BUCKET).upload(path, file, {
    contentType: file.type || "image/png",
    upsert: false,
  });
  if (up.error) throw up.error;

  const { data, error } = await supabase
    .from("notes")
    .insert({ user_id, folder_id: folderId, kind: "image", body: caption, image_path: path, sort_order: Date.now() % 2_000_000_000 })
    .select("*")
    .single();
  if (error) throw error;
  return toNote(data as NoteRow);
}

export async function signedUrl(path: string, seconds = 3600): Promise<string | null> {
  const { data } = await supabase.storage.from(IMAGE_BUCKET).createSignedUrl(path, seconds);
  return data?.signedUrl ?? null;
}

export async function uploadAudio(folderId: string, file: Blob, name: string, durationSeconds = 0): Promise<Note> {
  const user_id = await uid();
  const mime = file.type || "audio/webm";
  const ext = mime.includes("mp4") || mime.includes("m4a") ? "m4a" : mime.includes("mpeg") ? "mp3" : mime.includes("ogg") ? "ogg" : "webm";
  const path = `${user_id}/${folderId}/${crypto.randomUUID()}.${ext}`;
  const up = await supabase.storage.from(AUDIO_BUCKET).upload(path, file, { contentType: mime, upsert: false });
  if (up.error) throw up.error;
  const { data, error } = await supabase.from("notes").insert({ user_id, folder_id: folderId, kind: "audio", body: name, audio_path: path, media_type: mime, duration_seconds: Math.max(0, Math.round(durationSeconds)), sort_order: Date.now() % 2_000_000_000 }).select("*").single();
  if (error) { await supabase.storage.from(AUDIO_BUCKET).remove([path]); throw error; }
  return toNote(data as NoteRow);
}

export async function audioUrl(path: string, seconds = 3600): Promise<string | null> {
  const { data } = await supabase.storage.from(AUDIO_BUCKET).createSignedUrl(path, seconds);
  return data?.signedUrl ?? null;
}
