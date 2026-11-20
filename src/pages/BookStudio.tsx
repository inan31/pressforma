import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { toCanvas, getFontEmbedCSS } from "html-to-image";
import { jsPDF } from "jspdf";
import coverBg from "@/assets/book-cover-v4.jpg";
import cashIcon from "@/assets/cash-dollar-icon.png";
import frame from "@/assets/book-inner-frame-v2.jpg";
import { Monitor, Printer, Layers, Scissors, BookOpen, User, Users, LayoutGrid, ShieldCheck, Heart } from "lucide-react";
import { BOOK_CHAPTERS as BN_CHAPTERS, type Block } from "@/lib/book/content";
import { BOOK_CHAPTERS_EN } from "@/lib/book/content.en";
import { BOOK_CHAPTERS_HI } from "@/lib/book/content.hi";
import { BOOK_CHAPTERS_UR } from "@/lib/book/content.ur";
import "./book-studio.css";
import { supabase } from "@/integrations/supabase/client";

// Read pointers as text so a temporarily incomplete upload cannot blank the book.
const IMGS: Record<string, string> = {};
const imagePointers = import.meta.glob("@/assets/book/*.asset.json", { eager: true, query: "?raw", import: "default" }) as Record<string, string>;
for (const [path, raw] of Object.entries(imagePointers)) {
  const name = path.split("/").pop()?.split(".")[0];
  if (!name) continue;
  try {
    const pointer: unknown = JSON.parse(raw);
    if (pointer && typeof pointer === "object" && "url" in pointer && typeof pointer.url === "string" && pointer.url.trim()) {
      IMGS[name] = pointer.url;
    }
  } catch {
    console.warn(`Book image pointer is incomplete: ${name}`);
  }
}

const ICONS = [
  { I: Monitor, t: "Pre-Press & Design" },
  { I: LayoutGrid, t: "Layout & Imposition" },
  { I: Printer, t: "Offset Printing" },
  { I: Scissors, t: "Cutting" },
  { I: Layers, t: "Finishing & Binding" },
];
const ICON_HI: Record<string, string> = { "Pre-Press & Design": "प्रीप्रेस और डिज़ाइन", "Layout & Imposition": "लेआउट और इम्पोज़िशन", "Offset Printing": "ऑफसेट प्रिंटिंग", Cutting: "कटिंग", "Finishing & Binding": "फिनिशिंग और बाइंडिंग" };
let BOOK_CHAPTERS = BN_CHAPTERS;
let EN = false;
let HI = false;
let UR = false;
// Hindi edition reuses the English layout; fixed labels map English -> Hindi here.
const HI_UI: Record<string, string> = { "Loading…": "लोड हो रहा है…", Figure: "चित्र", Chapter: "अध्याय", "Done editing": "एडिट पूरा", "Edit text": "लेख बदलें", "Save backup": "बैकअप सेव करें", "Load backup": "बैकअप लोड करें", "Reset all": "सब रीसेट", "High Quality PDF": "हाई क्वालिटी PDF", "Small PDF (mobile)": "छोटा PDF (मोबाइल)", Author: "लेखक" };
const UR_UI: Record<string, string> = { "Loading…": "لوڈ ہو رہا ہے…", Figure: "تصویر", Chapter: "باب", "Done editing": "تبدیلی مکمل", "Edit text": "تحریر بدلیں", "Save backup": "بیک اپ محفوظ کریں", "Load backup": "بیک اپ لوڈ کریں", "Reset all": "سب ری سیٹ", "High Quality PDF": "ہائی کوالٹی PDF", "Small PDF (mobile)": "چھوٹا PDF (موبائل)", Author: "مصنف" };
const ICON_UR: Record<string, string> = { "Pre-Press & Design": "پری پریس اور ڈیزائن", "Layout & Imposition": "لے آؤٹ اور امپوزیشن", "Offset Printing": "آفسیٹ پرنٹنگ", Cutting: "کٹنگ", "Finishing & Binding": "فنشنگ اور بائنڈنگ" };
const L = (bn: string, en: string) => (UR ? UR_UI[en] ?? en : HI ? HI_UI[en] ?? en : EN ? en : bn);
const bnNum = (n: number) => String(n);

type Item = { key: string; ch: number; b: Block; fig?: number; first?: boolean; row?: number; cols?: number; head?: string[]; last?: boolean; sc?: number };

