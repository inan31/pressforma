import JSZip from "jszip";
import { supabase } from "@/integrations/supabase/client";
import { adminCall, adminFetchMedia } from "@/lib/admin";
import {
  ALL_SECTIONS, SECTION_FOLDER, SECTION_TABLES, tablesFor, safeName, uniqueNamer, live, ext, kindWord,
  folderText, orderText, partyText, memoText, imageRef, noteImageRef, noteAudioRef, crlf,
  zipExt, RESTORE_FILE, README_FILE, README_TEXT, rewritePaths, type MediaEntry,
  type MediaRef, type Row, type Section,
} from "@/lib/backupText";

export type { Section } from "@/lib/backupText";
/** Every table that a full backup can restore (parents before children). */
export const BACKUP_TABLES = tablesFor(ALL_SECTIONS);
export type Backup = { app: "pressforma"; version: 1 | 2 | 3; created_at: string; tables: Record<string, Row[]>; media?: MediaEntry[]; meta?: { email?: string; user_id?: string }; zip?: JSZip };
export type Progress = (text: string) => void;
/** Loads rows and turns private file paths into downloadable links. */
export type Source = { rows: (tables: string[]) => Promise<Record<string, Row[]>>; links?: (refs: MediaRef[]) => Promise<Record<string, string>>; download?: (ref: MediaRef) => Promise<Blob> };

const db = supabase as unknown as { from: (t: string) => any; storage: any };
const key = (r: MediaRef) => `${r.bucket}|${r.path}`;

export const ownSource = (userId: string): Source => ({
  rows: async (tables) => {
    const out: Record<string, Row[]> = {};
    for (const t of tables) {
      const rows: Row[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await db.from(t).select("*").eq("user_id", userId).range(from, from + 999);
        if (error) throw error;
        rows.push(...(data ?? []));
        if (!data || data.length < 1000) break;
      }
      out[t] = rows;
    }
    return out;
  },
  links: async (refs) => {
    const out: Record<string, string> = {};
    const by = new Map<string, string[]>();
    refs.forEach((r) => by.set(r.bucket, [...(by.get(r.bucket) ?? []), r.path]));
    for (const [bucket, paths] of by) for (let i = 0; i < paths.length; i += 100) {
      const { data } = await db.storage.from(bucket).createSignedUrls(paths.slice(i, i + 100), 3600);
      (data ?? []).forEach((x: Row) => { if (x.signedUrl) out[`${bucket}|${x.path}`] = x.signedUrl; });
    }
    return out;
  },
});

export const adminSource = (userId: string): Source => ({
  rows: async (tables) => (await adminCall<{ tables: Record<string, Row[]> }>("backup-data", { id: userId, tables })).tables,
  download: (ref) => adminFetchMedia(userId, ref.bucket, ref.path),
});

type Job = { ref: MediaRef; to: string; photo: boolean };

/** Turns webp/png/heic photos into JPEG so any phone gallery opens them. */
async function asJpeg(b: Blob): Promise<Blob> {
  if (b.type === "image/jpeg" || !b.type.startsWith("image/")) return b;
  try {
    const bmp = await createImageBitmap(b);
    const c = document.createElement("canvas"); c.width = bmp.width; c.height = bmp.height;
    const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0);
    return await new Promise<Blob>((r) => c.toBlob((x) => r(x ?? b), "image/jpeg", 0.92));
  } catch { return b; }
}

