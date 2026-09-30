// Magazine / book forma costing (sheetwise back-to-back). Separate from Job.
import { splitOptions, type SplitOption } from "@/lib/press/engine";

export const FORMA_SIZES = [32, 16, 8, 4] as const;

export type MagInput = {
  pages: number; pageW: number; pageH: number; copies: number;
  sheetW: number; sheetH: number; sheetPrice: number;
  machineW: number; machineH: number;
  front: number; back: number;
  plateRate: number; printRate: number; minImpr: number;
};

/** Round pages up to a multiple of 4. */
export const roundPages = (p: number) => (p <= 0 ? 0 : Math.ceil(p / 4) * 4);

/** Best press piece: fits machine, most pages per side. */
export function bestPiece(i: MagInput): SplitOption | null {
  const opts = splitOptions({
    sheetW: i.sheetW, sheetH: i.sheetH, machineW: i.machineW, machineH: i.machineH,
    prodW: i.pageW, prodH: i.pageH, gripper: 0, margin: 0, gap: 0,
  }).filter((o) => o.fitsMachine && o.upsPerPiece > 0);
  opts.sort((a, b) => b.upsPerPiece - a.upsPerPiece || b.parts - a.parts);
  return opts[0] ?? null;
}

/** Largest forma whose one side (f/2 pages) fits on the piece. */
export function maxForma(pagesPerSide: number): number {
  return FORMA_SIZES.find((f) => f / 2 <= pagesPerSide) ?? 0;
}

/** Break pages into formas: as many `main` as possible, remainder greedily smaller. */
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
  size: number; count: number;
  plates: number; impressions: number; pressSheets: number; fullSheets: number;
  plateCost: number; printCost: number; paper: number; total: number;
};

export type MagPlan = {
  key: string; label: string; lines: FormaLine[];
  plates: number; impressions: number; fullSheets: number; paper: number; total: number;
};

export function costLine(i: MagInput, piece: SplitOption, size: number, count: number): FormaLine {
  const back = i.back || 0;
  const platesPer = i.front + back;
  const sides = back > 0 ? 2 : 1;
  const run = Math.max(i.copies, i.minImpr || 0);
  const imprPer = run * sides;
  // Printing charged per colour per 1000 impressions.
  const printPer = i.printRate * (i.front + back) * Math.ceil(run / 1000);
  const pressSheets = i.copies * count;
  const fullSheets = piece.parts > 0 ? Math.ceil(pressSheets / piece.parts) : 0;
  const plateCost = platesPer * count * i.plateRate;
  const printCost = printPer * count;
  const paper = fullSheets * i.sheetPrice;
  return {
    size, count, plates: platesPer * count, impressions: imprPer * count,
    pressSheets, fullSheets, plateCost, printCost, paper,
    total: Math.round((plateCost + printCost + paper) * 100) / 100,
  };
}

export function magazinePlans(i: MagInput): { piece: SplitOption | null; plans: MagPlan[]; max: number } {
  const piece = bestPiece(i);
  if (!piece || i.pages <= 0 || i.copies <= 0 || i.front <= 0) return { piece, plans: [], max: 0 };
  const max = maxForma(piece.upsPerPiece);
  const plans: MagPlan[] = [];
  for (const main of FORMA_SIZES) {
    if (main > max) continue;
    const parts = splitPages(i.pages, main);
    const lines = parts.map((p) => costLine(i, piece, p.size, p.count));
    const sum = (f: (l: FormaLine) => number) => lines.reduce((a, l) => a + f(l), 0);
    plans.push({
      key: String(main),
      label: parts.map((p) => `${p.size}×${p.count}`).join(" + "),
      lines, plates: sum((l) => l.plates), impressions: sum((l) => l.impressions),
      fullSheets: sum((l) => l.fullSheets), paper: sum((l) => l.paper),
      total: Math.round(sum((l) => l.total) * 100) / 100,
    });
  }
  plans.sort((a, b) => a.total - b.total);
  return { piece, plans, max };
}
