/** Pure helpers that turn saved rows into Notepad-readable text and safe ZIP paths. */
export type Row = Record<string, any>;
export type Section = "notes" | "orders" | "staff" | "memos";
export const SECTION_FOLDER: Record<Section, string> = { notes: "নোট", orders: "অর্ডারের খাতা", staff: "কর্মচারীর খাতা", memos: "ক্যাশ মেমো" };
/** Tables per section; layout calculations (job/gang/magazine/digital/laser) are never backed up. */
export const SECTION_TABLES: Record<Section, string[]> = {
  notes: ["note_groups", "note_folders", "notes"],
  staff: ["parties", "party_notes", "party_bills"],
  orders: ["shop_orders", "shop_tasks", "order_payments"],
  memos: ["custom_quotations"],
};
export const ALL_SECTIONS: Section[] = ["notes", "orders", "staff", "memos"];
export const tablesFor = (s: Section[]) => s.flatMap((x) => SECTION_TABLES[x]);

/** Removes characters Windows/phones refuse in file names. */
export function safeName(s: unknown, fallback = "নাম নেই"): string {
  const t = String(s ?? "").replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().replace(/[. ]+$/, "").slice(0, 60);
  return t || fallback;
}
/** Gives each name once inside a folder: X, X-2, X-3. */
export function uniqueNamer() {
  const used = new Map<string, number>();
  return (name: string) => { const k = name.toLowerCase(); const n = (used.get(k) ?? 0) + 1; used.set(k, n); return n === 1 ? name : `${name}-${n}`; };
}
const d = (v: unknown) => (v ? String(v).slice(0, 10) : "—");
const dt = (v: unknown) => (v ? new Date(String(v)).toLocaleString("en-GB") : "—");
const line = "──────────────────────────────";
const live = (r: Row) => !r.deleted_at;
const phones = (r: Row) => {
  const list = Array.isArray(r.phones) ? r.phones.map((p: Row) => `${p.label ? p.label + ": " : ""}${p.number}`).filter(Boolean) : [];
  return list.length ? list.join(", ") : r.phone || "—";
};
export const crlf = (s: string) => "\uFEFF" + s.replace(/\r?\n/g, "\r\n");

export function folderText(f: Row, notes: Row[]): string {
  const out = [`নোটের ফাইল: ${f.title || "—"}`, f.subtitle ? `বিবরণ: ${f.subtitle}` : "", `গ্রুপ: ${f.group_label || "—"}`, `তৈরি: ${dt(f.created_at)}   শেষ বদল: ${dt(f.updated_at)}`, line].filter(Boolean);
  notes.forEach((n, i) => {
    out.push(`${i + 1}. ${dt(n.created_at)}  (${n.kind === "audio" ? "অডিও" : n.kind === "image" ? "ছবি" : "লেখা"})`);
    if (n.body) out.push(String(n.body));
    if (n.__files?.length) out.push(`ফাইল: ${n.__files.join(", ")}`);
    out.push("");
  });
  if (!notes.length) out.push("কোনো নোট নেই");
  return crlf(out.join("\n"));
}

export function orderText(o: Row, tasks: Row[], pays: Row[], files: string[]): string {
  const out = [`অর্ডার: ${o.title || "—"}`, `কাস্টমার: ${o.customer || "—"}`, `ফোন: ${phones(o)}`, `অবস্থা: ${o.status || "—"}`, `দাম: ${o.price ?? 0}`, `কনফার্ম: ${d(o.confirmed_on)}   ডেলিভারি: ${d(o.due_date)}`, `তৈরি: ${dt(o.created_at)}`];
  if (o.note) out.push("", "নোট:", o.note);
  const items: Row[] = Array.isArray(o.items) ? o.items : [];
  if (items.length) {
    out.push("", line, "কাজের তালিকা:");
    items.forEach((it, i) => {
      out.push(`${i + 1}. ${it.name || "কাজ"}`);
      if (it.note) out.push(`   নোট: ${it.note}`);
      (it.steps ?? []).forEach((s: Row) => out.push(`   [${s.done ? "✓" : " "}] ${s.name}`));
    });
  }
  if (tasks.length) { out.push("", line, "কাজের তাগাদা:"); tasks.forEach((t) => out.push(`[${t.done ? "✓" : " "}] ${t.title}  ${d(t.due_date)}`)); }
  if (pays.length) { out.push("", line, "টাকার হিসাব:"); pays.forEach((p) => out.push(`${d(p.paid_on)}  ${p.direction === "out" ? "দিলাম" : "পেলাম"} ${p.amount}  ${p.party || ""} ${p.purpose || ""} ${p.details || ""}`.trim())); }
  if (files.length) out.push("", `ছবি/ভিডিও: ${files.join(", ")}`);
  return crlf(out.join("\n"));
}

