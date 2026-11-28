// Run with: bun run src/lib/diary/__tests__/audit-rules.test.ts
// Rules verified during the Diary/Notebook/Calendar international audit:
// 1. Front-only (back = "0") parts in same/pair/cycle modes price as single-side (never double passes or double plates).
// 2. Alternating 2-design ("pair") forma priced as 1-plate Work-and-Turn reports Work-and-Turn in cut text (never "separate plates").
// 3. Large 1-up loose-leaf notebooks fall back cleanly instead of failing every machine.
import { compareDiary, diaryCutText, emptyDiary } from "../compute";

const eq = (v: unknown, w: unknown, m: string) => {
  if (v !== w) throw new Error(`${m}: expected ${w}, got ${v}`);
  console.log("pass", m);
};

const MS = [
  { id: "gto", name: "GTO", w: 13, h: 19, plateRate: "250", printRate: "300", enabled: true },
  { id: "demai", name: "Demai", w: 18, h: 23, plateRate: "300", printRate: "400", enabled: true },
  { id: "dd", name: "Double Demai", w: 23, h: 36, plateRate: "500", printRate: "700", enabled: true },
];

const base = {
  ...emptyDiary(), pageW: "5.5", pageH: "8.5", copies: "500",
  sheetW: "23", sheetH: "36", sheetPrice: "8", total: "0",
};

// 1a) Front-only loose same (40p = 20 leaves, 500 copies, 2+0 colours): single-side, 2 plates, 1250 press sheets -> 2 blocks (not 3).
const looseSameFo = {
  ...base, binding: "loose" as const,
  book: [{ pages: "40", paper: -1, name: "FrontOnly", front: "2", back: "0", sides: "front" as const, designMode: "same" as const, designId: "A" }],
};
const lsCard = compareDiary(looseSameFo, MS)[0];
const lsLine = lsCard.parts![0].card.inner!.lines[0];
eq(lsLine.seg?.printMode, "single", "front-only loose same uses single-side printMode");
eq(lsLine.plates, 2, "front-only loose same 2+0 = 2 plates");
eq(lsLine.printCost, 2 * 2 * 400, "front-only loose same 1250 sheets = 2 blocks (not 2500/3 blocks)");
eq(diaryCutText(lsCard.parts![0].state, lsLine, false).includes("do not turn the sheet"), true, "front-only loose cut text says do not turn");

// 1b) Front-only loose 3-design cycle (2+0 colours): 2 plates per design (6 total, not 12!).
const looseCycFo = {
  ...base, binding: "loose" as const,
  book: [{ pages: "40", paper: -1, name: "FrontCyc", front: "2", back: "0", sides: "front" as const, designMode: "cycle" as const, cycleCount: 3 as const, designId: "A" }],
};
const lcCard = compareDiary(looseCycFo, MS)[0];
const lcLines = lcCard.parts![0].card.inner!.lines;
eq(lcLines.every((l) => l.seg?.printMode === "single" && l.plates === 2), true, "front-only loose 3-cycle = 2 plates per design (single-side)");

// 1c) Front-only forma same (40p, 2+0 colours): single pass, never double-pass printing charge.
const formaSameFo = {
  ...base, binding: "forma" as const,
  book: [{ pages: "40", paper: -1, name: "FrontForma", front: "2", back: "0", sides: "front" as const, designMode: "same" as const, designId: "A" }],
};
const fsCard = compareDiary(formaSameFo, MS)[0];
const fsLine = fsCard.parts![0].card.inner!.lines[0];
eq(fsLine.plates, 2, "front-only forma same 2+0 = 2 plates");
eq(fsLine.printCost, 2 * Math.ceil(fsLine.pressSheets / 1000) * Number(fsLine.machine.printRate), "front-only forma same bills single pass only");
eq(diaryCutText(fsCard.parts![0].state, fsLine, true).includes("কাগজ ঘোরাবেন না"), true, "front-only forma cut text says do not turn");

// 2) Pair (2 alternating designs) forma priced with 1 plate Work-and-Turn must report Work-and-Turn in cut text.
const pairForma = {
  ...emptyDiary(), pageW: "5.5", pageH: "8.5", copies: "500", binding: "forma" as const,
  sheetW: "23", sheetH: "36", sheetPrice: "8", total: "96", innerFront: "1", innerBack: "1", designMode: "pair" as const,
};
const pfLine = compareDiary(pairForma, MS)[0].inner!.lines[0];
eq(pfLine.plates, 1, "pair forma uses 1 shared Work-and-Turn plate");
eq(diaryCutText(pairForma, pfLine, true).includes("Work-and-Turn"), true, "pair forma Bangla cut text reports Work-and-Turn (not separate plates)");
eq(diaryCutText(pairForma, pfLine, false).includes("Work-and-Turn"), true, "pair forma English cut text reports Work-and-Turn");

// 3) Large 15x20 loose-leaf notebook on 23x36 paper (1-up) must price cleanly instead of returning all machines impossible.
const largeLoose = {
  ...emptyDiary(), pageW: "15", pageH: "20", copies: "500", binding: "loose" as const,
  sheetW: "23", sheetH: "36", sheetPrice: "10", total: "40", innerFront: "1", innerBack: "1", designMode: "same" as const,
};
const llCards = compareDiary(largeLoose, MS);
eq(llCards.some((c) => c.ok && c.total > 0), true, "large 1-up loose-leaf notebook prices via fallback instead of dead-ending");
console.log("Diary audit rules passed");