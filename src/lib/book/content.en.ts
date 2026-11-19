// English edition (Book Studio 2). Same chapter order and block shape as content.ts.
// Chapters not translated yet fall back to the Bangla blocks so the book stays complete
// while translation goes phase by phase. Never mutate the Bangla chapter objects.
import { BOOK_CHAPTERS, type Block, type Chapter } from "./content";
import ch1 from "./en/ch1";
import ch2 from "./en/ch2";
import ch3 from "./en/ch3";
import ch4 from "./en/ch4";
import ch5 from "./en/ch5";
import ch6 from "./en/ch6";
import ch7 from "./en/ch7";
import ch8 from "./en/ch8";
import ch9 from "./en/ch9";
import ch10 from "./en/ch10";
import ch11 from "./en/ch11";
import ch12 from "./en/ch12";
import ch13 from "./en/ch13";
import ch14 from "./en/ch14";

// Translated chapter bodies; must keep the Bangla block count so edits and figures line up.
const BLOCKS_EN: Record<string, Block[]> = { "1": ch1, "2": ch2, "3": ch3, "4": ch4, "5": ch5, "6": ch6, "7": ch7, "8": ch8, "9": ch9, "10": ch10, "11": ch11, "12": ch12, "13": ch13, "14": ch14 };

const TITLES: Record<string, string> = {
  "1": "The World of Commercial Printing and Prepress",
  "2": "Paper, Board and Sheet Cutting",
  "3": "Prepress Output, CTP Plates and Colour Separation",
  "4": "Offset Printing Machines, How They Work and Plate Sizes",
  "5": "The Basic Rules of Plate Imposition",
  "6": "Setting Up Flat Commercial Jobs (Step-by-Step Guide)",
  "7": "Folding Jobs and Brochure Setup",
  "8": "Book, Notebook and Diary Imposition (Signatures)",
  "9": "Book Cover Setup and Spine Size",
  "10": "Packaging, Die-Cutting and Carton Making",
  "11": "Finishing, Surface Coating and Special Printing",
  "12": "Prepress Checklist and International Standards",
  "13": "Common Press Problems and Solutions (Troubleshooting)",
  "14": "Printing Glossary",
};

const TITLE_PAGE: Block[] = [
  { t: "h", x: "A Practical Handbook of Commercial Printing and Prepress" },
  { t: "p", x: "A complete hands-on guide to prepress layout, CTP plate imposition, sheet-fed offset printing, cutting, folding, binding and packaging die design" },
  { t: "quote", x: "From the design on your screen to the floor of the print shop" },
  { t: "p", x: "Author: Inan Mohammad — Owner, Sun Printing & Packaging" },
  { t: "p", x: "With help from: senior press technicians and prepress experts with 20 years of experience" },
  { t: "note", title: "Copyright and Publishing Information", x: "First Edition: 2026  •  © 2026 INAN MOHAMMAD  •  All rights reserved\nNo part of this book — its layout, writing, tables or original diagrams — may be copied, photocopied, scanned, reprinted, posted online, sold or used to train AI models without written permission from the author. Short parts may be quoted for reviews if the source is named.\nTrademarks: Heidelberg, Komori, Ryobi/RMGT, Sakurai, Hamada, Polar, Konica Minolta, ECOOGRAPHIX, Adobe, Kodak, Esko and other names belong to their owners. They are mentioned only to help readers learn. The author has no link, sponsorship or approval from any of these companies." },
  { t: "note", title: "Disclaimer", x: "This book is made only for education and sharing knowledge. It is written from the help and experience of many graphic designers and press and prepress operators. Some general facts were checked against makers' published machine data and open industry guides, then written in the author's own words. Many pictures were made with the help of AI and drawing tools, under the author's direction, only to explain ideas — they are not exact photos of any company's real machine. The topics, calculations and experience are the author's; AI tools helped to organise the text and translate it into English, and the author checked the result. This is general printing knowledge; the author does not claim to own it alone. Prices, rates and sizes are examples only — they change by place and time. The author and publisher are not responsible for any loss from using them. If any part belongs to someone else, please tell us and it will be corrected, credited or removed in the next edition. Always follow the maker's manual and safety rules when working with machines, chemicals and sharp cutters.\nIf you find a mistake, have a correction or suggestion, or any other question, please email: info@printingsun.com" },
  { t: "note", title: "Dedication", x: "To every print worker, machine operator, designer and prepress operator, whose hands bring paper to life every day — and to every new learner who wants to learn the craft of printing." },
];

