import { supabase } from "@/integrations/supabase/client";

export type Usage = { files: { bucket: string; count: number; bytes: number }[]; rows: { table: string; count: number; bytes: number }[]; trash_bytes: number };

/** Human size in English digits: 0 B, 512 B, 1.5 KB, 2.25 MB, 1.1 GB. */
export function formatBytes(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let i = 0, v = n;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${i === 0 ? v : Math.round(v * 100) / 100} ${units[i]}`;
}

/** Own usage, or any member's usage for an admin (checked on the server). */
export async function getUsage(userId?: string): Promise<Usage> {
  const { data, error } = await supabase.rpc("storage_usage", userId ? { p_user: userId } : {});
  if (error) throw error;
  const u = data as unknown as Usage;
  return { files: (u.files ?? []).map((f) => ({ ...f, count: Number(f.count), bytes: Number(f.bytes) })), rows: (u.rows ?? []).map((r) => ({ ...r, count: Number(r.count), bytes: Number(r.bytes) })), trash_bytes: Number(u.trash_bytes ?? 0) };
}

export type UsageGroup = { key: string; bn: string; en: string; hint?: string; bytes: number; count: number };
const ROW_GROUPS: Record<string, string> = {
  job_quotations: "work", custom_quotations: "work", gang_layouts: "work", magazine_plans: "work", digital_jobs: "work",
  shop_orders: "orders", order_payments: "orders", parties: "orders", party_bills: "orders", party_notes: "orders", shop_tasks: "orders",
  notes: "notes", note_folders: "notes", note_groups: "notes",
  quick_tasks: "other", user_settings: "other",
};
/** Groups usage into shop-friendly parts; voice files are their own part, every other file counts as photos. */
export function groupUsage(u: Usage): { groups: UsageGroup[]; total: number } {
  const g: Record<string, UsageGroup> = {
    photos: { key: "photos", bn: "ছবি", en: "Photos", hint: "নোট, অর্ডার, কর্মচারীর খাতা ও টাকার রশিদের ছবি", bytes: 0, count: 0 },
    audio: { key: "audio", bn: "ভয়েস নোট", en: "Voice notes", hint: "নোটে রেকর্ড করা কথা", bytes: 0, count: 0 },
    video: { key: 'video', bn: 'ভিডিও', en: 'Videos', hint: 'নোট ও অর্ডারের ভিডিও', bytes: 0, count: 0 },
    work: { key: "work", bn: "সেভ করা হিসাব ও বিল", en: "Saved work & bills", hint: "জব, অটো লেআউট, ম্যাগাজিন, ডায়েরি, ডিজিটাল, লেজার ও বিল / ক্যাশ মেমো", bytes: 0, count: 0 },
    orders: { key: "orders", bn: "অর্ডার ও কর্মচারীর খাতা", en: "Orders & ledgers", hint: "অর্ডার, কর্মচারী, দিনের নোট ও টাকার লেনদেন", bytes: 0, count: 0 },
    notes: { key: "notes", bn: "নোটের লেখা", en: "Note text", hint: "নোটের ফোল্ডার, গ্রুপ ও লেখা", bytes: 0, count: 0 },
    other: { key: "other", bn: "কুইক কাজ ও সেটিং", en: "Quick tasks & settings", hint: "কুইক কাজের তালিকা আর আপনার সেটিং / নিজের দাম", bytes: 0, count: 0 },
  };
  for (const f of u.files) { const k = f.bucket === "note-audio" ? "audio" : f.bucket === "work-videos" ? "video" : "photos"; g[k].bytes += f.bytes; g[k].count += f.count; }
  for (const r of u.rows) { const k = ROW_GROUPS[r.table]; if (k) { g[k].bytes += r.bytes; g[k].count += r.count; } }
  const groups = Object.values(g);
  return { groups, total: groups.reduce((a, x) => a + x.bytes, 0) };
}
