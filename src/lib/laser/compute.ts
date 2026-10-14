// Colour laser / photocopy calculator — pure engine. Priced per cut sheet (one side / both sides),
// no plates or colour counts. Never touches press/segment engines. Sizes are inches.
import { fitCount, coverSize } from "./geometry";
import { bookPlan } from "./bookPlan";
export { fitCount } from "./geometry";

export type LaserPaper = { id: string; name: string; kind: "offset" | "art" | "sticker"; w: number; h: number; one: number; two: number };
export type LaserRates = { papers: LaserPaper[]; bwOne: number; bwTwo: number; lamPerSheet: number; bindings: { id: string; name: string; rate: number }[] };
export type SheetItem = { id: string; name: string; w: string; h: string; qty: string; sides: "1" | "2" };
export type Layout = { margin: number; gap: number; wastePct: number };

export const parseNum = (v: string | number | undefined) => {
  const n = parseFloat(String(v ?? "").replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/।/g, "."));
  return Number.isFinite(n) ? n : 0;
};

export type SheetLine = { id: string; name: string; w: number; h: number; qty: number; sides: 1 | 2; ups: number; cols: number; rows: number; turned: boolean; sheets: number; wasteSheets: number; rate: number; cost: number };

/** Each item is printed on its own sheets of the chosen paper. */
export function computeSheets(items: SheetItem[], paper: Pick<LaserPaper, "w" | "h" | "one" | "two">, lay: Layout) {
  const lines: SheetLine[] = [];
  for (const it of items) {
    const w = parseNum(it.w), h = parseNum(it.h), qty = Math.max(0, Math.round(parseNum(it.qty)));
    if (!(w > 0 && h > 0 && qty > 0)) continue;
    const sides: 1 | 2 = it.sides === "2" ? 2 : 1;
    const f = fitCount(paper.w, paper.h, w, h, lay.margin, lay.gap);
    const base = f.ups ? Math.ceil(qty / f.ups) : 0;
    const wasteSheets = base ? Math.ceil(base * Math.max(0, lay.wastePct) / 100) : 0;
    const sheets = base + wasteSheets;
    const rate = sides === 2 ? (paper.two || paper.one * 2) : paper.one;
    lines.push({ id: it.id, name: it.name, w, h, qty, sides, ...f, sheets, wasteSheets, rate, cost: Math.round(sheets * rate * 100) / 100 });
  }
  const sheets = lines.reduce((a, l) => a + l.sheets, 0);
  const cost = Math.round(lines.reduce((a, l) => a + l.cost, 0) * 100) / 100;
  return { lines, sheets, cost, fits: lines.every((l) => l.ups > 0) };
}

/** Cheapest paper of the same kind for these items (only papers where every item fits). */
export function comparePapers(items: SheetItem[], papers: LaserPaper[], kind: LaserPaper["kind"], lay: Layout) {
  return papers.filter((p) => p.kind === kind)
    .map((p) => ({ paper: p, ...computeSheets(items, p, lay) }))
    .filter((x) => x.lines.length && x.fits)
    .sort((a, b) => a.cost - b.cost);
}

export type BookInput = {
  pages: number; bookW: number; bookH: number; copies: number; duplex: boolean;
  mode: "color" | "bw" | "mixed"; colorPages: number;
  inner: Pick<LaserPaper, "w" | "h" | "one" | "two">;
  bwOne: number; bwTwo: number;
  cover?: { paper: Pick<LaserPaper, "w" | "h" | "one" | "two">; sides: 1 | 2; lam: boolean; lamPerSheet: number } | null;
  bindingRate: number;
  arrangement?: "cut" | "fold"; colorPageNumbers?: string; margin?: number; gap?: number;
  spineMm?: number; coverBleedMm?: number;
};

/** Sheets for `p` pages when `ups` pages fit on one side of a sheet. */
function pageSheets(p: number, ups: number, duplex: boolean) {
  if (p <= 0 || ups <= 0) return { faces: 0, sheets: 0, two: 0, one: 0 };
  const faces = Math.ceil(p / ups);
  const sheets = duplex ? Math.ceil(faces / 2) : faces;
  const two = duplex ? Math.floor(faces / 2) : 0;
  return { faces, sheets, two, one: sheets - two };
}

export function computeBook(b: BookInput) {
  const pages = Math.max(0, Math.round(b.pages)), copies = Math.max(0, Math.round(b.copies));
  const plan = bookPlan(b);
  const colorPages = plan.colorCount;
  const bwPages = pages - colorPages;
  const ups = fitCount(b.inner.w, b.inner.h, b.bookW, b.bookH).ups;
  const leaves = b.duplex ? Math.ceil(pages / 2) : pages;
  const c = pageSheets(colorPages, ups, b.duplex), k = pageSheets(bwPages, ups, b.duplex);
  const colorEach = c.two * (b.inner.two || b.inner.one * 2) + c.one * b.inner.one;
  const bwEach = k.two * (b.bwTwo || b.bwOne * 2) + k.one * b.bwOne;
  const planned = b.arrangement === "fold" || !!b.colorPageNumbers?.trim() || !!b.margin || !!b.gap;
  const innerEach = Math.round((planned ? plan.costEach : colorEach + bwEach) * 100) / 100;
  const cover = coverSize(b.bookW, b.bookH, b.spineMm, b.coverBleedMm);
  let coverUps = 0, coverSheets = 0, coverCost = 0, lamCost = 0;
  if (b.cover) {
    coverUps = fitCount(b.cover.paper.w, b.cover.paper.h, cover.printW, cover.printH).ups;
    coverSheets = coverUps ? Math.ceil(copies / coverUps) : 0;
    coverCost = coverSheets * (b.cover.sides === 2 ? (b.cover.paper.two || b.cover.paper.one * 2) : b.cover.paper.one);
    lamCost = b.cover.lam ? coverSheets * b.cover.lamPerSheet : 0;
  }
  const binding = copies * b.bindingRate;
  const inner = innerEach * copies;
  const total = Math.round((inner + coverCost + lamCost + binding) * 100) / 100;
  return {
    pages, copies, colorPages, bwPages, ups: planned ? plan.fit.ups * (b.arrangement === "fold" ? 2 : 1) : ups, leaves, plan, cover,
    colorSheetsEach: planned ? plan.sheets.filter(s => s.color).length : c.sheets, bwSheetsEach: planned ? plan.sheets.filter(s => s.bw).length : k.sheets, innerEach,
    colorSheets: (planned ? plan.sheets.filter(s => s.color).length : c.sheets) * copies, bwSheets: (planned ? plan.sheets.filter(s => s.bw).length : k.sheets) * copies, inner: Math.round(inner * 100) / 100,
    innerSheets: (planned ? plan.sheets.length : c.sheets + k.sheets) * copies,
    coverUps, coverSheets, coverCost, lamCost, binding, total,
    perCopy: copies ? Math.round((total / copies) * 100) / 100 : 0,
    fits: (planned ? plan.fit.ups > 0 : ups > 0) && plan.valid && (!b.cover || coverUps > 0),
    offsetHint: copies >= 300,
  };
}
