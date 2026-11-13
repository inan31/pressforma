import { useEffect } from "react";
import coverBg from "@/assets/book-cover-bg.jpg";
import frame from "@/assets/book-inner-frame.png.asset.json";
import { Monitor, Palette, Printer, Layers, Package, BadgeDollarSign } from "lucide-react";
import { BOOK_PAGES } from "@/lib/book/content";
import "./book-studio.css";

const ICONS = [
  { I: Monitor, t: "প্রি-প্রেস ও ডিজাইন" },
  { I: Palette, t: "কালার ম্যানেজমেন্ট" },
  { I: Printer, t: "অফসেট প্রিন্টিং" },
  { I: Layers, t: "ফোল্ডিং ও ফিনিশিং" },
  { I: Package, t: "প্যাকেজিং" },
];

export default function BookStudio() {
  useEffect(() => {
    const m = document.createElement("meta");
    m.name = "robots"; m.content = "noindex,nofollow";
    document.head.appendChild(m);
    return () => { m.remove(); };
  }, []);
  return (
    <div className="bk-root" data-no-tx>
      <div className="bk-bar">
        <span>বইয়ের পাতা — {BOOK_PAGES.length + 1} পৃষ্ঠা</span>
        <button onClick={() => window.print()}>PDF ডাউনলোড</button>
      </div>

      <section className="bk-page bk-cover">
        <img src={coverBg} alt="" className="bk-cover-bg" />
        <div className="bk-cover-top">
          <h1>PRINTING PRESS</h1>
          <div className="bk-strip bk-s1">PRODUCTION</div>
          <div className="bk-strip bk-s2">HANDBOOK</div>
          <p className="bk-sub">গ্রাফিক ডিজাইন থেকে কমার্শিয়াল অফসেট প্রেস ও প্যাকেজিং</p>
        </div>
        <div className="bk-badge"><BadgeDollarSign /> প্রিন্টিং প্রেসের ব্যবসা শিখুন — লাখ টাকার কাজ নিজেই করুন</div>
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
