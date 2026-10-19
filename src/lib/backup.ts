import JSZip from "jszip";
import { supabase } from "@/integrations/supabase/client";

/** Owner backup: notes, staff books, orders and cash memos (trash rows included).
 *  Parents come before children so restore keeps links intact. */
export const BACKUP_TABLES = [
  "note_groups", "note_folders", "notes",
  "parties", "party_notes", "party_bills",
  "shop_orders", "shop_tasks", "order_payments",
  "custom_quotations", "job_quotations",
] as const;
type T = typeof BACKUP_TABLES[number];
export type Backup = { app: "pressforma"; version: 1; created_at: string; tables: Partial<Record<T, Record<string, unknown>[]>> };

const db = supabase as unknown as { from: (t: string) => any };

export function toCsv(rows: Record<string, unknown>[]): string {
  const cols = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
  const cell = (v: unknown) => {
    const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "\uFEFF" + [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n");
}

export async function buildBackup(userId: string): Promise<{ blob: Blob; name: string; count: number }> {
  const out: Backup = { app: "pressforma", version: 1, created_at: new Date().toISOString(), tables: {} };
  let count = 0;
  for (const t of BACKUP_TABLES) {
    const rows: Record<string, unknown>[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from(t).select("*").eq("user_id", userId).range(from, from + 999);
      if (error) throw error;
      rows.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
    out.tables[t] = rows; count += rows.length;
  }
  const day = new Date().toISOString().slice(0, 10);
  const zip = new JSZip();
  zip.file(`pressforma-backup-${day}.json`, JSON.stringify(out));
  for (const t of BACKUP_TABLES) if (out.tables[t]?.length) zip.file(`csv/${t}.csv`, toCsv(out.tables[t]!));
  zip.file("README.txt", "PressForma backup.\nThe .json file restores your work (My Account > Restore from backup).\nThe csv folder opens in Excel for reading.\nPhotos, videos and audio are not inside; only their list.\n");
  return { blob: await zip.generateAsync({ type: "blob" }), name: `pressforma-backup-${day}.zip`, count };
}

/** Reads a .zip or .json backup file. */
export async function readBackup(file: File): Promise<Backup> {
  let text: string;
  if (/\.zip$/i.test(file.name)) {
    const zip = await JSZip.loadAsync(file);
    const j = Object.values(zip.files).find((f) => /\.json$/i.test(f.name));
    if (!j) throw new Error("no-json");
    text = await j.async("string");
  } else text = await file.text();
  const b = JSON.parse(text) as Backup;
  if (b?.app !== "pressforma" || !b.tables) throw new Error("bad-file");
  return b;
}

/** Adds only missing rows (same id is skipped); every row becomes the current user's. */
export async function restoreBackup(b: Backup, userId: string): Promise<number> {
  let added = 0;
  for (const t of BACKUP_TABLES) {
    const rows = (b.tables[t] ?? []).map((r) => ({ ...r, user_id: userId }));
    for (let i = 0; i < rows.length; i += 200) {
      const part = rows.slice(i, i + 200);
      const { data, error } = await db.from(t).upsert(part, { onConflict: "id", ignoreDuplicates: true }).select("id");
      if (error) throw error;
      added += data?.length ?? 0;
    }
  }
  return added;
}
