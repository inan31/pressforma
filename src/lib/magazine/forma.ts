// Magazine / book forma costing. Separate from Job.
// Shop rule: in a forma, pages sit edge to edge (no gap), all the same size.
// Per side grid: 4-page = 2×1, 8-page = 2×2, 16-page = 4×2, 32-page = 8×2.
// Back-to-back: front printed, sheet turned, back printed → 2 impressions per sheet.

export const FORMA_SIZES = [32, 16, 8, 4] as const;
export const REAM = 500;
export const GRID: Record<number, [number, number]> = { 4: [2, 1], 8: [2, 2], 16: [4, 2], 32: [8, 2] };
const TOL = 1.06; // pages may be trimmed a little when folded

export type MagInput = {
  pages: number; pageW: number; pageH: number; copies: number;
  sheetW: number; sheetH: number; sheetPrice: number;
  machineW: number; machineH: number;
  front: number; back: number;
  plateRate: number; printRate: number; minImpr: number;
  /** user's chosen main forma (4/8/16/32) */
  forma?: number;
};

export type Piece = { cutsX: number; cutsY: number; parts: number; pieceW: number; pieceH: number };
export type Block = { cols: number; rows: number; cellW: number; cellH: number; w: number; h: number };

export const roundPages = (p: number) => (p <= 0 ? 0 : Math.ceil(p / 4) * 4);
const r2 = (v: number) => Math.round(v * 100) / 100;
const fit = (w: number, h: number, W: number, H: number) =>
  (w <= W * TOL && h <= H * TOL) || (h <= W * TOL && w <= H * TOL);

/** Ways to cut the full sheet into equal pieces that go into the machine. Most parts first. */
export function pieces(i: MagInput): Piece[] {
  const out: Piece[] = [];
  if (i.sheetW <= 0 || i.sheetH <= 0 || i.machineW <= 0 || i.machineH <= 0) return out;
  for (let cx = 1; cx <= 4; cx++) for (let cy = 1; cy <= 4; cy++) {
    const pw = r2(i.sheetW / cx), ph = r2(i.sheetH / cy);
    const inM = (pw <= i.machineW + 0.01 && ph <= i.machineH + 0.01) || (ph <= i.machineW + 0.01 && pw <= i.machineH + 0.01);
    if (inM) out.push({ cutsX: cx, cutsY: cy, parts: cx * cy, pieceW: pw, pieceH: ph });
  }
  return out.sort((a, b) => b.parts - a.parts);
}

/** Forma block: pages joined together, grid always as shop draws it. Tries upright and sideways pages. */
export function formaBlock(size: number, pageW: number, pageH: number, p: Piece): Block | null {
  const [c, r] = GRID[size];
  const tries: Block[] = [
    { cols: c, rows: r, cellW: pageW, cellH: pageH, w: c * pageW, h: r * pageH },
    { cols: c, rows: r, cellW: pageH, cellH: pageW, w: c * pageH, h: r * pageW },
  ];
  return tries.find((b) => fit(b.w, b.h, p.pieceW, p.pieceH)) ?? null;
}

/** Smallest piece (most parts) that holds this forma. */
export function pieceFor(i: MagInput, size: number) {
  for (const p of pieces(i)) {
    const b = formaBlock(size, i.pageW, i.pageH, p);
    if (b) return { piece: p, block: b };
  }
  return null;
}

export function splitPages(pages: number, main: number): { size: number; count: number }[] {
  const out: { size: number; count: number }[] = [];
  let left = roundPages(pages);
  for (const f of FORMA_SIZES) {
    if (f > main) continue;
    const c = Math.floor(left / f);
    if (c > 0) { out.push({ size: f, count: c }); left -= c * f; }
  }
  return out;
}

export type FormaLine = {
  size: number; count: number; piece: Piece; block: Block;
  platesPer: number; plates: number;
  pressSheets: number; realImpressions: number; billedImpressions: number;
  fullSheets: number;
  plateCost: number; printCost: number; paper: number; total: number;
};

export type MagPlan = {
  key: string; size: number; label: string; lines: FormaLine[]; formas: number;
  plates: number; realImpressions: number; billedImpressions: number;
  pressSheets: number; fullSheets: number; reams: number;
  plateCost: number; printCost: number; paper: number; total: number;
};

function costLine(i: MagInput, size: number, count: number): FormaLine | null {
  const pf = pieceFor(i, size);
  if (!pf) return null;
  const back = i.back || 0;
  const sides = back > 0 ? 2 : 1;
  const run = Math.max(i.copies, i.minImpr || 0);
  const platesPer = i.front + back;
  const printPer = i.printRate * (i.front + back) * Math.ceil(run / 1000);
  const pressSheets = i.copies * count;
  const fullSheets = Math.ceil(pressSheets / pf.piece.parts);
  const plateCost = platesPer * count * i.plateRate;
  const printCost = printPer * count;
  const paper = fullSheets * i.sheetPrice;
  return {
    size, count, piece: pf.piece, block: pf.block, platesPer, plates: platesPer * count,
    pressSheets, realImpressions: i.copies * sides * count, billedImpressions: run * sides * count,
    fullSheets, plateCost, printCost, paper, total: r2(plateCost + printCost + paper),
  };
}

export function buildPlan(i: MagInput, main: number, pages = i.pages): MagPlan | null {
  const parts = splitPages(pages, main);
  const lines = parts.map((p) => costLine(i, p.size, p.count));
  if (!lines.length || lines.some((l) => !l)) return null;
  const ls = lines as FormaLine[];
  const sum = (f: (l: FormaLine) => number) => ls.reduce((a, l) => a + f(l), 0);
  const fullSheets = sum((l) => l.fullSheets);
  return {
    key: String(main), size: main, label: parts.map((p) => `${p.size}×${p.count}`).join(" + "), lines: ls,
    formas: sum((l) => l.count), plates: sum((l) => l.plates), realImpressions: sum((l) => l.realImpressions),
    billedImpressions: sum((l) => l.billedImpressions), pressSheets: sum((l) => l.pressSheets),
    fullSheets, reams: r2(fullSheets / REAM),
    plateCost: sum((l) => l.plateCost), printCost: sum((l) => l.printCost), paper: sum((l) => l.paper),
    total: r2(sum((l) => l.total)),
  };
}

/** All forma sizes that fit the machine, biggest first, plus the chosen one. */
export function magazinePlans(i: MagInput) {
  const fits = FORMA_SIZES.filter((s) => pieceFor(i, s));
  const auto = fits[0] ?? 0;
  const ok = i.pages > 0 && i.copies > 0;
  const plans = ok ? fits.map((s) => buildPlan(i, s)).filter((p): p is MagPlan => !!p) : [];
  const max = i.forma && fits.includes(i.forma as (typeof FORMA_SIZES)[number]) ? i.forma : auto;
  const plan = plans.find((p) => p.size === max) ?? plans[0];
  return { fits: fits as number[], auto, max, plans, plan };
}

/** Cheapest plan on another machine size. */
export function machinePlan(i: MagInput, w: number, h: number) {
  const r = magazinePlans({ ...i, machineW: w, machineH: h, forma: undefined });
  const plan = [...r.plans].sort((a, b) => a.total - b.total)[0];
  return { w, h, plan };
}
