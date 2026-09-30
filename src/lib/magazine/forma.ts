// Magazine / book forma costing. Separate from Job.
import { splitOptions, type SplitOption } from "@/lib/press/engine";

export const FORMA_SIZES = [32, 16, 8, 4] as const;
export const REAM = 500;

export type MagInput = {
  pages: number; pageW: number; pageH: number; copies: number;
  sheetW: number; sheetH: number; sheetPrice: number;
  machineW: number; machineH: number;
  front: number; back: number;
  plateRate: number; printRate: number; minImpr: number;
  wastePct?: number; wasteSheets?: number; markupPct?: number;
  /** use work & turn wherever the whole forma fits on one side */
  wt?: boolean;
  /** designer's own choice of main forma size (4/8/16/32) */
  forma?: number;
};

export const roundPages = (p: number) => (p <= 0 ? 0 : Math.ceil(p / 4) * 4);
const r2 = (v: number) => Math.round(v * 100) / 100;

export function bestPiece(i: MagInput): SplitOption | null {
  const opts = splitOptions({
    sheetW: i.sheetW, sheetH: i.sheetH, machineW: i.machineW, machineH: i.machineH,
    prodW: i.pageW, prodH: i.pageH, gripper: 0, margin: 0, gap: 0,
  }).filter((o) => o.fitsMachine);
  // Shop rule: a forma comes from folding/dividing the sheet, not exact fitting.
  // A page counts if it is within ~6% of an equal division of the press piece.
  const folded = (o: SplitOption) => {
    let best = o.upsPerPiece, cols = o.cols, rows = o.rows, rotated = o.rotated;
    for (let a = 1; a <= 8; a++) for (let b = 1; b <= 8; b++) {
      const cw = o.pieceW / a, ch = o.pieceH / b, t = 1.06;
      if (a * b > best && ((i.pageW <= cw * t && i.pageH <= ch * t) || (i.pageH <= cw * t && i.pageW <= ch * t))) {
        best = a * b; cols = a; rows = b; rotated = false;
      }
    }
    return { ...o, upsPerPiece: best, upsPerSheet: best * o.parts, cols, rows, rotated };
  };
  const f = opts.map(folded);
  f.sort((a, b) => b.upsPerPiece - a.upsPerPiece || b.parts - a.parts);
  return f[0] ?? null;
}

export function maxForma(pagesPerSide: number): number {
  return FORMA_SIZES.find((f) => f / 2 <= pagesPerSide) ?? 0;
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
  size: number; count: number; mode: "b2b" | "wt";
  platesPer: number; plates: number;
  pressPer: number; pressSheets: number; wasteSheets: number;
  realImpressions: number; billedImpressions: number;
  fullSheets: number;
  plateCost: number; printCost: number; paper: number; total: number;
};

export type MagPlan = {
  key: string; label: string; lines: FormaLine[];
  plates: number; realImpressions: number; billedImpressions: number;
  pressSheets: number; wasteSheets: number; fullSheets: number; reams: number;
  plateCost: number; printCost: number; paper: number; total: number;
};

/** One forma group. W&T: one plate set, sheet turned, 2 copies per press sheet. */
export function costLine(i: MagInput, piece: SplitOption, size: number, count: number, wt: boolean): FormaLine {
  const back = i.back || 0;
  const min = i.minImpr || 0;
  const canWT = wt && back > 0 && size <= piece.upsPerPiece;
  let platesPer: number, pressPer: number, realPer: number, billedPer: number, printPer: number;
  if (canWT) {
    const colors = Math.max(i.front, back);
    platesPer = colors;
    pressPer = Math.ceil(i.copies / 2);
    const run = Math.max(pressPer, min);
    realPer = pressPer * 2; billedPer = run * 2;
    printPer = i.printRate * colors * Math.ceil(run / 1000) * 2;
  } else {
    platesPer = i.front + back;
    pressPer = i.copies;
    const run = Math.max(pressPer, min);
    const sides = back > 0 ? 2 : 1;
    realPer = pressPer * sides; billedPer = run * sides;
    printPer = i.printRate * (i.front + back) * Math.ceil(run / 1000);
  }
  const pressSheets = pressPer * count;
  const waste = Math.ceil(pressSheets * (i.wastePct || 0) / 100) + (i.wasteSheets || 0) * count;
  const fullSheets = piece.parts > 0 ? Math.ceil((pressSheets + waste) / piece.parts) : 0;
  const plateCost = platesPer * count * i.plateRate;
  const printCost = printPer * count;
  const paper = fullSheets * i.sheetPrice;
  return {
    size, count, mode: canWT ? "wt" : "b2b", platesPer, plates: platesPer * count,
    pressPer, pressSheets, wasteSheets: waste,
    realImpressions: realPer * count, billedImpressions: billedPer * count, fullSheets,
    plateCost, printCost, paper, total: r2(plateCost + printCost + paper),
  };
}