function BlockView({ it, edits, editing, onEdit, pno, urls }: { it: Item; edits: Record<string, string>; editing: boolean; onEdit: (k: string, v: string) => void; pno?: Record<string, number>; urls?: Record<string, string> }) {
  const b = it.b;
  const own = edits[`img:${it.key}`]; const ownUrl = own ? urls?.[own] : undefined;
  if (b.t === "fig" && own) return <figure className="bk-photo" style={{ height: `${(b.h ?? 110) * (it.sc ?? 1)}mm` }}>{ownUrl ? <img src={ownUrl} alt={b.x ?? ""} /> : <div className="bk-fig" style={{ height: "100%" }}>{L("ছবি আসছে…", "Loading…")}</div>}<figcaption><b>{L("ছবি", "Figure")} {bnNum(it.fig!)}:</b> <span {...(editing ? { contentEditable: true, suppressContentEditableWarning: true, onBlur: (e: React.FocusEvent<HTMLElement>) => onEdit(`cap:${it.key}`, e.currentTarget.innerText) } : {})}>{edits[`cap:${it.key}`] ?? b.x}</span></figcaption></figure>;
  const txt = (k: string, v: string) => edits[k] ?? v;
  const ed = (k: string) => editing ? { contentEditable: true, suppressContentEditableWarning: true, onBlur: (e: React.FocusEvent<HTMLElement>) => onEdit(k, e.currentTarget.innerText) } : {};
  if (b.t === "h") return <h3 {...ed(it.key)}>{txt(it.key, b.x)}</h3>;
  if (b.t === "p") return <p {...ed(it.key)}>{txt(it.key, b.x)}</p>;
  if (b.t === "li") return <div className="bk-li"><span>•</span><span {...ed(it.key)}>{txt(it.key, b.x)}</span></div>;
  if (b.t === "fig" && b.img && IMGS[b.img]) return <figure className="bk-photo" style={{ height: `${(b.h ?? 110) * (it.sc ?? 1)}mm` }}><img src={IMGS[b.img]} alt={b.x ?? ""} /><figcaption><b>{L("ছবি", "Figure")} {bnNum(it.fig!)}:</b> <span {...(editing ? { contentEditable: true, suppressContentEditableWarning: true, onBlur: (e: React.FocusEvent<HTMLElement>) => onEdit(`cap:${it.key}`, e.currentTarget.innerText) } : {})}>{edits[`cap:${it.key}`] ?? b.x}</span></figcaption></figure>;
  if (b.t === "fig") return <div className="bk-fig" style={{ height: `${b.h ?? 60}mm` }}><b>{L("ছবি", "Figure")} {bnNum(it.fig!)}</b>{b.x && <span>{b.x}</span>}</div>;
  if (b.t === "table") { const ri = it.row ?? 0; const row = (r: string[], i: number, rep?: boolean) => <tr key={i} className={i % 2 ? "bk-odd" : ""}>{r.map((c, j) => { const k = `${it.key}.${i}.${j}`; const T = i === 0 ? "th" : "td"; return <T key={j} {...(rep ? {} : ed(k))}>{txt(k, c)}</T>; })}</tr>;
    return <table className="bk-table"><tbody>{it.head && (it as any).repeat && row(it.head, 0, true)}{row(b.rows[0], ri)}</tbody></table>; }
  if (b.t === "note") return <div className="bk-note">{b.title && <b>{b.title}</b>}<div {...ed(it.key)}>{txt(it.key, b.x)}</div></div>;
  if (b.t === "quote") return <blockquote className="bk-quote" {...ed(it.key)}>{txt(it.key, b.x)}</blockquote>;
  if (b.t === "tc") return <div className={`bk-tc bk-tc${b.lv}`} style={{ display: "flex", alignItems: "baseline", gap: 6 }}><span {...ed(it.key)}>{b.x}</span><span style={{ flex: 1, borderBottom: "1px dotted currentColor", opacity: 0.4, minWidth: 12 }} /><span>{b.ref && pno?.[b.ref] ? pno[b.ref] : ""}</span></div>;
  return <div className={b.vertical ? "bk-flow bk-flow-v" : "bk-flow"}>{b.items.map((s, i) => { const k = `${it.key}.${(it.row ?? 0) + i}`; return <span key={i} className="bk-flow-i"><span className="bk-box" {...ed(k)}>{txt(k, s)}</span>{(b.vertical ? !it.last : i < b.items.length - 1) && <span className="bk-arrow">{b.vertical ? "↓" : "→"}</span>}</span>; })}</div>;
}

