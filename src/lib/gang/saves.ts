// Cloud saves for gang layouts (same owner/designer rules as job quotations).
import { supabase } from "@/integrations/supabase/client";
import type { GangState } from "./compute";

export type GangSave = {
  id: string;
  name: string;
  customer: string;
  data: GangState;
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
  data: r.data as GangState,
  grandTotal: Number(r.grand_total ?? 0),
  status: r.status === "final" ? "final" : "draft",
  createdByEmail: r.created_by_email ?? "",
  updatedAt: r.updated_at,
});

export async function listGang(): Promise<GangSave[]> {
  const { data, error } = await db.from("gang_layouts").select("*").order("updated_at", { ascending: false });
  if (error) throw error;
  return (data as Row[]).map(toSave);
}

export async function saveGang(input: { id?: string; data: GangState; grandTotal: number; status: "draft" | "final" }): Promise<string> {
  const payload = {
    name: input.data.name,
    customer: input.data.customer,
    data: input.data,
    grand_total: input.grandTotal,
    status: input.status,
  };
  if (input.id) {
    const { error } = await db.from("gang_layouts").update(payload).eq("id", input.id);
    if (!error) return input.id;
    // not own row (e.g. owner viewing designer's) → save a copy
  }
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("not signed in");
  const { data, error } = await db.from("gang_layouts").insert({ ...payload, user_id: u.user.id }).select("id").single();
  if (error) throw error;
  return data.id as string;
}

export async function deleteGang(id: string) {
  const { error } = await db.from("gang_layouts").delete().eq("id", id);
  if (error) throw error;
}
