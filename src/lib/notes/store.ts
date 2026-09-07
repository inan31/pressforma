// Private notes: folders + text notes + images, all scoped to the signed-in user.
import { supabase } from "@/integrations/supabase/client";

export type NoteFolder = {
  id: string;
  title: string;
  subtitle: string;
  sortOrder: number;
  updatedAt: string;
};

export type Note = {
  id: string;
  folderId: string;
  kind: "text" | "image";
  body: string;
  imagePath: string | null;
  createdAt: string;
  updatedAt: string;
};

const BUCKET = "note-images";

type FolderRow = {
  id: string; title: string | null; subtitle: string | null;
  sort_order: number | null; updated_at: string;
};
type NoteRow = {
  id: string; folder_id: string; kind: string; body: string | null;
  image_path: string | null; created_at: string; updated_at: string;
};

const toFolder = (r: FolderRow): NoteFolder => ({
  id: r.id,
  title: r.title ?? "",
  subtitle: r.subtitle ?? "",
  sortOrder: r.sort_order ?? 0,
  updatedAt: r.updated_at,
});

const toNote = (r: NoteRow): Note => ({
  id: r.id,
  folderId: r.folder_id,
  kind: r.kind === "image" ? "image" : "text",
  body: r.body ?? "",
  imagePath: r.image_path,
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

export async function createFolder(title: string, subtitle = ""): Promise<NoteFolder> {
  const user_id = await uid();
  const { data, error } = await supabase
    .from("note_folders")
    .insert({ user_id, title, subtitle, sort_order: Date.now() % 1_000_000 })
    .select("*")
    .single();
  if (error) throw error;
  return toFolder(data as FolderRow);
}

export async function updateFolder(id: string, patch: { title?: string; subtitle?: string }) {
  const { error } = await supabase.from("note_folders").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteFolder(id: string) {
  // Remove the folder's images from storage first, then the rows (cascade).
  const notes = await listNotes(id);
  const paths = notes.map((n) => n.imagePath).filter(Boolean) as string[];
  if (paths.length) await supabase.storage.from(BUCKET).remove(paths);
  const { error } = await supabase.from("note_folders").delete().eq("id", id);
  if (error) throw error;
}

/* ---------------- notes ---------------- */

export async function listNotes(folderId: string): Promise<Note[]> {
  const { data, error } = await supabase
    .from("notes")
    .select("*")
    .eq("folder_id", folderId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as NoteRow[]).map(toNote);
}

export async function createTextNote(folderId: string, body: string): Promise<Note> {
  const user_id = await uid();
  const { data, error } = await supabase
    .from("notes")
    .insert({ user_id, folder_id: folderId, kind: "text", body })
    .select("*")
    .single();
  if (error) throw error;
  return toNote(data as NoteRow);
}

export async function updateNote(id: string, body: string) {
  const { error } = await supabase.from("notes").update({ body }).eq("id", id);
  if (error) throw error;
}

export async function deleteNote(note: Note) {
  if (note.imagePath) await supabase.storage.from(BUCKET).remove([note.imagePath]);
  const { error } = await supabase.from("notes").delete().eq("id", note.id);
  if (error) throw error;
}

/* ---------------- images ---------------- */

export async function uploadImage(folderId: string, file: File, caption = ""): Promise<Note> {
  const user_id = await uid();
  const ext = (file.name.split(".").pop() || "png").toLowerCase().slice(0, 5);
  const path = `${user_id}/${folderId}/${crypto.randomUUID()}.${ext}`;
  const up = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type || "image/png",
    upsert: false,
  });
  if (up.error) throw up.error;

  const { data, error } = await supabase
    .from("notes")
    .insert({ user_id, folder_id: folderId, kind: "image", body: caption, image_path: path })
    .select("*")
    .single();
  if (error) throw error;
  return toNote(data as NoteRow);
}

export async function signedUrl(path: string, seconds = 3600): Promise<string | null> {
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, seconds);
  return data?.signedUrl ?? null;
}
