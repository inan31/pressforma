import { supabase } from "@/integrations/supabase/client";
export type TrashKind = "job" | "custom" | "gang" | "magazine";
export type TrashItem = { id: string; kind: TrashKind; title: string; customer: string; grand_total: number; deleted_at: string; server_now: string };
export async function trashAction(kind: TrashKind, action: "trash" | "restore" | "delete" | "empty", id?: string) {
  const { error } = await supabase.rpc("quotation_trash_action", { p_kind: kind, p_action: action, ...(id ? { p_id: id } : {}) });
  if (error) throw error;
}
export async function listTrash(): Promise<TrashItem[]> {
  const { data, error } = await supabase.rpc("list_quotation_trash");
  if (error) throw error;
  return (data as TrashItem[]).sort((a,b) => Date.parse(b.deleted_at)-Date.parse(a.deleted_at));
}