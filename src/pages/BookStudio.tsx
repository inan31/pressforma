import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { toCanvas, getFontEmbedCSS } from "html-to-image";
import { jsPDF } from "jspdf";
import coverBg from "@/assets/book-cover-v4.jpg";
import cashIcon from "@/assets/cash-dollar-icon.png";
import frame from "@/assets/book-inner-frame-v2.jpg";
import { Monitor, Palette, Printer, Layers, Package, FileText, Scissors, BookOpen, User, Users } from "lucide-react";
import { BOOK_CHAPTERS, type Block } from "@/lib/book/content";
import "./book-studio.css";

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
  { I: Palette, t: "Color Management" },
  { I: Printer, t: "Offset Printing" },
  { I: Layers, t: "Folding & Finishing" },
  { I: Package, t: "Packaging" },
];
const EDIT_KEY = "book-edits-bn";
const bnNum = (n: number) => String(n);

type Item = { key: string; ch: number; b: Block; fig?: number; first?: boolean; row?: number; cols?: number; head?: string[]; last?: boolean };

function BlockView({ it, edits, editing, onEdit, pno }: { it: Item; edits: Record<string, string>; editing: boolean; onEdit: (k: string, v: string) => void; pno?: Record<string, number> }) {
  const b = it.b;
  const txt = (k: string, v: string) => edits[k] ?? v;
  const ed = (k: string) => editing ? { contentEditable: true, suppressContentEditableWarning: true, onBlur: (e: React.FocusEvent<HTMLElement>) => onEdit(k, e.currentTarget.innerText) } : {};
  if (b.t === "h") return <h3 {...ed(it.key)}>{txt(it.key, b.x)}</h3>;
  if (b.t === "p") return <p {...ed(it.key)}>{txt(it.key, b.x)}</p>;
  if (b.t === "li") return <div className="bk-li"><span>•</span><span {...ed(it.key)}>{txt(it.key, b.x)}</span></div>;
  if (b.t === "fig" && b.img && IMGS[b.img]) return <figure className="bk-photo" style={{ height: `${b.h ?? 110}mm` }}><img src={IMGS[b.img]} alt={b.x ?? ""} /><figcaption><b>ছবি {bnNum(it.fig!)}:</b> {b.x}</figcaption></figure>;
  if (b.t === "fig") return <div className="bk-fig" style={{ height: `${b.h ?? 60}mm` }}><b>ছবি {bnNum(it.fig!)}</b>{b.x && <span>{b.x}</span>}</div>;
  if (b.t === "table") { const ri = it.row ?? 0; const row = (r: string[], i: number, rep?: boolean) => <tr key={i} className={i % 2 ? "bk-odd" : ""}>{r.map((c, j) => { const k = `${it.key}.${i}.${j}`; const T = i === 0 ? "th" : "td"; return <T key={j} {...(rep ? {} : ed(k))}>{txt(k, c)}</T>; })}</tr>;
    return <table className="bk-table"><tbody>{it.head && (it as any).repeat && row(it.head, 0, true)}{row(b.rows[0], ri)}</tbody></table>; }
  if (b.t === "note") return <div className="bk-note">{b.title && <b>{b.title}</b>}<div {...ed(it.key)}>{txt(it.key, b.x)}</div></div>;
  if (b.t === "quote") return <blockquote className="bk-quote" {...ed(it.key)}>{txt(it.key, b.x)}</blockquote>;
  if (b.t === "tc") return <div className={`bk-tc bk-tc${b.lv}`} style={{ display: "flex", alignItems: "baseline", gap: 6 }}><span {...ed(it.key)}>{b.x}</span><span style={{ flex: 1, borderBottom: "1px dotted currentColor", opacity: 0.4, minWidth: 12 }} /><span>{b.ref && pno?.[b.ref] ? pno[b.ref] : ""}</span></div>;
  return <div className={b.vertical ? "bk-flow bk-flow-v" : "bk-flow"}>{b.items.map((s, i) => { const k = `${it.key}.${(it.row ?? 0) + i}`; return <span key={i} className="bk-flow-i"><span className="bk-box" {...ed(k)}>{txt(k, s)}</span>{(b.vertical ? !it.last : i < b.items.length - 1) && <span className="bk-arrow">{b.vertical ? "↓" : "→"}</span>}</span>; })}</div>;
}

