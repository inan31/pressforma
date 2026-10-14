// Cloud saves for the digital (sq ft) calculator — own table, owner-only.
import { supabase } from "@/integrations/supabase/client";

export type DigitalSave = { id: string; jobName: string; customer: string; data: unknown; grandTotal: number; updatedAt: string };

/** Colour-laser saves share this table, marked data.engine = "laser". */
export const isLaser = (d: unknown) => (d as { engine?: string } | null)?.engine === "laser";
export async function listDigital(engine: "digital" | "laser" | "all" = "all"): Promise<DigitalSave[]> {
  const { data, error } = await supabase.from("digital_jobs").select("id,job_name,customer,data,grand_total,updated_at").is("deleted_at", null).order("updated_at", { ascending: false }).limit(200);
  if (error) throw error;
  const all = (data ?? []).map((r) => ({ id: r.id, jobName: r.job_name, customer: r.customer, data: r.data, grandTotal: Number(r.grand_total), updatedAt: r.updated_at }));
  return engine === "all" ? all : all.filter((x) => isLaser(x.data) === (engine === "laser"));
}

export async function saveDigital(id: string | null, jobName: string, customer: string, data: unknown, grandTotal: number): Promise<string> {
  const row = { job_name: jobName, customer, data: data as never, grand_total: grandTotal };
  if (id) {
    const { data: d, error } = await supabase.from("digital_jobs").update(row).eq("id", id).is("deleted_at", null).select("id").maybeSingle();
    if (error) throw error;
    if (d) return d.id;
  }
  const { data: d, error } = await supabase.from("digital_jobs").insert(row).select("id").single();
  if (error) throw error;
  return d.id;
}

export async function deleteDigital(id: string) {
  const { error } = await supabase.rpc("quotation_trash_action", { p_kind: "digital", p_action: "trash", p_id: id });
  if (error) throw error;
}
