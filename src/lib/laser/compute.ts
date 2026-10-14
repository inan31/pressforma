// Colour laser / photocopy calculator — pure engine. Priced per cut sheet (one side / both sides),
// no plates or colour counts. Never touches press/segment engines. Sizes are inches.

export type LaserPaper = { id: string; name: string; kind: "offset" | "art" | "sticker"; w: number; h: number; one: number; two: number };
export type LaserRates = { papers: LaserPaper[]; bwOne: number; bwTwo: number; lamPerSheet: number; bindings: { id: string; name: string; rate: number }[] };
export type SheetItem = { id: string; name: string; w: string; h: string; qty: string; sides: "1" | "2" };
export type Layout = { margin: number; gap: number; wastePct: number };

export const parseNum = (v: string | number | undefined) => {
  const n = parseFloat(String(v ?? "").replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/।/g, "."));
  return Number.isFinite(n) ? n : 0;
};

/** How many pieces of w×h fit on a W×H sheet (straight or turned, whichever is more). */
export function fitCount(W: number, H: number, w: number, h: number, margin = 0, gap = 0) {
  if (!(W > 0 && H > 0 && w > 0 && h > 0)) return { ups: 0, cols: 0, rows: 0, turned: false };
  const uw = W - 2 * margin, uh = H - 2 * margin;
  const grid = (a: number, b: number) => ({ cols: Math.max(0, Math.floor((uw + gap) / (a + gap))), rows: Math.max(0, Math.floor((uh + gap) / (b + gap))) });
  const s = grid(w, h), t = grid(h, w);
  const su = s.cols * s.rows, tu = t.cols * t.rows;
  return tu > su ? { ups: tu, ...t, turned: true } : { ups: su, ...s, turned: false };
}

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
  const colorPages = b.mode === "color" ? pages : b.mode === "bw" ? 0 : Math.min(pages, Math.max(0, Math.round(b.colorPages)));
  const bwPages = pages - colorPages;
  const ups = fitCount(b.inner.w, b.inner.h, b.bookW, b.bookH).ups;
  const leaves = b.duplex ? Math.ceil(pages / 2) : pages;
  const c = pageSheets(colorPages, ups, b.duplex), k = pageSheets(bwPages, ups, b.duplex);
  const colorEach = c.two * (b.inner.two || b.inner.one * 2) + c.one * b.inner.one;
  const bwEach = k.two * (b.bwTwo || b.bwOne * 2) + k.one * b.bwOne;
  const innerEach = Math.round((colorEach + bwEach) * 100) / 100;
  let coverUps = 0, coverSheets = 0, coverCost = 0, lamCost = 0;
  if (b.cover) {
    coverUps = fitCount(b.cover.paper.w, b.cover.paper.h, b.bookW * 2, b.bookH).ups;
    coverSheets = coverUps ? Math.ceil(copies / coverUps) : 0;
    coverCost = coverSheets * (b.cover.sides === 2 ? (b.cover.paper.two || b.cover.paper.one * 2) : b.cover.paper.one);
    lamCost = b.cover.lam ? coverSheets * b.cover.lamPerSheet : 0;
  }
  const binding = copies * b.bindingRate;
  const inner = innerEach * copies;
  const total = Math.round((inner + coverCost + lamCost + binding) * 100) / 100;
  return {
    pages, copies, colorPages, bwPages, ups, leaves,
    colorSheetsEach: c.sheets, bwSheetsEach: k.sheets, innerEach,
    colorSheets: c.sheets * copies, bwSheets: k.sheets * copies, inner: Math.round(inner * 100) / 100,
    coverUps, coverSheets, coverCost, lamCost, binding, total,
    perCopy: copies ? Math.round((total / copies) * 100) / 100 : 0,
    fits: ups > 0 && (!b.cover || coverUps > 0),
    offsetHint: copies >= 300,
  };
}
