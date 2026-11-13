import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { toJpeg } from "html-to-image";
import { jsPDF } from "jspdf";
import coverBg from "@/assets/book-cover-v3.jpg";
import cashIcon from "@/assets/cash-dollar-icon.png";
import frame from "@/assets/book-inner-frame-v2.jpg";
import { Monitor, Palette, Printer, Layers, Package } from "lucide-react";
import { BOOK_CHAPTERS, type Block } from "@/lib/book/content";
import "./book-studio.css";

const ICONS = [
  { I: Monitor, t: "Pre-Press & Design" },
  { I: Palette, t: "Color Management" },
  { I: Printer, t: "Offset Printing" },
  { I: Layers, t: "Folding & Finishing" },
  { I: Package, t: "Packaging" },
];
const EDIT_KEY = "book-edits-bn";
const bnNum = (n: number) => String(n);

type Item = { key: string; ch: number; b: Block; fig?: number; first?: boolean };

function BlockView({ it, edits, editing, onEdit }: { it: Item; edits: Record<string, string>; editing: boolean; onEdit: (k: string, v: string) => void }) {
  const b = it.b;
  const txt = (k: string, v: string) => edits[k] ?? v;
  const ed = (k: string) => editing ? { contentEditable: true, suppressContentEditableWarning: true, onBlur: (e: React.FocusEvent<HTMLElement>) => onEdit(k, e.currentTarget.innerText) } : {};
  if (b.t === "h") return <h3 {...ed(it.key)}>{txt(it.key, b.x)}</h3>;
  if (b.t === "p") return <p {...ed(it.key)}>{txt(it.key, b.x)}</p>;
  if (b.t === "li") return <div className="bk-li"><span>•</span><span {...ed(it.key)}>{txt(it.key, b.x)}</span></div>;
  if (b.t === "fig") return <div className="bk-fig" style={{ height: `${b.h ?? 60}mm` }}><b>ছবি {bnNum(it.fig!)}</b>{b.x && <span>{b.x}</span>}</div>;
  if (b.t === "table") return (
    <table className="bk-table"><tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => { const k = `${it.key}.${i}.${j}`; const T = i === 0 ? "th" : "td"; return <T key={j} {...ed(k)}>{txt(k, c)}</T>; })}</tr>)}</tbody></table>
  );
  return <div className="bk-flow">{b.items.map((s, i) => { const k = `${it.key}.${i}`; return <span key={i} className="bk-flow-i"><span className="bk-box" {...ed(k)}>{txt(k, s)}</span>{i < b.items.length - 1 && <span className="bk-arrow">→</span>}</span>; })}</div>;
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
    BOOK_CHAPTERS.forEach((c, ci) => c.blocks.forEach((b, bi) => out.push({ key: `${ci}.${bi}`, ch: ci, b, fig: b.t === "fig" ? ++fig : undefined, first: bi === 0 })));
    return out;
  }, []);

  // Measure every block, then fill A4 pages; each chapter starts on a new page.
  const measure = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<{ ch: number; items: Item[]; head: boolean }[]>([]);
  useLayoutEffect(() => {
    const el = measure.current; if (!el) return;
    const run = () => {
      const mm = el.getBoundingClientRect().width / 166; // content width = 166mm
      const pageH = 232 * mm, headH = (el.querySelector(".bk-chead") as HTMLElement)?.offsetHeight ?? 0;
      const hs = Array.from(el.querySelectorAll<HTMLElement>("[data-m]")).map((n) => n.offsetHeight + 3 * mm);
      const res: { ch: number; items: Item[]; head: boolean }[] = []; let used = 0;
      items.forEach((it, i) => {
        if (it.first) { res.push({ ch: it.ch, items: [], head: true }); used = headH; }
        const cur = res[res.length - 1];
        if (used + hs[i] > pageH && cur.items.length) { res.push({ ch: it.ch, items: [], head: false }); used = 0; }
        res[res.length - 1].items.push(it); used += hs[i];
      });
      setPages(res);
    };
    run(); document.fonts?.ready.then(run);
  }, [items, edits]);

  const download = async () => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".bk-page"));
    const pdf = new jsPDF({ unit: "mm", format: "a4" });
    try {
      for (let i = 0; i < els.length; i++) {
        setBusy(`তৈরি হচ্ছে… ${i + 1}/${els.length}`);
        const holder = document.createElement("div"); holder.setAttribute("data-no-tx", "");
        holder.style.cssText = "position:fixed;left:-10000px;top:0;width:794px;height:1123px;";
        const clone = els[i].cloneNode(true) as HTMLElement;
        clone.style.cssText = "margin:0;box-shadow:none;transform:none;width:794px;height:1123px;";
        holder.appendChild(clone); document.body.appendChild(holder);
        let img = "";
        try { img = await toJpeg(clone, { pixelRatio: 3, quality: 0.95, width: 794, height: 1123, backgroundColor: "#ffffff" }); }
        finally { holder.remove(); }
        if (i) pdf.addPage();
        pdf.addImage(img, "JPEG", 0, 0, 210, 297);
      }
      pdf.save("Printing-Press-Handbook.pdf");
    } finally { setBusy(""); }
  };

  const chHead = (ci: number) => { const c = BOOK_CHAPTERS[ci]; return <div className="bk-chead">{c.no && <div className="bk-chno">অধ্যায় {c.no}</div>}<h2>{c.title}</h2></div>; };

  return (
    <div className="bk-root" data-no-tx>
      <div className="bk-bar">
        <span>বইয়ের পাতা — {pages.length + 1} পৃষ্ঠা</span>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setEditing((v) => !v)}>{editing ? "সম্পাদনা শেষ" : "লেখা বদলান"}</button>
          <button onClick={() => window.print()}>Print</button>
          <button onClick={download} disabled={!!busy}>{busy || "PDF Download"}</button>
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
        {chHead(0)}
        {items.map((it) => <div data-m key={it.key}><BlockView it={it} edits={edits} editing={false} onEdit={onEdit} /></div>)}
      </div>

      {pages.map((pg, i) => { const c = BOOK_CHAPTERS[pg.ch]; return (
        <section key={i} className="bk-page bk-inner">
          <img src={frame} alt="" className="bk-frame" />
          <div className="bk-run">{c.no ? `অধ্যায় ${c.no} • ${c.title}` : c.title}</div>
          <div className="bk-content">
            {pg.head && chHead(pg.ch)}
            {pg.items.map((it) => <div className="bk-blk" key={it.key}><BlockView it={it} edits={edits} editing={editing} onEdit={onEdit} /></div>)}
          </div>
          <div className="bk-num">{bnNum(i + 1)}</div>
        </section>
      ); })}
    </div>
  );
}
