// Urdu edition (Book Studio 4), built on the English edition: same chapters, block counts and diagrams.
// Chapters are translated step by step; a chapter without a matching Urdu file falls back to English.
import { type Block, type Chapter } from "./content";
import { BOOK_CHAPTERS_EN } from "./content.en";
import front from "./ur/front";
import ch1 from "./ur/ch1";
import ch2 from "./ur/ch2";
import ch3 from "./ur/ch3";
import ch4 from "./ur/ch4";
import ch5 from "./ur/ch5";
import ch6 from "./ur/ch6";
import ch7 from "./ur/ch7";
import ch8 from "./ur/ch8";
import ch9 from "./ur/ch9";
import ch10 from "./ur/ch10";
import ch11 from "./ur/ch11";
import ch12 from "./ur/ch12";
import ch13 from "./ur/ch13";
import ch14 from "./ur/ch14";

export const BLOCKS_UR: Record<string, Block[]> = { "1": ch1, "2": ch2, "3": ch3, "4": ch4, "5": ch5, "6": ch6, "7": ch7, "8": ch8, "9": ch9, "10": ch10, "11": ch11, "12": ch12, "13": ch13, "14": ch14 };

const CH_TITLES: Record<string, string> = {
  "1": "کمرشل پرنٹنگ اور پری پریس کی دنیا", "2": "کاغذ، بورڈ اور شیٹ کٹنگ", "3": "پری پریس آؤٹ پٹ، CTP پلیٹ اور کلر سیپریشن",
  "4": "آفسیٹ پرنٹنگ مشینیں، ان کا کام اور پلیٹ سائز", "5": "پلیٹ امپوزیشن کے بنیادی اصول", "6": "فلیٹ کمرشل کام کی سیٹنگ (قدم بہ قدم)",
  "7": "فولڈنگ والے کام اور بروشر کی سیٹنگ", "8": "کتاب، نوٹ بک اور ڈائری کی امپوزیشن (Signatures)", "9": "کتاب کے کور کی سیٹنگ اور اسپائن سائز",
  "10": "پیکیجنگ، ڈائی کٹنگ اور کارٹن بنانا", "11": "فنشنگ، سطح کی کوٹنگ اور خاص پرنٹنگ", "12": "پری پریس چیک لسٹ اور بین الاقوامی معیار", "13": "پریس کے عام مسائل اور ان کا حل (Troubleshooting)", "14": "پرنٹنگ لغت",
};

export const BOOK_CHAPTERS_UR: Chapter[] = BOOK_CHAPTERS_EN.map((c, i) => {
  if (c.title === "Contents") return { ...c, title: "فہرست", blocks: [] as Block[] };
  if (!c.no) { const fb = front.blocks[i]; return { ...c, title: front.titles[i] ?? c.title, blocks: fb && fb.length === c.blocks.length ? fb : c.blocks }; }
  const ur = BLOCKS_UR[c.no];
  return { ...c, title: CH_TITLES[c.no] ?? c.title, blocks: ur && ur.length === c.blocks.length ? ur : c.blocks };
});

(() => {
  const toc = BOOK_CHAPTERS_UR.find((c) => c.title === "فہرست");
  if (!toc) return;
  BOOK_CHAPTERS_UR.forEach((c, ci) => {
    if (!c.no) return;
    toc.blocks.push({ t: "tc", lv: 0, x: `باب ${c.no}: ${c.title}`, ref: String(ci) });
    c.blocks.forEach((b, bi) => {
      if (b.t === "h" && /^[0-9]+\.[0-9]+/.test(b.x.trim())) toc.blocks.push({ t: "tc", lv: 1, x: b.x.trim(), ref: `${ci}.${bi}` });
    });
  });
})();
