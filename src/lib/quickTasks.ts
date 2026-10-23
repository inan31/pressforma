import { supabase } from "@/integrations/supabase/client";

export type QuickTask = { id: string; title: string; details: string; due_at: string | null; done_at: string | null; created_at: string };
export type QuickFilter = "all" | "running" | "soon" | "late";
export const SOON_HOURS = 3;
export const KEEP_DONE_DAYS = 30;

/** Which running-task filter a task belongs to at time `now`. */
export function taskState(t: Pick<QuickTask, "due_at" | "done_at">, now = Date.now()): "done" | "late" | "soon" | "running" {
  if (t.done_at) return "done";
  if (!t.due_at) return "running";
  const left = new Date(t.due_at).getTime() - now;
  if (left < 0) return "late";
  if (left <= SOON_HOURS * 3600_000) return "soon";
  return "running";
}
export function matches(t: QuickTask, f: QuickFilter, now = Date.now()) {
  const s = taskState(t, now);
  if (s === "done") return false;
  return f === "all" || f === s || (f === "running" && s !== "late");
}

const db = supabase as unknown as { from: (t: string) => any };
export async function listTasks(): Promise<QuickTask[]> {
  const { data, error } = await db.from("quick_tasks").select("*").order("created_at", { ascending: false }).limit(2000);
  if (error) throw error;
  return data ?? [];
}
export async function addTask(t: { title: string; details: string; due_at: string | null }) {
  const { error } = await db.from("quick_tasks").insert(t);
  if (error) throw error;
}
export async function editTask(id: string, patch: Partial<Omit<QuickTask, "id" | "created_at">>) {
  const { error } = await db.from("quick_tasks").update(patch).eq("id", id);
  if (error) throw error;
}
