// Book text lives here, chapter by chapter, so an English copy can be added later.
// Block kinds: h (sub-heading), p (paragraph), li (bullet), fig (empty picture box, auto-numbered),
// table (rows; first row = header), flow (boxes joined by arrows, for steps/hierarchy).
export type Block =
  | { t: "h"; x: string }
  | { t: "p"; x: string }
  | { t: "li"; x: string }
  | { t: "fig"; x?: string; h?: number }
  | { t: "table"; rows: string[][] }
  | { t: "flow"; items: string[] };

export type Chapter = { no?: string; title: string; blocks: Block[] };

export const BOOK_CHAPTERS: Chapter[] = [
  {
    title: "সূচিপত্র",
    blocks: [
      { t: "p", x: "পুরো বই বসানোর পরে সূচিপত্র নতুন করে সাজানো হবে।" },
    ],
  },
  {
    no: "নমুনা",
    title: "পরীক্ষার পাতা",
    blocks: [
      { t: "p", x: "আপনার অধ্যায়ের লেখা পাঠালে এখানে একটার পর একটা পাতায় বসানো হবে।" },
      { t: "fig", x: "এখানে ছবি বসবে" },
      { t: "table", rows: [["বিষয়", "উদাহরণ"], ["টেবিল", "এভাবে দেখাবে"]] },
      { t: "flow", items: ["ডিজাইন", "প্লেট", "প্রিন্ট", "ফিনিশিং"] },
    ],
  },
];