export default function BookStudio({ lang = "bn" }: { lang?: "bn" | "en" | "hi" | "ur" }) {
  HI = lang === "hi"; UR = lang === "ur"; EN = lang !== "bn"; BOOK_CHAPTERS = UR ? BOOK_CHAPTERS_UR : HI ? BOOK_CHAPTERS_HI : EN ? BOOK_CHAPTERS_EN : BN_CHAPTERS;
  const EDIT_KEY = UR ? "book-edits-ur" : HI ? "book-edits-hi" : EN ? "book-edits-en" : "book-edits-bn";
  useEffect(() => { if (UR && !document.getElementById("bk-ur-fonts")) { const u = document.createElement("link"); u.id = "bk-ur-fonts"; u.rel = "stylesheet"; u.href = "https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;700&family=Noto+Naskh+Arabic:wght@400;700&display=swap"; u.crossOrigin = "anonymous"; document.head.appendChild(u); }
    if (!HI || document.getElementById("bk-hi-fonts")) return; const l = document.createElement("link"); l.id = "bk-hi-fonts"; l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700;800&family=Noto+Serif+Devanagari:wght@700;800&display=swap"; l.crossOrigin = "anonymous"; document.head.appendChild(l); }, []);
  useEffect(() => { if (!EN || document.getElementById("bk-en-fonts")) return; const l = document.createElement("link"); l.id = "bk-en-fonts"; l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,800;9..144,900&family=Source+Sans+3:ital,wght@0,400;0,600;0,700;1,400&display=swap"; l.crossOrigin = "anonymous"; document.head.appendChild(l); }, []);
  useEffect(() => {
    const m = document.createElement("meta"); m.name = "robots"; m.content = "noindex,nofollow";
    document.head.appendChild(m); return () => { m.remove(); };
  }, []);
  const [busy, setBusy] = useState("");
  const [editing, setEditing] = useState(false);
  const [edits, setEdits] = useState<Record<string, string>>(() => { try { return JSON.parse(localStorage.getItem(EDIT_KEY) || "{}"); } catch { return {}; } });
  const setAll = (n: Record<string, string>) => { localStorage.setItem(EDIT_KEY, JSON.stringify(n)); setEdits(n); };
  const onEdit = (k: string, v: string) => setEdits((e) => { const n = { ...e }; if (v === "") delete n[k]; else n[k] = v; localStorage.setItem(EDIT_KEY, JSON.stringify(n)); return n; });
  const [sync, setSync] = useState("");
  // English edition: watch the Bangla edits so a changed Bangla block can be re-translated.
  const [bnEdits, setBnEdits] = useState<Record<string, string>>(() => { if (!EN) return {}; try { return JSON.parse(localStorage.getItem("book-edits-bn") || "{}"); } catch { return {}; } });
  const bnSig = (key: string) => { const e = Object.entries(bnEdits).filter(([k]) => k === key || k.startsWith(`${key}.`) || k === `cap:${key}`).sort(); return e.length ? JSON.stringify(e) : ""; };
  const bnChanged = (key: string) => { if (!EN || HI) return false; const sg = bnSig(key); return !!sg && sg !== (edits[`src:${key}`] ?? ""); };
  const [tr, setTr] = useState("");
  const retranslate = async (key: string) => {
    const [ci, bi] = key.split(".").map(Number); const b = BN_CHAPTERS[ci]?.blocks[bi]; if (!b) return;
    const v = (k: string, x: string) => bnEdits[k] ?? x; const slots: [string, string][] = [];
    if (b.t === "table") b.rows.forEach((r, i) => r.forEach((c, j) => slots.push([`${key}.${i}.${j}`, v(`${key}.${i}.${j}`, c)])));
    else if (b.t === "flow") b.items.forEach((x, i) => slots.push([`${key}.${i}`, v(`${key}.${i}`, x)]));
    else if (b.t === "fig") slots.push([`cap:${key}`, v(`cap:${key}`, b.x ?? "")]);
    else if ("x" in b) slots.push([key, v(key, b.x)]);
    const use = slots.filter(([, x]) => x.trim()); if (!use.length) return;
    setTr(key);
    try {
      const { data, error } = await supabase.functions.invoke("book-translate", { body: { texts: use.map(([, x]) => x) } });
      if (error || !data?.items) { const m = data?.error || (error as any)?.context?.status; alert(m === "credits" || m === 402 ? "AI credit is finished. Please add credit in workspace settings." : m === "rate" || m === 429 ? "Too many requests. Please try again in a minute." : "Translation failed. Please try again."); return; }
      setEdits((e) => { const n = { ...e }; use.forEach(([k], i) => { n[k] = data.items[i]; }); n[`src:${key}`] = bnSig(key); localStorage.setItem(EDIT_KEY, JSON.stringify(n)); return n; });
    } finally { setTr(""); }
  };
  const uid = useRef<string | null>(null); const loaded = useRef(false);
  // Cloud copy: the account's saved edits win; a first-time device uploads its local edits.
  useEffect(() => { (async () => {
    if (HI || UR) return; // Hindi/Urdu edits stay on this device (no cloud table yet).
    const { data: u } = await supabase.auth.getUser(); if (!u.user) return; uid.current = u.user.id;
    if (EN) { const { data: bn } = await supabase.from("book_edits").select("data").eq("user_id", u.user.id).maybeSingle(); if (bn?.data) setBnEdits(bn.data as Record<string, string>); }
    const { data } = await supabase.from(EN ? "book_edits_en" : "book_edits").select("data").eq("user_id", u.user.id).maybeSingle();
    if (data?.data && Object.keys(data.data as object).length) setAll(data.data as Record<string, string>);
    loaded.current = true; setSync("জমা আছে");
  })(); }, []);
  useEffect(() => { if (!loaded.current || !uid.current) return; setSync("জমা হচ্ছে…");
    const t = setTimeout(async () => { const { error } = await supabase.from(EN ? "book_edits_en" : "book_edits").upsert({ user_id: uid.current!, data: edits, updated_at: new Date().toISOString() }); setSync(error ? "জমা হয়নি — ইন্টারনেট দেখুন" : "অনলাইনে জমা হয়েছে"); }, 1200);
    return () => clearTimeout(t); }, [edits]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => { const need = Object.entries(edits).filter(([k, v]) => k.startsWith("img:") && !urls[v]).map(([, v]) => v); if (!need.length) return;
    supabase.storage.from("book-images").createSignedUrls(need, 60 * 60 * 24 * 7).then(({ data }) => { if (!data) return; setUrls((o) => { const n = { ...o }; data.forEach((d) => { if (d.signedUrl && d.path) n[d.path] = d.signedUrl; }); return n; }); }); }, [edits, urls]);
  const pickImage = (key: string) => { const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*";
    inp.onchange = async () => { const f = inp.files?.[0]; if (!f || !uid.current) { if (!uid.current) alert("ছবি বদলাতে আগে লগইন করুন"); return; }
      setSync("ছবি উঠছে…"); const path = `${uid.current}/${Date.now()}-${f.name.replace(/[^a-zA-Z0-9.]/g, "_")}`;
      const { error } = await supabase.storage.from("book-images").upload(path, f, { contentType: f.type });
      if (error) { setSync("ছবি ওঠেনি"); alert("ছবি ওঠানো গেল না, আবার চেষ্টা করুন।"); return; } onEdit(`img:${key}`, path); };
    inp.click(); };
  const orderOf = (ci: number) => { try { const o = JSON.parse(edits[`ord:${ci}`] || "null"); if (Array.isArray(o) && o.length === BOOK_CHAPTERS[ci].blocks.length) return o as number[]; } catch { /* default */ } return BOOK_CHAPTERS[ci].blocks.map((_, i) => i); };
  const move = (key: string, d: number) => { const [ci, bi] = key.split(".").map(Number); const o = orderOf(ci); const p = o.indexOf(bi); const q = p + d; if (q < 0 || q >= o.length) return; [o[p], o[q]] = [o[q], o[p]]; onEdit(`ord:${ci}`, JSON.stringify(o)); };
  const exportBackup = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(edits, null, 1)], { type: "application/json" })); a.download = `book-edits-${new Date().toISOString().slice(0, 10)}.json`; a.click(); };
  const importBackup = () => { const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json,application/json";
    inp.onchange = async () => { const f = inp.files?.[0]; if (!f) return; try { const d = JSON.parse(await f.text()); if (d && typeof d === "object") { setAll(d); alert("ব্যাকআপ লোড হয়েছে"); } } catch { alert("ফাইলটা ঠিক নয়"); } }; inp.click(); };
  const resetAll = () => { if (confirm("আপনার সব পরিবর্তন মুছে আসল বইয়ে ফেরত যাবে। আগে ব্যাকআপ নামিয়ে রাখুন। মুছবেন?")) setAll({}); };

  const items = useMemo(() => {
    let fig = 0; const out: Item[] = [];
    BOOK_CHAPTERS.forEach((c, ci) => orderOf(ci).forEach((bi, pos) => { const b = c.blocks[bi];
      const key = `${ci}.${bi}`, first = pos === 0;
      if (c.titlePage && pos > 0) return; // title page is drawn as one fixed page
      if (edits[`hide:${key}`] && !editing) return;
      if (b.t === "table") b.rows.forEach((r, ri) => out.push({ key, ch: ci, b: { t: "table", rows: [r] }, row: ri, cols: b.rows[0].length, head: ri ? b.rows[0] : undefined, first: first && ri === 0 }));
      else if (b.t === "flow" && b.vertical) b.items.forEach((x, ri) => out.push({ key, ch: ci, b: { t: "flow", items: [x], vertical: true }, row: ri, last: ri === b.items.length - 1, first: first && ri === 0 }));
      else out.push({ key, ch: ci, b, fig: b.t === "fig" ? ++fig : undefined, first });
    }));
    return out;
  }, [edits, editing]);

  // Measure every block, then fill A4 pages; each chapter starts on a new page.
  const measure = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<{ ch: number; items: Item[]; head: boolean }[]>([]);
  useLayoutEffect(() => {
    const el = measure.current; if (!el) return;
    const run = () => {
      const mm = el.getBoundingClientRect().width / 166; // content width = 166mm
      const pageH = 236 * mm; /* safety margin: phone fonts render a little taller */ const headHs: Record<number, number> = {}; el.querySelectorAll<HTMLElement>("[data-h]").forEach((n) => { headHs[+n.dataset.h!] = n.offsetHeight; });
      const hs = Array.from(el.querySelectorAll<HTMLElement>("[data-m]")).map((n) => n.offsetHeight);
      const res: { ch: number; items: Item[]; head: boolean }[] = []; let used = 0;
      // A figure that does not fit waits; the following text of the same topic fills the gap, then the figure opens the next page.
      let wait: { it: Item; h: number }[] = [];
      const flush = (ch: number, all = false) => { if (!wait.length) return; res.push({ ch, items: [], head: false }); used = 0;
        while (wait.length && (used + wait[0].h <= pageH || !res[res.length - 1].items.length)) { const w = wait.shift()!; res[res.length - 1].items.push(w.it); used += w.h; }
        if (all && wait.length) flush(ch, true); };
      items.forEach((it, i) => {
        if (it.first) { if (wait.length) flush(items[i - 1].ch, true); res.push({ ch: it.ch, items: [], head: true }); used = headHs[it.ch] ?? 0; }
        // A new topic never jumps above the waiting pictures of the previous topic.
        if (wait.length && it.b.t === "h") flush(it.ch, true);
        if (wait.length && it.b.t === "fig") { wait.push({ it, h: hs[i] }); return; }
        const cur = res[res.length - 1];
        const next = items[i + 1];
        const need = hs[i] + ((it.b.t === "h" || (it.b.t === "table" && it.row === 0)) && next && !next.first ? hs[i + 1] : 0);
        // A picture that misses by a little shrinks (down to 75%) to stay on this page instead of leaving a gap.
        if (it.b.t === "fig" && !wait.length && used + hs[i] > pageH && cur.items.length) { const cap = 12 * mm; const sc = (pageH - used - cap) / (hs[i] - cap);
          if (sc >= 0.75 && sc < 1) { cur.items.push({ ...it, sc: Math.floor(sc * 100) / 100 }); used = pageH; return; } }
        if (it.b.t === "fig" && used + need > pageH && cur.items.length && pageH - used > 25 * mm && next && !next.first) {
          const last = cur.items[cur.items.length - 1];
          if (last?.b.t === "h" && cur.items.length > 1) { cur.items.pop(); const lh = hs[items.indexOf(last)]; res.push({ ch: it.ch, items: [last, it], head: false }); used = lh + hs[i]; return; }
          wait.push({ it, h: hs[i] }); return; }
        let it2 = it;
        if (used + need > pageH && cur.items.length) {
          if (wait.length) flush(it.ch); else { res.push({ ch: it.ch, items: [], head: false }); used = 0; }
          if (used + need > pageH && res[res.length - 1].items.length) { res.push({ ch: it.ch, items: [], head: false }); used = 0; }
          if (it.head && !res[res.length - 1].items.some((x) => x.key === it.key)) { it2 = { ...it, repeat: true } as Item; used += hs[items.findIndex((x) => x.key === it.key && x.row === 0)]; }
        }
        res[res.length - 1].items.push(it2); used += hs[i];
      });
      if (wait.length) flush(items[items.length - 1].ch, true);
      // Never leave a topic heading alone at the bottom of a page.
      for (let k = 0; k < res.length - 1; k++) { const a = res[k], b = res[k + 1]; const l = a.items[a.items.length - 1];
        const bh = b.items.reduce((t, x) => t + (hs[items.indexOf(x)] ?? 0), 0);
        if (l?.b.t === "h" && a.items.length > 1 && !b.head && b.ch === a.ch && bh + hs[items.indexOf(l)] <= pageH) { a.items.pop(); b.items.unshift(l); } }
      setPages(res);
    };
    run(); document.fonts?.ready.then(run);
    const t = setTimeout(run, 1500); return () => clearTimeout(t);
  }, [items, edits]);

  // mode: "hq" | "small" = normal A4 book; "kdp" = Amazon KDP interior (no covers, A4 + 0.125in bleed);
  // "cover" = Amazon KDP wrap cover (back + spine + front, bleed, barcode area kept clear). Pages are images only, so no fonts need embedding.
  const download = async (mode: "hq" | "small" | "kdp" | "cover" = "hq") => {
    const small = mode === "small", kdp = mode === "kdp", cover = mode === "cover";
    const all = Array.from(document.querySelectorAll<HTMLElement>(".bk-page"));
    const els = kdp ? all.slice(1, -1) : all;
    const PART = els.length;
    const parts = Math.ceil(els.length / PART);
    const ratio = kdp || cover ? 3.2 : small ? 1.5 : 2.6, quality = kdp || cover ? 0.88 : small ? 0.85 : 0.9;
    const B = 3.175; // 0.125 inch bleed
    try {
      setBusy("প্রস্তুত হচ্ছে…");
      const fontEmbedCSS = await getFontEmbedCSS(all[0]).catch(() => "");
      const cache = new Map<string, string>();
      const toData = async (src: string) => {
        if (!src || src.startsWith("data:")) return src;
        if (cache.has(src)) return cache.get(src)!;
        try {
          const b = await (await fetch(src)).blob();
          const d = await new Promise<string>((r) => { const f = new FileReader(); f.onload = () => r(f.result as string); f.readAsDataURL(b); });
          cache.set(src, d); return d;
        } catch { return src; }
      };
      const render = async (el: HTMLElement, prep?: (c: HTMLElement) => void, w = 794, h = 1123) => {
        const holder = document.createElement("div"); holder.setAttribute("data-no-tx", "");
        holder.className = all[0].closest(".bk-root")?.className || "";
        holder.style.cssText = `position:fixed;left:-10000px;top:0;width:${w}px;height:${h}px;padding:0;background:none;`;
        const clone = el.cloneNode(true) as HTMLElement;
        clone.style.cssText = `margin:0;box-shadow:none;transform:none;width:${w}px;height:${h}px;`;
        clone.querySelectorAll(".bk-ctl").forEach((n) => n.remove()); clone.querySelectorAll<HTMLElement>(".bk-blk").forEach((n) => { n.style.outline = ""; });
        prep?.(clone);
        for (const im of Array.from(clone.querySelectorAll("img"))) { im.removeAttribute("loading"); im.src = await toData(im.getAttribute("src") || ""); }
        holder.appendChild(clone); document.body.appendChild(holder);
        try {
          const c = await toCanvas(clone, { pixelRatio: ratio, width: w, height: h, backgroundColor: "#ffffff", fontEmbedCSS, cacheBust: false });
          const d = c.toDataURL("image/jpeg", quality); c.width = 0; c.height = 0; return d;
        } finally { holder.remove(); }
      };
      const withTimeout = (pr: Promise<string>) => Promise.race([pr, new Promise<string>((_, rej) => setTimeout(() => rej(new Error("timeout")), 30000))]);
      const meta = { title: "Printing Press Production Handbook", author: "Inan Mohammad", subject: "Copyright 2026 Inan Mohammad. All rights reserved.", creator: "Inan Mohammad", keywords: "printing, prepress, offset, imposition, packaging" };

      if (cover) {
        const n = all.length - 2 + ((all.length - 2) % 2); // interior pages, KDP counts an even number
        const spine = n * 0.002347 * 25.4; // Premium colour, white paper (A4 offers only this colour option)
        const H = 297 + 2 * B, s = H / 297, pw = 210 * s, W = 2 * B + 420 + spine;
        setBusy("কভার তৈরি হচ্ছে…");
        // Back cover: KDP prints its barcode at the lower right (next to the spine), so that corner must stay empty.
        const back = await withTimeout(render(all[all.length - 1], (c) => { c.querySelector(".bk-back-isbn")?.remove(); const f = c.querySelector<HTMLElement>(".bk-foot"); if (f) f.style.right = "66mm"; }));
        const front = await withTimeout(render(all[0]));
        const spPx = Math.round((spine / 210) * 794);
        const sp = document.createElement("div");
        const fs = Math.min(24, spPx * 0.36);
        const vt = (t: string, color: string, size: number) => `<span style="writing-mode:vertical-rl;white-space:nowrap;font:900 ${size}px/1 'Arial Black',sans-serif;letter-spacing:1px;color:${color}">${t}</span>`;
        sp.innerHTML = `<div style="width:100%;height:100%;background:#0f1b3d;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:${Math.round(1123 * 0.075)}px 0 ${Math.round(1123 * 0.06)}px;box-sizing:border-box">${vt("PRINTING PRESS PRODUCTION HANDBOOK", "#ffffff", fs) + vt("INAN MOHAMMAD", "#ffd84d", fs * 0.8)}</div>`;
        document.body.appendChild(sp);
        let spImg = "";
        try { spImg = await withTimeout(render(sp, undefined, spPx, 1123)); } finally { sp.remove(); }
        const pdf = new jsPDF({ unit: "mm", format: [W, H], orientation: "landscape", compress: true, putOnlyUsedFonts: true });
        pdf.setProperties(meta);
        pdf.addImage(back, "JPEG", 0, 0, pw, H, undefined, "NONE");
        pdf.addImage(front, "JPEG", W - pw, 0, pw, H, undefined, "NONE");
        pdf.addImage(spImg, "JPEG", B + 210, 0, spine, H, undefined, "NONE");
        pdf.save(`Printing-Press-Handbook${UR ? "-UR" : HI ? "-HI" : EN ? "-EN" : ""}-KDP-cover.pdf`);
        const inch = (mm: number) => (mm / 25.4).toFixed(3);
        alert(`Amazon কভার তৈরি হয়েছে।\nভেতরের পাতা: ${n}\nকভারের মাপ: ${inch(W)} × ${inch(H)} inch\nস্পাইন: ${inch(spine)} inch\nAmazon-এ বাছবেন: Premium color, A4 (8.27 × 11.69 in), Bleed।`);
        return;
      }

      const KW = 210 + B, KH = 297 + 2 * B, ks = Math.max(KW / 210, KH / 297);
      for (let p = 0; p < parts; p++) {
        const pdf = kdp ? new jsPDF({ unit: "mm", format: [KW, KH], orientation: "portrait", compress: true, putOnlyUsedFonts: true }) : new jsPDF({ unit: "mm", format: "a4", compress: true });
        pdf.setProperties(meta);
        const end = Math.min(els.length, (p + 1) * PART);
        for (let i = p * PART; i < end; i++) {
          setBusy(`${parts > 1 ? `অংশ ${p + 1}/${parts} • ` : ""}পাতা ${i + 1}/${els.length}`);
          let img = "";
          try { img = await withTimeout(render(els[i])); }
          catch { try { img = await withTimeout(render(els[i])); } catch { alert(`পাতা ${i + 1} তৈরি করা গেল না। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।`); return; } }
          if (i > p * PART) pdf.addPage();
          if (kdp) pdf.addImage(img, "JPEG", (KW - 210 * ks) / 2, (KH - 297 * ks) / 2, 210 * ks, 297 * ks, undefined, "NONE");
          else pdf.addImage(img, "JPEG", 0, 0, 210, 297, undefined, "NONE");
          if (!kdp && i > 0 && i < els.length - 1) { pdf.setFontSize(6); pdf.setTextColor(150); pdf.text("© 2026 Inan Mohammad — Printing Press Production Handbook. All rights reserved.", 105, 294, { align: "center" }); }
          await new Promise((r) => setTimeout(r, 0));
        }
        if (kdp && els.length % 2) pdf.addPage(); // KDP books have an even page count
        pdf.save(`Printing-Press-Handbook${UR ? "-UR" : HI ? "-HI" : EN ? "-EN" : ""}${small ? "-small" : ""}${kdp ? "-KDP-interior" : ""}.pdf`);
        await new Promise((r) => setTimeout(r, 800));
      }
    } finally { setBusy(""); }
  };

  const pno = useMemo(() => { const m: Record<string, number> = {}; pages.forEach((pg, i) => { if (pg.head && m[String(pg.ch)] == null) m[String(pg.ch)] = i + 1; pg.items.forEach((it) => { if (m[it.key] == null) m[it.key] = i + 1; }); }); return m; }, [pages]);
  const chHead = (ci: number) => { const c = BOOK_CHAPTERS[ci];
    if (!c.no) return <div className={c.titlePage ? "bk-chead bk-tp" : "bk-chead"}><h2>{c.title}</h2></div>;
    return <div className="bk-chead bk-co">
      <div className="bk-co-no">{L("অধ্যায়", "Chapter")} {c.no}</div>
      <div className="bk-co-title">{c.title}</div>
    </div>; };

  return (
    <div className={UR ? "bk-root bk-en bk-ur" : HI ? "bk-root bk-en bk-hi" : EN ? "bk-root bk-en" : "bk-root"} data-no-tx lang={UR ? "ur" : HI ? "hi" : EN ? "en" : "bn"}>
      <div className="bk-bar">
        <span>{UR ? `Book Studio 4 (اردو) — ${pages.length + 2} pages` : HI ? `Book Studio 3 (हिन्दी) — ${pages.length + 2} पेज` : EN ? `Book Studio 2 (English) — ${pages.length + 2} pages` : `বইয়ের পাতা — ${pages.length + 1} পৃষ্ঠা`}</span>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setEditing((v) => !v)}>{editing ? L("সম্পাদনা শেষ", "Done editing") : L("লেখা বদলান", "Edit text")}</button>
          {editing && <><button onClick={exportBackup}>{L("ব্যাকআপ নামান", "Save backup")}</button><button onClick={importBackup}>{L("ব্যাকআপ লোড", "Load backup")}</button><button onClick={resetAll}>{L("সব মুছে আসল বই", "Reset all")}</button></>}
          {sync && <span style={{ fontSize: 12, opacity: 0.8 }}>{sync}</span>}
          <button onClick={() => window.print()}>Print</button>
          <button onClick={() => download("hq")} disabled={!!busy}>{busy || L("হাই কোয়ালিটি PDF", "High Quality PDF")}</button>
          <button onClick={() => download("small")} disabled={!!busy}>{L("ছোট PDF (মোবাইল)", "Small PDF (mobile)")}</button>
          <button onClick={() => download("kdp")} disabled={!!busy} title="Amazon KDP: ভেতরের পাতা, কভার ছাড়া">Amazon ভেতরের পাতা</button>
          <button onClick={() => download("cover")} disabled={!!busy} title="Amazon KDP: সামনে + স্পাইন + পেছনের কভার">Amazon কভার</button>
        </div>
      </div>

      <section className="bk-page bk-cover">
        <img src={coverBg} alt="" className="bk-cover-bg" />
        <div className="bk-cover-top">
          {UR ? (<>
            <h1 dir="rtl" style={{ fontFamily: "'Noto Nastaliq Urdu', serif", lineHeight: 1.9 }}>پرنٹنگ پریس</h1>
            <div className="bk-strip bk-s1" dir="rtl" style={{ fontFamily: "'Noto Nastaliq Urdu', serif", lineHeight: 1.9 }}>پروڈکشن ہینڈ بک</div>
            <div className="bk-strip bk-s2" style={{ fontSize: "0.55em" }}>PRINTING PRESS PRODUCTION HANDBOOK</div>
          </>) : (<>
          <h1>PRINTING PRESS</h1>
          <div className="bk-strip bk-s1">PRODUCTION</div>
          <div className="bk-strip bk-s2">HANDBOOK</div>
          </>)}
          <p className="bk-sub">{UR ? "پرنٹنگ پریس پروڈکشن ہینڈ بک — گرافک ڈیزائن سے کمرشل آفسیٹ پریس اور پیکیجنگ تک" : HI ? "प्रिंटिंग प्रेस प्रोडक्शन हैंडबुक — ग्राफिक डिज़ाइन से कमर्शियल ऑफसेट प्रेस और पैकेजिंग तक" : "From Graphic Design to Commercial Offset Press & Packaging"}</p>
        </div>
        <div className="bk-badge"><img src={cashIcon} alt="" className="bk-cash" /> {UR ? "پرنٹنگ پریس کا کام سیکھیں — ہنر کو اصلی کمائی میں بدلیں" : HI ? "प्रिंटिंग प्रेस का काम सीखें — हुनर को असली कमाई में बदलें" : "Learn the Printing Press Business — Turn Skills into Real Income"}</div>
        <div className="bk-icons">{ICONS.map(({ I, t }) => (<div key={t}><I strokeWidth={1.6} /><span>{UR ? ICON_UR[t] ?? t : HI ? ICON_HI[t] ?? t : t}</span></div>))}</div>
        <div className="bk-foot">{UR ? "درستگی • کوالٹی • منافع" : HI ? "सटीकता • क्वालिटी • मुनाफ़ा" : "PRECISION • QUALITY • PROFITABILITY"}</div>
      </section>

      <div className="bk-measure bk-content" ref={measure} aria-hidden>
        {BOOK_CHAPTERS.map((_, ci) => <div data-h={ci} key={`h${ci}`}>{chHead(ci)}</div>)}
        {items.map((it) => <div data-m key={`${it.key}-${it.row ?? ""}`}><BlockView it={it} edits={edits} editing={false} onEdit={onEdit} urls={urls} /></div>)}
      </div>

      {pages.map((pg, i) => { const c = BOOK_CHAPTERS[pg.ch]; if (!c) return null;
        if (c.titlePage) { const bl = c.blocks as any[]; const ps = bl.filter((b) => b.t === "p"); const tx = (k: number) => edits[`${pg.ch}.${k}`] ?? bl[k].x;
          const idx = (b: any) => bl.indexOf(b);
          return (
        <section key={i} className="bk-page bk-inner">
          <img src={frame} alt="" className="bk-frame" />
          <div className="bk-tpage">
            <div className="bk-tp-band"><div className="bk-tp-en">PRINTING PRESS</div><div className="bk-tp-en2">PRODUCTION HANDBOOK</div></div>
            {bl[0]?.t === "h" && <h2 className="bk-tp-h">{tx(0)}</h2>}
            {ps[0] && <p className="bk-tp-p">{tx(idx(ps[0]))}</p>}
            {bl.filter((b) => b.t === "quote").map((b) => <blockquote key={idx(b)} className="bk-tp-q"><BookOpen />{tx(idx(b))}</blockquote>)}
            <div className="bk-tp-cards">{ps.slice(1).map((b, j) => { const I = j ? Users : User; return <div key={j}><I />{tx(idx(b))}</div>; })}</div>
            <div className="bk-tp-legal">{bl.filter((b) => b.t === "note").map((b) => { const I = /উৎসর্গ|Dedication/.test(b.title) ? Heart : ShieldCheck; return <div key={idx(b)} className="bk-tp-ln"><h4><I />{b.title}</h4><p>{tx(idx(b))}</p></div>; })}</div>
          </div>
          <div className="bk-num">{bnNum(i + 1)}</div>
        </section>); }
        return (
        <section key={i} className="bk-page bk-inner">
          <img src={frame} alt="" className="bk-frame" />
          <div className="bk-run">{c.no ? `${L("অধ্যায়", "Chapter")} ${c.no} • ${c.title}` : c.title}</div>
          <div className="bk-content">
            {pg.head && chHead(pg.ch)}
            {pg.items.map((it) => { const hid = !!edits[`hide:${it.key}`]; const ctl = editing && !it.row;
              return <div className="bk-blk" key={`${it.key}-${it.row ?? ""}`} style={{ position: "relative", opacity: hid ? 0.35 : 1, outline: editing ? "1px dashed hsl(var(--primary) / 0.4)" : undefined }}>
                {EN && !it.row && bnChanged(it.key) && <div className="bk-ctl" data-ro-ok style={{ position: "absolute", top: -4, left: -2, zIndex: 6, display: "flex", gap: 4, alignItems: "center", background: "#ffe066", border: "1px solid #c9a400", borderRadius: 4, padding: "1px 5px", fontSize: 11 }}>
                  <span>Bangla changed</span><button onClick={() => retranslate(it.key)} disabled={!!tr}>{tr === it.key ? "অনুবাদ হচ্ছে…" : "আবার অনুবাদ"}</button></div>}
                {ctl && <div className="bk-ctl" data-ro-ok style={{ position: "absolute", top: -4, right: 0, zIndex: 5, display: "flex", gap: 3 }}>
                  <button onClick={() => move(it.key, -1)} title="উপরে">↑</button><button onClick={() => move(it.key, 1)} title="নিচে">↓</button>
                  <button onClick={() => onEdit(`hide:${it.key}`, hid ? "" : "1")}>{hid ? "দেখান" : "লুকান"}</button>
                  {it.b.t === "fig" && <button onClick={() => pickImage(it.key)}>ছবি বদলান</button>}
                  {it.b.t === "fig" && edits[`img:${it.key}`] && <button onClick={() => onEdit(`img:${it.key}`, "")}>আগের ছবি</button>}
                </div>}
                <BlockView it={it} edits={edits} editing={editing} onEdit={onEdit} pno={pno} urls={urls} /></div>; })}
          </div>
          <div className="bk-num">{bnNum(i + 1)}</div>
        </section>
      ); })}

      <section className="bk-page bk-back">
        <div className="bk-back-top">
          <div className="bk-back-t">PRINTING PRESS</div>
          <div className="bk-strip bk-s2">PRODUCTION HANDBOOK</div>
        </div>
        {UR ? <BackUr /> : HI ? <BackHi /> : EN ? <BackEn /> : <><p className="bk-back-intro">কম্পিউটার স্ক্রিনের ডিজাইন থেকে ছাপাখানার ফ্লোর পর্যন্ত—একটি কাজ কীভাবে কাগজ, প্লেট, মেশিন আর ফিনিশিং পেরিয়ে তৈরি পণ্য হয়, তা ধাপে ধাপে সহজ ভাষা, বাস্তব হিসাব আর নিজস্ব ডায়াগ্রামে বোঝানো হয়েছে।</p>
        <div className="bk-back-box">
          <h3>এই বইয়ে যা শিখবেন</h3>
          <ul>
            <li>কাগজ, বোর্ড, GSM, গ্রেইন ও শিট কাটার হিসাব</li>
            <li>ডিজিটাল না অফসেট—কোন কাজে কোনটা লাভজনক</li>
            <li>প্রিপ্রেস, CTP প্লেট, কালার সেপারেশন ও ওভারপ্রিন্ট</li>
            <li>ইম্পোজিশন: Sheetwise, Work and Turn, Work and Tumble</li>
            <li>ভিজিটিং কার্ড, লিফলেট, ব্রোশিওর ও ক্যাশ মেমো সেটআপ</li>
            <li>অফসেট মেশিন, মেশিন সাইজ, মেক-রেডি ও খরচের হিসাব</li>
            <li>বইয়ের কভার, স্পাইন, ফর্মা ও পিন বাইন্ডিং</li>
            <li>ল্যামিনেশন, স্পট ইউভি, ফয়েল, স্ক্রিন প্রিন্ট ও স্ক্র্যাচ কার্ড</li>
            <li>ডাই-কাটিং, প্যাকেজিং, কার্টন, শপিং ব্যাগ ও লেবেল</li>
            <li>ক্যালেন্ডার, হ্যাংট্যাগ, পারফোরেশন ও নাম্বারিং</li>
            <li>ফ্লেক্সো ও ডিজিটাল ব্যানার প্রিন্টিং মেশিন পরিচিতি ও পরিভাষা কোষ</li>
          </ul>
        </div>
        </>}
        <div className="bk-back-foot">
          <div><div className="bk-back-by">{L("লেখক", "Author")}</div><div className="bk-back-name">INAN MOHAMMAD</div><div className="bk-back-ed">{UR ? "پہلا ایڈیشن 2026" : HI ? "पहला संस्करण 2026" : "First Edition 2026"}</div></div>
          <div className="bk-back-isbn"><div className="bk-back-bars" /><span>ISBN</span></div>
        </div>
        <div className="bk-foot">{UR ? "درستگی • کوالٹی • منافع" : HI ? "सटीकता • क्वालिटी • मुनाफ़ा" : "PRECISION • QUALITY • PROFITABILITY"}</div>
      </section>
    </div>
  );
}

