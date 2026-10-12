// Cloud saves for magazine/book calculations (same owner/designer rules as job quotations).
import { supabase } from "@/integrations/supabase/client";
import { trashAction } from "@/lib/recycleBin";

export type MagSave = {
  id: string;
  name: string;
  data: unknown;
  grandTotal: number;
  status: "draft" | "final";
  createdByEmail: string;
  updatedAt: string;
};

// Table is new; the generated types may lag behind, so use a loose client.
const db = supabase as unknown as { from: (t: string) => any };

type Row = {
  id: string; name: string | null; data: unknown;
  grand_total: number | string | null; status: string | null; created_by_email: string | null; updated_at: string;
};

const toSave = (r: Row): MagSave => ({
  id: r.id,
  name: r.name ?? "",
  data: r.data,
  grandTotal: Number(r.grand_total ?? 0),
  status: r.status === "final" ? "final" : "draft",
  createdByEmail: r.created_by_email ?? "",
  updatedAt: r.updated_at,
});

export async function listMag(): Promise<MagSave[]> {
  const { data, error } = await db.from("magazine_plans").select("*").is("deleted_at", null).order("updated_at", { ascending: false });
  if (error) throw error;
  return (data as Row[]).map(toSave);
}

export async function saveMag(input: { id?: string; name: string; data: unknown; grandTotal: number; status: "draft" | "final" }): Promise<string> {
  const payload = { name: input.name, data: input.data, grand_total: input.grandTotal, status: input.status };
  if (input.id) {
    const { data, error } = await db.from("magazine_plans").update(payload).eq("id", input.id).is("deleted_at", null).select("id").maybeSingle();
    if (!error && data) return input.id;
    // not own row → save a copy
  }
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("not signed in");
  const { data, error } = await db.from("magazine_plans").insert({ ...payload, user_id: u.user.id }).select("id").single();
  if (error) throw error;
  return data.id as string;
}

export async function deleteMag(id: string) {
  await trashAction("magazine", "trash", id);
}
