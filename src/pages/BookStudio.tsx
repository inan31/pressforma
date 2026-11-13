import { useEffect, useState } from "react";
import { toJpeg } from "html-to-image";
import { jsPDF } from "jspdf";
import coverBg from "@/assets/book-cover-v3.jpg";
import frame from "@/assets/book-inner-frame.png.asset.json";
import { Monitor, Palette, Printer, Layers, Package, Banknote } from "lucide-react";
import { BOOK_PAGES } from "@/lib/book/content";
import "./book-studio.css";

const ICONS = [
  { I: Monitor, t: "Pre-Press & Design" },
  { I: Palette, t: "Color Management" },
  { I: Printer, t: "Offset Printing" },
  { I: Layers, t: "Folding & Finishing" },
  { I: Package, t: "Packaging" },
];

export default function BookStudio() {
  useEffect(() => {
    const m = document.createElement("meta");
    m.name = "robots"; m.content = "noindex,nofollow";
    document.head.appendChild(m);
    return () => { m.remove(); };
  }, []);
    const [busy, setBusy] = useState("");
  const download = async () => {
    const pages = Array.from(document.querySelectorAll<HTMLElement>(".bk-page"));
    const pdf = new jsPDF({ unit: "mm", format: "a4" });
    try {
      for (let i = 0; i < pages.length; i++) {
        setBusy(`তৈরি হচ্ছে… ${i + 1}/${pages.length}`);
        const holder = document.createElement("div");
        holder.style.cssText = "position:fixed;left:-10000px;top:0;width:794px;height:1123px;";
        const clone = pages[i].cloneNode(true) as HTMLElement;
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
  return (
    <div className="bk-root" data-no-tx>
      <div className="bk-bar">
        <span>বইয়ের পাতা — {BOOK_PAGES.length + 1} পৃষ্ঠা</span>
        <div style={{ display: "flex", gap: 8 }}><button onClick={() => window.print()}>Print</button><button onClick={download} disabled={!!busy}>{busy || "PDF Download"}</button></div>
      </div>

      <section className="bk-page bk-cover">
        <img src={coverBg} alt="" className="bk-cover-bg" />
        <div className="bk-cover-top">
          <h1>PRINTING PRESS</h1>
          <div className="bk-strip bk-s1">PRODUCTION</div>
          <div className="bk-strip bk-s2">HANDBOOK</div>
          <p className="bk-sub">From Graphic Design to Commercial Offset Press &amp; Packaging</p>
        </div>
        <div className="bk-badge"><Banknote /> Learn the Printing Press Business — Turn Skills into Real Income</div>
        <div className="bk-for">Who is this book for: Designers • Press Owners • Operators • New Entrepreneurs</div>
        <div className="bk-icons">
          {ICONS.map(({ I, t }) => (<div key={t}><I strokeWidth={1.6} /><span>{t}</span></div>))}
        </div>
        <div className="bk-foot">PRECISION • QUALITY • PROFITABILITY</div>
      </section>

      {BOOK_PAGES.map((pg, i) => (
        <section key={i} className="bk-page bk-inner" style={{ backgroundImage: `url(${frame.url})` }}>
          <div className="bk-content">
            {pg.title && <h2>{pg.title}</h2>}
            {pg.blocks.map((b, j) => b.startsWith("- ") ? <li key={j}>{b.slice(2)}</li> : <p key={j}>{b}</p>)}
          </div>
          <div className="bk-num">{i + 1}</div>
        </section>
      ))}
    </div>
  );
}
