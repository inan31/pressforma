// Custom quotations — stored in the cloud against the signed-in user.
import { supabase } from "@/integrations/supabase/client";
import { trashAction } from "@/lib/recycleBin";
import type { QuotationData } from "./index";
import { quotationTotals } from "./index";

const LEGACY_KEY = "pf.quotations.v1";
const MIGRATED_KEY = "pf.quotations.migrated.v1";

export type QuoteStage = "draft" | "final";

export type SavedQuotation = {
  id: string;
  data: QuotationData;
  grandTotal: number;
  /** Draft = still being worked on, Final = confirmed quotation. */
  status: QuoteStage;
  createdByEmail: string;
  createdAt: string;
  updatedAt: string;
};

type Row = {
  id: string;
  data: unknown;
  grand_total: number | string | null;
  status: string | null;
  created_by_email: string | null;
  created_at: string;
  updated_at: string;
};

function toSaved(r: Row): SavedQuotation {
  return {
    id: r.id,
    data: r.data as QuotationData,
    grandTotal: Number(r.grand_total ?? 0),
    status: r.status === "final" ? "final" : "draft",
    createdByEmail: r.created_by_email ?? "",
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function payloadFrom(data: QuotationData, status: QuoteStage, userId: string) {
  return {
    user_id: userId,
    number: data.number ?? "",
    client_name: data.client?.name ?? "",
    client_company: data.client?.company ?? "",
    client_phone: data.client?.phone ?? "",
    data: data as unknown as never,
    grand_total: quotationTotals(data).grand,
    status,
  };
}

async function requireUserId(): Promise<string> {
  const { data } = await supabase.auth.getUser();
  const id = data.user?.id;
  if (!id) throw new Error("Not signed in");
  return id;
}

/** One-time lift of old phone-stored quotations into the account. */
async function migrateLegacyOnce(userId: string) {
  if (typeof window === "undefined") return;
  if (localStorage.getItem(MIGRATED_KEY)) return;
  let legacy: Array<{ data: QuotationData; status?: QuoteStage }> = [];
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    legacy = raw ? JSON.parse(raw) : [];
  } catch {
    legacy = [];
  }
  localStorage.setItem(MIGRATED_KEY, "1");
  if (!Array.isArray(legacy) || legacy.length === 0) return;
  const rows = legacy
    .filter((it) => it && it.data)
    .map((it) => payloadFrom(it.data, it.status === "final" ? "final" : "draft", userId));
  if (rows.length) await supabase.from("custom_quotations").insert(rows);
}

export async function listQuotations(
  query?: string,
  status?: QuoteStage | "all",
): Promise<SavedQuotation[]> {
  const userId = await requireUserId();
  await migrateLegacyOnce(userId);

  let req = supabase
    .from("custom_quotations")
    .select("*").is("deleted_at", null)
    .order("updated_at", { ascending: false });

  if (status && status !== "all") req = req.eq("status", status);

  const q = (query ?? "").trim();
  if (q) {
    req = req.or(
      `number.ilike.%${q}%,client_name.ilike.%${q}%,client_company.ilike.%${q}%,client_phone.ilike.%${q}%`,
    );
  }

  const { data, error } = await req;
  if (error) throw error;
  return (data as Row[]).map(toSaved);
}

export async function loadQuotation(id: string): Promise<SavedQuotation | null> {
  const { data, error } = await supabase
    .from("custom_quotations")
    .select("*").is("deleted_at", null)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? toSaved(data as Row) : null;
}

export async function saveQuotation(
  data: QuotationData,
  existingId?: string,
  status: QuoteStage = "draft",
): Promise<SavedQuotation> {
  const userId = await requireUserId();
  const payload = payloadFrom(data, status, userId);

  if (existingId) {
    const { data: updated, error } = await supabase
      .from("custom_quotations")
      .update(payload)
      .eq("id", existingId).is("deleted_at", null)
      .select()
      .maybeSingle();
    if (error) throw error;
    if (updated) return toSaved(updated as Row);
  }

  const { data: created, error } = await supabase
    .from("custom_quotations")
    .insert(payload)
    .select()
    .single();
  if (error) throw error;
  return toSaved(created as Row);
}

export async function deleteQuotation(id: string): Promise<boolean> {
  await trashAction("custom", "trash", id);
  return true;
}