const AUTHOR_NOTE: Block[] = [
  { t: "quote", x: "A computer screen shows pixels made of light. A heavy printing press uses thousands of pounds of pressure to put four colours of real, wet ink onto paper." },
  { t: "p", x: "After two busy decades on the press floor, one fact is very clear: 90 percent of the most costly mistakes in a print shop happen before the plate ever reaches the machine — at the prepress table." },
  { t: "p", x: "One missing 3 mm bleed, a gripper margin on the wrong side, a Work and Turn plate with the head upside down, or a spine that is 2 mm wrong — any one of these can waste hundreds of reams of paper and the client's valuable time in a moment." },
  { t: "p", x: "In many countries, design schools and computer centres only teach how to make pictures look good in Illustrator or Photoshop. Almost no one teaches what happens in the print shop after the file is saved:" },
  { t: "li", x: "How does the metal gripper of a 4-colour offset press pull the paper?" },
  { t: "li", x: "Why must folding cards and brochures be laid out head-to-head?" },
  { t: "li", x: "How are dots burned onto a CTP plate, and why must you leave a gripper (GP) and pin margin?" },
  { t: "li", x: "How do you nest (interlock) dies on a packaging sheet to save paper?" },
  { t: "p", x: "This is not a theory book. It comes straight from real work on the press floor, in CTP houses, at the cutting table and in binding shops. It explains, in simple words, the real rules of machines such as the Heidelberg Speedmaster, Komori, Ryobi, Hamada, Polar cutters and Bobst die-cutters." },
  { t: "p", x: "If you are a graphic designer, prepress operator, press manager or printing business owner, this handbook can be your trusted partner for your whole working life." },
  { t: "note", title: "About the Author", x: "Inan Mohammad\nOwner, Sun Printing & Packaging\nDhaka, Bangladesh" },
];

const REFERENCES: Block[] = [
  { t: "li", x: "Makers' published machine data: Heidelberger Druckmaschinen AG (heidelberg.com) — Speedmaster series; Komori Corporation (komori.com) — Lithrone series; Ryobi MHI Graphic Technology / RMGT (rmgt.co.jp); Sakurai Graphic Systems (sakurai-gs.co.jp); Konica Minolta (konicaminolta.com) — AccurioPress digital presses; ECOOGRAPHIX (ecoographix.com) — CTP platesetters." },
  { t: "li", x: "International standards: ISO 216 (A and B paper sizes), ISO 12647-2 (colour process control for offset printing), ISO 15930 (PDF/X file format), FOGRA and GRACoL colour references." },
  { t: "li", x: "General help guides from software makers: Adobe (InDesign, Illustrator, Acrobat — PDF/X export), Kodak Prinergy/Preps, Esko ArtPro/Studio." },
  { t: "li", x: "The author's own long years of press and prepress work, and talks with experienced machine operators, designers and CTP operators." },
  { t: "li", x: "All text is in the author's own words; no text or pictures were copied from any book or website. Machine sizes are common values close to the makers' data — they can change by model and year." },
  { t: "li", x: "Information checked: November 2026. New models or size changes will be updated in the next edition." },
];

export const BOOK_CHAPTERS_EN: Chapter[] = BOOK_CHAPTERS.map((c, i) => {
  if (c.titlePage) return { ...c, blocks: TITLE_PAGE };
  if (i === 1) return { title: "A Note from the Author", blocks: AUTHOR_NOTE };
  if (c.title === "সূচিপত্র") return { title: "Contents", blocks: [] as Block[] };
  if (!c.no && /References/.test(c.title)) return { title: "References and Thanks", blocks: REFERENCES };
  const en = c.no ? BLOCKS_EN[c.no] : undefined;
  return { ...c, title: (c.no && TITLES[c.no]) || c.title, blocks: en && en.length === c.blocks.length ? en : c.blocks };
});

(() => {
  const toc = BOOK_CHAPTERS_EN.find((c) => c.title === "Contents");
  if (!toc) return;
  BOOK_CHAPTERS_EN.forEach((c, ci) => {
    if (!c.no) return;
    toc.blocks.push({ t: "tc", lv: 0, x: `Chapter ${c.no}: ${c.title}`, ref: String(ci) });
    c.blocks.forEach((b, bi) => {
      if (b.t === "h" && /^[0-9]+\.[0-9]+/.test(b.x.trim())) toc.blocks.push({ t: "tc", lv: 1, x: b.x.trim(), ref: `${ci}.${bi}` });
    });
  });
})();