/** Adds one person's folders into `root` of the zip. Trash rows are left out. */
export async function addPerson(zip: JSZip, root: string, src: Source, sections: Section[], progress: Progress = () => {}): Promise<{ count: number; missing: string[] }> {
  progress("তথ্য আনা হচ্ছে...");
  const raw = await src.rows(tablesFor(sections));
  const t = (n: string) => (raw[n] ?? []).filter(live);
  const files: Job[] = [];
  let count = 0;
  const base = root ? `${root}/` : "";
  const mediaNames = (folder: string, refs: { ref: MediaRef; audio?: boolean }[], start = 1) => refs.map((x, i) => {
    const name = `${kindWord(x.ref.path, x.audio)}-${start + i}.${zipExt(x.ref.path, x.audio)}`;
    files.push({ ref: x.ref, to: `${folder}/${name}`, photo: !x.audio && zipExt(x.ref.path) === "jpg" });
    return name;
  });

  if (sections.includes("notes")) {
    const dir = `${base}${SECTION_FOLDER.notes}`, nm = uniqueNamer();
    for (const f of t("note_folders")) {
      const folder = `${dir}/${nm(safeName(f.title, "নোট"))}`;
      const notes = t("notes").filter((n) => n.folder_id === f.id).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
      let k = 1;
      const withFiles = notes.map((n) => {
        const refs = [...(n.image_path ? [{ ref: noteImageRef(n.image_path) }] : []), ...(n.audio_path ? [{ ref: noteAudioRef(n.audio_path), audio: true }] : [])];
        const names = mediaNames(folder, refs, k); k += refs.length;
        return { ...n, __files: names };
      });
      zipText(zip, `${folder}/নোট.txt`, folderText(f, withFiles)); count += 1 + notes.length;
    }
  }
  if (sections.includes("orders")) {
    const dir = `${base}${SECTION_FOLDER.orders}`, nm = uniqueNamer();
    for (const o of t("shop_orders")) {
      const folder = `${dir}/${nm(safeName([o.customer, o.title].filter(Boolean).join(" - "), "অর্ডার"))}`;
      const imgs = [...(o.images ?? []), ...((o.items ?? []) as Row[]).flatMap((i) => i.images ?? [])];
      const names = mediaNames(folder, imgs.map((p: string) => ({ ref: imageRef(p) })));
      zipText(zip, `${folder}/অর্ডার.txt`, orderText(o, t("shop_tasks").filter((x) => x.order_id === o.id), t("order_payments").filter((x) => x.order_id === o.id), names));
      count++;
    }
    const loose = t("shop_tasks").filter((x) => !x.order_id), pays = t("order_payments").filter((x) => !x.order_id);
    if (loose.length || pays.length) zipText(zip, `${dir}/অন্যান্য হিসাব.txt`, orderText({ title: "অর্ডার ছাড়া কাজ ও টাকা" }, loose, pays, []));
  }
  if (sections.includes("staff")) {
    const dir = `${base}${SECTION_FOLDER.staff}`, nm = uniqueNamer();
    for (const p of t("parties")) {
      const folder = `${dir}/${nm(safeName(p.name, "নাম নেই"))}`;
      const prof = mediaNames(folder, (p.images ?? []).map((x: string) => ({ ref: imageRef(x) })));
      let k = prof.length + 1;
      const notes = t("party_notes").filter((n) => n.party_id === p.id).map((n) => { const names = mediaNames(folder, (n.images ?? []).map((x: string) => ({ ref: imageRef(x) })), k); k += names.length; return { ...n, __files: names }; });
      zipText(zip, `${folder}/খাতা.txt`, partyText(p, notes, t("party_bills").filter((b) => b.party_id === p.id), prof));
      count++;
    }
  }
  if (sections.includes("memos")) {
    const dir = `${base}${SECTION_FOLDER.memos}`, nm = uniqueNamer();
    for (const q of t("custom_quotations")) { zipText(zip, `${dir}/${nm(safeName(`মেমো ${q.number || ""} - ${q.client_name || ""}`))}.txt`, memoText(q)); count++; }
  }

  const missing: string[] = [];
  if (files.length) {
    progress(src.download ? "ছবি/ভিডিও নামানো হচ্ছে..." : "ছবি/ভিডিওর লিংক আনা হচ্ছে...");
    const links = src.download ? {} : await (src.links ? src.links(files.map((f) => f.ref)) : Promise.resolve({} as Record<string, string>));
    let done = 0;
    const queue = [...files];
    const worker = async () => {
      for (let f = queue.shift(); f; f = queue.shift()) {
        try {
          const b = src.download
            ? await src.download(f.ref)
            : await (async () => { const url = links[key(f.ref)]; if (!url) throw 0; const r = await fetch(url); if (!r.ok) throw 0; return await r.blob(); })();
          zip.file(f.to, f.photo ? await asJpeg(b) : b);
        }
        catch { missing.push(f.to); }
        progress(`ছবি/ভিডিও ${++done}/${files.length}`);
      }
    };
    await Promise.all([1, 2, 3, 4].map(worker));
  }
  if (missing.length) zipText(zip, `${base}যে ফাইল আসেনি.txt`, crlf(missing.join("\n")));
  const lost = new Set(missing);
  const owner = Object.values(raw).flat().find((r) => r?.user_id)?.user_id;
  const restore: Backup = { app: "pressforma", version: 3, created_at: new Date().toISOString(), tables: {}, meta: { email: root.split("/")[0] || undefined, user_id: owner },
    media: files.filter((f) => !lost.has(f.to)).map((f) => ({ bucket: f.ref.bucket, path: f.ref.path, zip: f.to })) };
  for (const n of tablesFor(sections)) restore.tables[n] = raw[n] ?? [];
  zip.file(`${base}${RESTORE_FILE}`, JSON.stringify(restore));
  zip.file(`${base}${README_FILE}`, README_TEXT);
  return { count, missing };
}
function zipText(zip: JSZip, path: string, text: string) { zip.file(path, text); }