export default function BookStudio() {
  useEffect(() => {
    const m = document.createElement("meta"); m.name = "robots"; m.content = "noindex,nofollow";
    document.head.appendChild(m); return () => { m.remove(); };
  }, []);
  const [busy, setBusy] = useState("");
  const [editing, setEditing] = useState(false);
  const [edits, setEdits] = useState<Record<string, string>>(() => { try { return JSON.parse(localStorage.getItem(EDIT_KEY) || "{}"); } catch { return {}; } });
  const onEdit = (k: string, v: string) => setEdits((e) => { const n = { ...e, [k]: v }; localStorage.setItem(EDIT_KEY, JSON.stringify(n)); return n; });

  const items = useMemo(() => {
    let fig = 0; const out: Item[] = [];
    BOOK_CHAPTERS.forEach((c, ci) => c.blocks.forEach((b, bi) => {
      const key = `${ci}.${bi}`, first = bi === 0;
      if (b.t === "table") b.rows.forEach((r, ri) => out.push({ key, ch: ci, b: { t: "table", rows: [r] }, row: ri, cols: b.rows[0].length, head: ri ? b.rows[0] : undefined, first: first && ri === 0 }));
      else if (b.t === "flow" && b.vertical) b.items.forEach((x, ri) => out.push({ key, ch: ci, b: { t: "flow", items: [x], vertical: true }, row: ri, last: ri === b.items.length - 1, first: first && ri === 0 }));
      else out.push({ key, ch: ci, b, fig: b.t === "fig" ? ++fig : undefined, first });
    }));
    return out;
  }, []);

  // Measure every block, then fill A4 pages; each chapter starts on a new page.
  const measure = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<{ ch: number; items: Item[]; head: boolean }[]>([]);
  useLayoutEffect(() => {
    const el = measure.current; if (!el) return;
    const run = () => {
      const mm = el.getBoundingClientRect().width / 166; // content width = 166mm
      const pageH = 241 * mm; const headHs: Record<number, number> = {}; el.querySelectorAll<HTMLElement>("[data-h]").forEach((n) => { headHs[+n.dataset.h!] = n.offsetHeight; });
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
  }, [items, edits]);

  const download = async (small = false) => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".bk-page"));
    const PART = small ? els.length : 15;
    const parts = Math.ceil(els.length / PART);
    try {
      setBusy("প্রস্তুত হচ্ছে…");
      const fontEmbedCSS = await getFontEmbedCSS(els[0]).catch(() => "");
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
      const render = async (el: HTMLElement) => {
        const holder = document.createElement("div"); holder.setAttribute("data-no-tx", "");
        holder.style.cssText = "position:fixed;left:-10000px;top:0;width:794px;height:1123px;";
        const clone = el.cloneNode(true) as HTMLElement;
        clone.style.cssText = "margin:0;box-shadow:none;transform:none;width:794px;height:1123px;";
        for (const im of Array.from(clone.querySelectorAll("img"))) { im.removeAttribute("loading"); im.src = await toData(im.getAttribute("src") || ""); }
        holder.appendChild(clone); document.body.appendChild(holder);
        try {
          const c = await toCanvas(clone, { pixelRatio: small ? 1.5 : 3, width: 794, height: 1123, backgroundColor: "#ffffff", fontEmbedCSS, cacheBust: false });
          const d = c.toDataURL("image/jpeg", small ? 0.85 : 0.95); c.width = 0; c.height = 0; return d;
        } finally { holder.remove(); }
      };
      const withTimeout = (pr: Promise<string>) => Promise.race([pr, new Promise<string>((_, rej) => setTimeout(() => rej(new Error("timeout")), 30000))]);
      for (let p = 0; p < parts; p++) {
        const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
        const end = Math.min(els.length, (p + 1) * PART);
        for (let i = p * PART; i < end; i++) {
          setBusy(`${parts > 1 ? `অংশ ${p + 1}/${parts} • ` : ""}পাতা ${i + 1}/${els.length}`);
          let img = "";
          try { img = await withTimeout(render(els[i])); }
          catch { try { img = await withTimeout(render(els[i])); } catch { alert(`পাতা ${i + 1} তৈরি করা গেল না। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।`); return; } }
          if (i > p * PART) pdf.addPage();
          pdf.addImage(img, "JPEG", 0, 0, 210, 297, undefined, "NONE");
          await new Promise((r) => setTimeout(r, 0));
        }
        pdf.save(small ? "Printing-Press-Handbook-small.pdf" : `Printing-Press-Handbook-part-${p + 1}.pdf`);
        await new Promise((r) => setTimeout(r, 800));
      }
    } finally { setBusy(""); }
  };

  const pno = useMemo(() => { const m: Record<string, number> = {}; pages.forEach((pg, i) => { if (pg.head && m[String(pg.ch)] == null) m[String(pg.ch)] = i + 1; pg.items.forEach((it) => { if (m[it.key] == null) m[it.key] = i + 1; }); }); return m; }, [pages]);
  const chHead = (ci: number) => { const c = BOOK_CHAPTERS[ci];
    if (!c.no) return <div className={c.titlePage ? "bk-chead bk-tp" : "bk-chead"}><h2>{c.title}</h2></div>;
    return <div className="bk-chead bk-co">
      <div className="bk-co-no">অধ্যায় {c.no}</div>
      <div className="bk-co-title">{c.title}</div>
    </div>; };

  return (
    <div className="bk-root" data-no-tx>
      <div className="bk-bar">
        <span>বইয়ের পাতা — {pages.length + 1} পৃষ্ঠা</span>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setEditing((v) => !v)}>{editing ? "সম্পাদনা শেষ" : "লেখা বদলান"}</button>
          <button onClick={() => window.print()}>Print</button>
          <button onClick={() => download(false)} disabled={!!busy}>{busy || "হাই কোয়ালিটি PDF (ভাগে ভাগে)"}</button>
          <button onClick={() => download(true)} disabled={!!busy}>ছোট PDF (মোবাইল)</button>
        </div>
      </div>

      <section className="bk-page bk-cover">
        <img src={coverBg} alt="" className="bk-cover-bg" />
        <div className="bk-cover-top">
          <h1>PRINTING PRESS</h1>
          <div className="bk-strip bk-s1">PRODUCTION</div>
          <div className="bk-strip bk-s2">HANDBOOK</div>
          <p className="bk-sub">From Graphic Design to Commercial Offset Press &amp; Packaging</p>
        </div>
        <div className="bk-badge"><img src={cashIcon} alt="" className="bk-cash" /> Learn the Printing Press Business — Turn Skills into Real Income</div>
        <div className="bk-icons">{ICONS.map(({ I, t }) => (<div key={t}><I strokeWidth={1.6} /><span>{t}</span></div>))}</div>
        <div className="bk-foot">PRECISION • QUALITY • PROFITABILITY</div>
      </section>

      <div className="bk-measure bk-content" ref={measure} aria-hidden>
        {BOOK_CHAPTERS.map((_, ci) => <div data-h={ci} key={`h${ci}`}>{chHead(ci)}</div>)}
        {items.map((it) => <div data-m key={`${it.key}-${it.row ?? ""}`}><BlockView it={it} edits={edits} editing={false} onEdit={onEdit} /></div>)}
      </div>

      {pages.map((pg, i) => { const c = BOOK_CHAPTERS[pg.ch];
        if (c.titlePage) { const bl = c.blocks as any[]; const ps = bl.filter((b) => b.t === "p"); const tx = (k: number) => edits[`${pg.ch}.${k}`] ?? bl[k].x;
          const idx = (b: any) => bl.indexOf(b);
          return (
        <section key={i} className="bk-page bk-inner">
          <img src={frame} alt="" className="bk-frame" />
          <div className="bk-tpage">
            <div className="bk-tp-band"><div className="bk-tp-en">PRINTING PRESS</div><div className="bk-tp-en2">PRODUCTION HANDBOOK</div></div>
            {bl[0]?.t === "h" && <h2 className="bk-tp-h">{tx(0)}</h2>}
            {ps[0] && <p className="bk-tp-p">{tx(idx(ps[0]))}</p>}
            <div className="bk-tp-grid">{[[Monitor,"ডিজাইন ও প্রি-প্রেস"],[FileText,"কাগজ ও কাটিং"],[Layers,"CTP প্লেট"],[Printer,"অফসেট ছাপা"],[Scissors,"ফিনিশিং"],[Package,"প্যাকেজিং"]].map(([I,t]: any) => <div key={t}><I strokeWidth={1.6} /><span>{t}</span></div>)}</div>
            {bl.filter((b) => b.t === "quote").map((b) => <blockquote key={idx(b)} className="bk-tp-q"><BookOpen />{tx(idx(b))}</blockquote>)}
            <div className="bk-tp-cards">{ps.slice(1).map((b, j) => { const I = j ? Users : User; return <div key={j}><I />{tx(idx(b))}</div>; })}</div>
          </div>
          <div className="bk-num">{bnNum(i + 1)}</div>
        </section>); }
        return (
        <section key={i} className="bk-page bk-inner">
          <img src={frame} alt="" className="bk-frame" />
          <div className="bk-run">{c.no ? `অধ্যায় ${c.no} • ${c.title}` : c.title}</div>
          <div className="bk-content">
            {pg.head && chHead(pg.ch)}
            {pg.items.map((it) => <div className="bk-blk" key={`${it.key}-${it.row ?? ""}`}><BlockView it={it} edits={edits} editing={editing} onEdit={onEdit} pno={pno} /></div>)}
          </div>
          <div className="bk-num">{bnNum(i + 1)}</div>
        </section>
      ); })}
    </div>
  );
}
