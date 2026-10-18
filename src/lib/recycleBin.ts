import { requireDeletePin } from "@/lib/deletePin";
import { supabase } from "@/integrations/supabase/client";
export type TrashKind = "job" | "custom" | "gang" | "magazine" | "digital" | "folder" | "note";
export const TRASH_KINDS: TrashKind[] = ["job", "custom", "gang", "magazine", "digital", "folder", "note"];
export type TrashItem = { id: string; kind: TrashKind; subtype: string; title: string; customer: string; grand_total: number; deleted_at: string; server_now: string };
export async function trashAction(kind: TrashKind, action: "trash" | "restore" | "delete" | "empty", id?: string) {
  if (action !== "restore") await requireDeletePin();
  const { error } = await supabase.rpc("quotation_trash_action", { p_kind: kind, p_action: action, ...(id ? { p_id: id } : {}) });
  if (error) throw error;
}
export async function listTrash(): Promise<TrashItem[]> {
  const { data, error } = await supabase.rpc("list_classified_trash");
  if (error) throw error;
  return (data as TrashItem[]).sort((a,b) => Date.parse(b.deleted_at)-Date.parse(a.deleted_at));
}
/** Full saved record of one own bin item, for a read-only preview. */
export async function trashDetail(kind: TrashKind, id: string): Promise<Record<string, unknown> | null> {
  const { data, error } = await supabase.rpc("trash_item_detail", { p_kind: kind, p_id: id });
  if (error) throw error;
  return (data as Record<string, unknown> | null) ?? null;
}