const day = () => new Date().toISOString().slice(0, 10);
/** One person, one or more sections → zip blob. */
export async function buildBackup(src: Source, sections: Section[], who: string, progress?: Progress) {
  const zip = new JSZip();
  const root = `${safeName(who, "PressForma")} - ${day()}`;
  const r = await addPerson(zip, root, src, sections, progress);
  progress?.("ZIP বানানো হচ্ছে...");
  const label = sections.length === 1 ? ` ${SECTION_FOLDER[sections[0]]}` : "";
  return { blob: await zip.generateAsync({ type: "blob" }), name: `${root}${label}.zip`, ...r };
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/** Reads a new or old .zip / .json backup (several json files in an admin zip are merged). */
export async function readBackup(file: File): Promise<Backup> {
  const texts: string[] = [];
  let zipRef: JSZip | undefined;
  if (/\.zip$/i.test(file.name)) {
    const zip = zipRef = await JSZip.loadAsync(file);
    for (const f of Object.values(zip.files)) if (!f.dir && /\.json$/i.test(f.name)) texts.push(await f.async("string"));
    if (!texts.length) throw new Error("no-json");
  } else texts.push(await file.text());
  const merged: Backup = { app: "pressforma", version: 3, created_at: "", tables: {}, media: [], zip: zipRef };
  for (const s of texts) {
    const b = JSON.parse(s) as Backup;
    if (b?.app !== "pressforma" || !b.tables) continue;
    for (const [k, v] of Object.entries(b.tables)) merged.tables[k] = [...(merged.tables[k] ?? []), ...(v ?? [])];
    merged.media!.push(...(b.media ?? []));
  }
  if (!Object.keys(merged.tables).length) throw new Error("bad-file");
  return merged;
}

/** Adds only missing rows (same id is skipped); every row becomes the current user's. */
export async function restoreBackup(b: Backup, userId: string, progress: Progress = () => {}): Promise<number> {
  let added = 0;
  // Photos/videos/audio inside the ZIP are uploaded again into this account, then rows point to them.
  const map = new Map<string, string>();
  const media = (b.media ?? []).filter((m) => !m.path.startsWith(`${userId}/`));
  let i = 0;
  for (const m of media) {
    progress(`ছবি/ভিডিও ফেরত ${++i}/${media.length}`);
    const f = b.zip?.file(m.zip); if (!f) continue;
    const blob = await f.async("blob");
    const name = m.path.split("/").pop()!.replace(/\.(webp|png|heic|jpeg)$/i, "") + (m.zip.match(/\.[a-z0-9]+$/i)?.[0] ?? "");
    const to = `${userId}/restored/${name}`;
    const type = /\.jpg$/i.test(to) ? "image/jpeg" : /\.mp4$/i.test(to) ? "video/mp4" : blob.type || undefined;
    const { error } = await db.storage.from(m.bucket).upload(to, blob, { upsert: true, contentType: type });
    if (!error) map.set(m.path, to);
  }
  // Old backups also carried job_quotations; they still restore.
  for (const t of [...BACKUP_TABLES, "job_quotations"]) {
    const rows = (b.tables[t] ?? []).map((r) => rewritePaths({ ...r, user_id: userId }, map));
    for (let i = 0; i < rows.length; i += 200) {
      const { data, error } = await db.from(t).upsert(rows.slice(i, i + 200), { onConflict: "id", ignoreDuplicates: true }).select("id");
      if (error) throw error;
      added += data?.length ?? 0;
    }
  }
  return added;
}
export { SECTION_TABLES };