function BackEn() {
  const list = ["Paper, board, GSM, grain and sheet-cutting maths", "Digital or offset — which pays better for which job", "Prepress, CTP plates, colour separation and overprint", "Imposition: Sheetwise, Work and Turn, Work and Tumble", "Setting up business cards, leaflets, brochures and cash memos", "Offset machines, machine sizes, make-ready and job costing", "Book covers, spine size, signatures and pin binding", "Lamination, Spot UV, foil, screen printing and scratch cards", "Die-cutting, packaging, cartons, shopping bags and labels", "Calendars, hangtags, perforation and numbering", "Flexo and digital banner printing machines, plus a glossary"];
  return <>
    <p className="bk-back-intro">From the design on a computer screen to the print shop floor — this book shows, step by step, how a job travels through paper, plates, machines and finishing to become a finished product. Simple words, real costing and original diagrams.</p>
    <div className="bk-back-box"><h3>What you will learn</h3><ul>{list.map((t) => <li key={t}>{t}</li>)}</ul></div>
  </>;
}

function BackUr() {
  const list = ["کاغذ، بورڈ، GSM، گرین اور شیٹ کٹنگ کا حساب", "ڈیجیٹل یا آفسیٹ — کس کام میں کون سا فائدہ مند", "پری پریس، CTP پلیٹ، کلر سیپریشن اور اوورپرنٹ", "امپوزیشن: شیٹ وائز، جوڑی (Work and Turn)، Work and Tumble", "وزیٹنگ کارڈ، پمفلٹ، بروشر اور کیش میمو کی سیٹنگ", "آفسیٹ مشینیں، مشین سائز، میک ریڈی اور کام کا خرچ", "کتاب کا کور، اسپائن سائز، فرمہ اور پن بائنڈنگ", "لیمینیشن، اسپاٹ UV، فوائل، اسکرین پرنٹنگ اور اسکریچ کارڈ", "ڈائی کٹنگ، پیکیجنگ، کارٹن، شاپنگ بیگ اور لیبل", "کیلنڈر، ہینگ ٹیگ، پرفوریشن اور نمبرنگ", "فلیکسو اور ڈیجیٹل بینر پرنٹنگ مشینیں، ساتھ میں لغت"];
  return <div dir="rtl">
    <p className="bk-back-intro">کمپیوٹر اسکرین کے ڈیزائن سے پرنٹنگ پریس کے فلور تک — یہ کتاب قدم بہ قدم دکھاتی ہے کہ ایک کام کاغذ، پلیٹ، مشین اور فنشنگ سے گزر کر تیار مال کیسے بنتا ہے۔ آسان زبان، اصلی حساب اور اپنی بنائی ہوئی ڈایاگرام۔</p>
    <div className="bk-back-box"><h3>آپ کیا سیکھیں گے</h3><ul>{list.map((t) => <li key={t}>{t}</li>)}</ul></div>
  </div>;
}

