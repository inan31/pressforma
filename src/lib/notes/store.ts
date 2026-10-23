import { requireDeletePin } from "@/lib/deletePin";
// Private notes: cloud groups, text, images and audio, all scoped to the signed-in user.
import { supabase } from "@/integrations/supabase/client";
import { preparePhoto, mediaExtension } from '@/lib/mediaCompression';
import { isVideoPath } from '@/lib/mediaRules';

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
  kind: "text" | "image" | "audio" | "video";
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
  kind: r.kind === "image" ? "image" : r.kind === "audio" ? "audio" : r.kind === "video" ? "video" : "text",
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
    .select("*").is("deleted_at", null)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data as FolderRow[]).map(toFolder);
}

export async function getFolder(id: string): Promise<NoteFolder | null> {
  const { data, error } = await supabase
    .from("note_folders").select("*").eq("id", id).is("deleted_at", null).maybeSingle();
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

export async function updateFolder(id: string, patch: { title?: string; subtitle?: string; groupLabel?: string; sortOrder?: number }) {
  const { groupLabel, sortOrder, ...rest } = patch;
  const row = { ...rest, ...(groupLabel !== undefined ? { group_label: groupLabel } : {}), ...(sortOrder !== undefined ? { sort_order: sortOrder } : {}) };
  const { error } = await supabase.from("note_folders").update(row).eq("id", id);
  if (error) throw error;
}

/** Moves the folder (with its notes, images and audio) to the recycle bin for 30 days. */
export async function deleteFolder(id: string) { await requireDeletePin();
  const { error } = await supabase.rpc("quotation_trash_action", { p_kind: "folder", p_action: "trash", p_id: id });
  if (error) throw error;
}

/** Removes stored note images/audio — used only when the bin item is deleted permanently. */
export async function removeNoteMedia(images: string[], audio: string[]) {
  const photos = images.filter(p => !isVideoPath(p)), videos = images.filter(isVideoPath);
  if (photos.length) await supabase.storage.from(IMAGE_BUCKET).remove(photos);
  if (videos.length) await supabase.storage.from('work-videos').remove(videos);
  if (audio.length) await supabase.storage.from(AUDIO_BUCKET).remove(audio);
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

export async function deleteGroup(id: string, name: string) { await requireDeletePin();
  const moved = await supabase.from("note_folders").update({ group_label: "" }).eq("group_label", name);
  if (moved.error) throw moved.error;
  const { error } = await supabase.from("note_groups").delete().eq("id", id);
  if (error) throw error;
}

/* ---------------- notes ---------------- */

export async function listNotes(folderId: string): Promise<Note[]> {
  const { data, error } = await supabase
    .from("notes")
    .select("*").is("deleted_at", null)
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

/** Moves notes (media stays where it is stored) into another own folder. */
export async function moveNotes(ids: string[], folderId: string) {
  const { error } = await supabase.from("notes").update({ folder_id: folderId }).in("id", ids);
  if (error) throw error;
}

export async function deleteNote(note: Note) { await requireDeletePin();
  const { error } = await supabase.rpc("quotation_trash_action", { p_kind: "note", p_action: "trash", p_id: note.id });
  if (error) throw error;
}

/* ---------------- images ---------------- */

export async function uploadImage(folderId: string, file: File | Blob, caption = "", prepared = false): Promise<Note> {
  const user_id = await uid();
  const blob = prepared ? file : (await preparePhoto(file instanceof File ? file : new File([file], 'photo', { type: file.type }))).blob;
  const ext = mediaExtension(blob);
  const video = blob.type === 'video/mp4';
  const bucket = video ? 'work-videos' : IMAGE_BUCKET;
  const path = `${user_id}/${folderId}/${crypto.randomUUID()}.${ext}`;
  const up = await supabase.storage.from(bucket).upload(path, blob, {
    contentType: blob.type,
    upsert: false,
  });
  if (up.error) throw up.error;

  const { data, error } = await supabase
    .from("notes")
    .insert({ user_id, folder_id: folderId, kind: video ? "video" : "image", body: caption, image_path: path, media_type: blob.type, sort_order: Date.now() % 2_000_000_000 })
    .select("*")
    .single();
  if (error) { await supabase.storage.from(bucket).remove([path]); throw error; }
  return toNote(data as NoteRow);
}

export async function signedUrl(path: string, seconds = 3600): Promise<string | null> {
  const { data } = await supabase.storage.from(isVideoPath(path) ? 'work-videos' : IMAGE_BUCKET).createSignedUrl(path, seconds);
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
