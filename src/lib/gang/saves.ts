// Cloud saves for gang layouts (same owner/designer rules as job quotations).
import { supabase } from "@/integrations/supabase/client";
import { trashAction } from "@/lib/recycleBin";
import type { GangState } from "./compute";
import type { AutoState, ManualGroup } from "./autoplan";

export type AutoSaveData = { kind: "auto"; auto: AutoState; fixed?: string; manual?: ManualGroup[] };
export type GangData = GangState | AutoSaveData;

export const isAutoSave = (d: unknown): d is AutoSaveData =>
  !!d && typeof d === "object" && (d as { kind?: string }).kind === "auto" && !!(d as AutoSaveData).auto;

export type GangSave = {
  id: string;
  name: string;
  customer: string;
  data: GangData;
  grandTotal: number;
  status: "draft" | "final";
  createdByEmail: string;
  updatedAt: string;
};

// Table is new; the generated types may lag behind, so use a loose client.
const db = supabase as unknown as { from: (t: string) => any };

type Row = {
  id: string; name: string | null; customer: string | null; data: unknown;
  grand_total: number | string | null; status: string | null; created_by_email: string | null; updated_at: string;
};

const toSave = (r: Row): GangSave => ({
  id: r.id,
  name: r.name ?? "",
  customer: r.customer ?? "",
  data: r.data as GangData,
  grandTotal: Number(r.grand_total ?? 0),
  status: r.status === "final" ? "final" : "draft",
  createdByEmail: r.created_by_email ?? "",
  updatedAt: r.updated_at,
});

export async function listGang(): Promise<GangSave[]> {
  const { data, error } = await db.from("gang_layouts").select("*").is("deleted_at", null).order("updated_at", { ascending: false });
  if (error) throw error;
  return (data as Row[]).map(toSave);
}

export async function saveGang(input: { id?: string; data: GangData; grandTotal: number; status: "draft" | "final" }): Promise<string> {
  const name = isAutoSave(input.data) ? input.data.auto.name : input.data.name;
  const customer = isAutoSave(input.data) ? input.data.auto.customer : input.data.customer;
  const payload = {
    name,
    customer,
    data: input.data,
    grand_total: input.grandTotal,
    status: input.status,
  };
  if (input.id) {
    const { data, error } = await db.from("gang_layouts").update(payload).eq("id", input.id).is("deleted_at", null).select("id").maybeSingle();
    if (!error && data) return input.id;
    // not own row (e.g. owner viewing designer's) → save a copy
  }
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("not signed in");
  const { data, error } = await db.from("gang_layouts").insert({ ...payload, user_id: u.user.id }).select("id").single();
  if (error) throw error;
  return data.id as string;
}

export async function deleteGang(id: string) {
  await trashAction("gang", "trash", id);
}