function BackHi() {
  const list = ["कागज़, बोर्ड, GSM, grain और शीट कटिंग का हिसाब", "डिजिटल या ऑफसेट — किस काम में कौन सा फायदेमंद", "प्रीप्रेस, CTP plate, कलर सेपरेशन और overprint", "Imposition: Sheetwise, Work and Turn, Work and Tumble", "विज़िटिंग कार्ड, पर्चे, ब्रोशर और कैश मेमो की सेटिंग", "ऑफसेट मशीनें, मशीन साइज़, make-ready और काम की लागत", "किताब का कवर, spine साइज़, signature और पिन बाइंडिंग", "Lamination, Spot UV, foil, स्क्रीन प्रिंटिंग और स्क्रैच कार्ड", "Die-cutting, पैकेजिंग, कार्टन, शॉपिंग बैग और लेबल", "कैलेंडर, हैंगटैग, perforation और नंबरिंग", "Flexo और डिजिटल बैनर प्रिंटिंग मशीनें, साथ में शब्दकोश"];
  return <>
    <p className="bk-back-intro">कंप्यूटर स्क्रीन के डिज़ाइन से लेकर प्रिंटिंग प्रेस के फ्लोर तक — यह किताब कदम-दर-कदम दिखाती है कि एक काम कागज़, plate, मशीन और फिनिशिंग से गुज़रकर तैयार माल कैसे बनता है। आसान भाषा, असली हिसाब और अपने बनाए डायग्राम।</p>
    <div className="bk-back-box"><h3>आप क्या सीखेंगे</h3><ul>{list.map((t) => <li key={t}>{t}</li>)}</ul></div>
  </>;
}