export function partyText(p: Row, notes: Row[], bills: Row[], files: string[]): string {
  const out = [`নাম: ${p.name || "—"}`, `ধরন: ${p.kind || "—"}   কাজ: ${p.role || "—"}`, `ফোন: ${phones(p)}`, `গ্রুপ: ${p.group_label || "—"}`, `তৈরি: ${dt(p.created_at)}`];
  if (p.note) out.push("", "নোট:", p.note);
  if (files.length) out.push("", `প্রোফাইলের ছবি: ${files.join(", ")}`);
  out.push("", line, "তারিখ অনুযায়ী খাতা:");
  const sorted = [...notes].sort((a, b) => String(a.on_date).localeCompare(String(b.on_date)) || String(a.at_time).localeCompare(String(b.at_time)));
  sorted.forEach((n, i) => {
    out.push(`${i + 1}. ${d(n.on_date)} ${n.at_time || ""}`.trim());
    if (n.details) out.push(String(n.details));
    if (n.__files?.length) out.push(`ছবি: ${n.__files.join(", ")}`);
    out.push("");
  });
  if (!notes.length) out.push("কোনো লেখা নেই");
  if (bills.length) { out.push(line, "বিল:"); bills.forEach((b) => out.push(`${d(b.billed_on)}  ${b.step || ""}  ${b.amount}  ${b.note || ""}`.trim())); }
  return crlf(out.join("\n"));
}

export function memoText(q: Row): string {
  const data: Row = q.data ?? {};
  const out = [`ক্যাশ মেমো নম্বর: ${q.number || "—"}`, `তারিখ: ${d(data.date || q.created_at)}`, `কাস্টমার: ${q.client_name || "—"}`, `প্রতিষ্ঠান: ${q.client_company || "—"}`, `ফোন: ${q.client_phone || "—"}`, `অবস্থা: ${q.status || "—"}`, line];
  const lines: Row[] = Array.isArray(data.lines) ? data.lines : [];
  lines.forEach((l, i) => {
    const total = l.total ?? Number(l.qty || 0) * Number(l.unitPrice || 0);
    out.push(`${i + 1}. ${l.description || "—"}${l.weight ? ` (${l.weight})` : ""}`, `   পরিমাণ ${l.qty ?? 0} × দর ${l.unitPrice ?? 0} = ${total}`);
  });
  out.push(line, `মোট: ${q.grand_total ?? 0}`);
  if (data.notes || data.note) out.push("", "নোট:", String(data.notes || data.note));
  return crlf(out.join("\n"));
}

export type MediaRef = { bucket: string; path: string };
const isVideo = (p: string) => /\.mp4$/i.test(p);
export const imageRef = (path: string): MediaRef => ({ bucket: isVideo(path) ? "work-videos" : "order-files", path });
export const noteImageRef = (path: string): MediaRef => ({ bucket: isVideo(path) ? "work-videos" : "note-images", path });
export const noteAudioRef = (path: string): MediaRef => ({ bucket: "note-audio", path });
export const ext = (path: string, fb = "jpg") => (path.match(/\.([a-z0-9]{2,5})$/i)?.[1] ?? fb).toLowerCase();
export const kindWord = (path: string, audio = false) => (audio ? "অডিও" : isVideo(path) ? "ভিডিও" : "ছবি");
/** Extension written into the ZIP: every still photo becomes .jpg so phone galleries open it. */
export const zipExt = (path: string, audio = false) => (audio ? ext(path, "webm") : isVideo(path) ? ext(path, "mp4") : "jpg");
export const RESTORE_FILE = "ফেরত-আনার-ফাইল (মুছবেন না).json";
export const README_FILE = "পড়ুন - ব্যাকআপ কীভাবে কাজ করে.txt";
export const README_TEXT = crlf([
  "PressForma ব্যাকআপ",
  "",
  "• ফোল্ডারের .txt ফাইল আর ছবি/ভিডিও/অডিও শুধু চোখে দেখার জন্য।",
  `• "${RESTORE_FILE}" হলো আসল ব্যাকআপ। এটা মুছবেন না, নাম বদলাবেন না।`,
  "• ফেরত আনতে: অ্যাপ → আমার অ্যাকাউন্ট → ব্যাকআপ → \"ব্যাকআপ থেকে ফেরত আনুন\" → পুরো ZIP ফাইলটা দিন (খুলবেন না)।",
  "• ZIP দিলে লেখার সাথে ছবি, ভিডিও, অডিও-ও ফেরত আসে। আগে থেকে থাকা জিনিস দুইবার যোগ হয় না।",
  "",
  "For developers: the JSON holds every table row (tables{}), version 3, plus media[] mapping each",
  "original storage {bucket,path} to the file inside this ZIP. See RECOVERY.md in the source code.",
].join("\n"));
export type MediaEntry = { bucket: string; path: string; zip: string };
/** Replaces every old storage path in a row (strings, arrays, nested items) with its restored path. */
export function rewritePaths<T>(row: T, map: Map<string, string>): T {
  if (!map.size) return row;
  const walk = (v: any): any => typeof v === "string" ? (map.get(v) ?? v) : Array.isArray(v) ? v.map(walk) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v;
  return walk(row);
}
export { live };