function buildPlan(i: MagInput, piece: SplitOption, main: number, pages: number): MagPlan {
  const parts = splitPages(pages, main);
  const lines = parts.map((p) => costLine(i, piece, p.size, p.count, !!i.wt));
  const sum = (f: (l: FormaLine) => number) => lines.reduce((a, l) => a + f(l), 0);
  const fullSheets = sum((l) => l.fullSheets);
  return {
    key: String(main), label: parts.map((p) => `${p.size}×${p.count}`).join(" + "), lines,
    plates: sum((l) => l.plates), realImpressions: sum((l) => l.realImpressions),
    billedImpressions: sum((l) => l.billedImpressions), pressSheets: sum((l) => l.pressSheets),
    wasteSheets: sum((l) => l.wasteSheets), fullSheets, reams: r2(fullSheets / REAM),
    plateCost: sum((l) => l.plateCost), printCost: sum((l) => l.printCost), paper: sum((l) => l.paper),
    total: r2(sum((l) => l.total)),
  };
}

export function magazinePlans(i: MagInput, pagesOverride?: number) {
  const piece = bestPiece(i);
  const pages = pagesOverride ?? i.pages;
  if (!piece || pages <= 0 || i.copies <= 0) return { piece, plans: [] as MagPlan[], max: 0, auto: piece ? maxForma(piece.upsPerPiece) : 0 };
  const auto = maxForma(piece.upsPerPiece);
  const max = i.forma && (FORMA_SIZES as readonly number[]).includes(i.forma) ? i.forma : auto;
  const plans = FORMA_SIZES.filter((m) => m <= max).map((m) => buildPlan(i, piece, m, pages));
  plans.sort((a, b) => a.total - b.total);
  return { piece, plans, max, auto };
}

export const withMarkup = (total: number, pct?: number) => r2(total * (1 + (pct || 0) / 100));

/** Best-plan total for several copy counts. */
export function qtyLadder(i: MagInput, qtys: number[]) {
  return qtys.filter((q) => q > 0).map((q) => {
    const p = magazinePlans({ ...i, copies: q }).plans[0];
    const total = p?.total ?? 0;
    return { qty: q, total, perCopy: q > 0 ? r2(total / q) : 0, price: withMarkup(total, i.markupPct) };
  });
}

/** If pages don't fill the main forma, show cost of rounding down / up. */
export function pageAdvice(i: MagInput) {
  const { plans, max } = magazinePlans(i);
  const cur = plans[0];
  const P = roundPages(i.pages);
  if (!cur || !max || P % max === 0) return null;
  const lowP = Math.floor(P / max) * max;
  const highP = Math.ceil(P / max) * max;
  const low = lowP > 0 ? magazinePlans(i, lowP).plans[0] : undefined;
  const high = magazinePlans(i, highP).plans[0];
  return { pages: P, max, cur, lowP, low, highP, high };
}

/** Best plan on another machine size. */
export function machinePlan(i: MagInput, w: number, h: number) {
  const r = magazinePlans({ ...i, machineW: w, machineH: h });
  return { w, h, piece: r.piece, max: r.max, plan: r.plans[0] };
}
