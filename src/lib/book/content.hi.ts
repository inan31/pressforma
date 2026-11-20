// Hindi edition (Book Studio 3). Built on the English edition: same chapters, block counts and diagrams.
// A chapter whose Hindi file has a different block count falls back to English so figures stay aligned.
import { type Block, type Chapter } from "./content";
import { BOOK_CHAPTERS_EN } from "./content.en";
import front from "./hi/front";
import ch1 from "./hi/ch1"; import ch2 from "./hi/ch2"; import ch3 from "./hi/ch3"; import ch4 from "./hi/ch4"; import ch5 from "./hi/ch5";
import ch6 from "./hi/ch6"; import ch7 from "./hi/ch7"; import ch8 from "./hi/ch8"; import ch9 from "./hi/ch9"; import ch10 from "./hi/ch10";
import ch11 from "./hi/ch11"; import ch12 from "./hi/ch12"; import ch13 from "./hi/ch13"; import ch14 from "./hi/ch14";

export const BLOCKS_HI: Record<string, Block[]> = { "1": ch1, "2": ch2, "3": ch3, "4": ch4, "5": ch5, "6": ch6, "7": ch7, "8": ch8, "9": ch9, "10": ch10, "11": ch11, "12": ch12, "13": ch13, "14": ch14 };

const CH_TITLES: Record<string, string> = {
  "1": "कमर्शियल प्रिंटिंग और प्रीप्रेस की दुनिया", "2": "कागज़, बोर्ड और शीट कटिंग", "3": "प्रीप्रेस आउटपुट, CTP plate और कलर सेपरेशन",
  "4": "ऑफसेट प्रिंटिंग मशीनें, उनका काम और plate साइज़", "5": "Plate imposition के बुनियादी नियम", "6": "फ्लैट कमर्शियल काम की सेटिंग (कदम-दर-कदम)",
  "7": "फोल्डिंग वाले काम और ब्रोशर की सेटिंग", "8": "किताब, नोटबुक और डायरी का imposition (Signatures)", "9": "किताब के कवर की सेटिंग और spine साइज़",
  "10": "पैकेजिंग, die-cutting और कार्टन बनाना", "11": "फिनिशिंग, सरफेस कोटिंग और खास प्रिंटिंग", "12": "प्रीप्रेस चेकलिस्ट और अंतरराष्ट्रीय मानक", "13": "प्रेस की आम समस्याएं और उनका हल (Troubleshooting)", "14": "प्रिंटिंग शब्दकोश",
};

export const BOOK_CHAPTERS_HI: Chapter[] = BOOK_CHAPTERS_EN.map((c, i) => {
  const title = (c.no && CH_TITLES[c.no]) || front.titles[i] || c.title;
  if (c.title === "Contents") return { ...c, title: "विषय सूची", blocks: [] as Block[] };
  if (!c.no) { const fb = front.blocks[i]; return { ...c, title, blocks: fb && fb.length === c.blocks.length ? fb : c.blocks }; }
  const hi = BLOCKS_HI[c.no];
  return { ...c, title, blocks: hi && hi.length === c.blocks.length ? hi : c.blocks };
});

(() => {
  const toc = BOOK_CHAPTERS_HI.find((c) => c.title === "विषय सूची");
  if (!toc) return;
  BOOK_CHAPTERS_HI.forEach((c, ci) => {
    if (!c.no) return;
    toc.blocks.push({ t: "tc", lv: 0, x: `अध्याय ${c.no}: ${c.title}`, ref: String(ci) });
    c.blocks.forEach((b, bi) => {
      if (b.t === "h" && /^[0-9]+\.[0-9]+/.test(b.x.trim())) toc.blocks.push({ t: "tc", lv: 1, x: b.x.trim(), ref: `${ci}.${bi}` });
    });
  });
})();
