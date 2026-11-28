// Magazine / book forma costing. Separate from Job.
// Shop rule: in a forma, pages sit edge to edge (no gap), all the same size.
// Per side grid: 4-page = 2×1, 8-page = 2×2, 16-page = 4×2. There is no single 32-page forma.
// Back-to-back: front printed, sheet turned, back printed → 2 impressions per sheet.

import { formatIn, readUnit, type Unit } from "@/lib/units";
import { autoStyles, formaStylePages, isSamePlateStyle, styleShort, type FormaStyle } from "./imposition";


export const FORMA_SIZES = [32, 16, 8, 4] as const;
export const REAM = 500;
export const GRID: Record<number, [number, number]> = { 4: [2, 1], 8: [2, 2], 16: [4, 2], 32: [4, 4] };
const TOL = 1.06; // pages may be trimmed a little when folded

export type MagInput = {
  pages: number; pageW: number; pageH: number; copies: number;
  sheetW: number; sheetH: number; sheetPrice: number;
  machineW: number; machineH: number;
  front: number; back: number;
  plateRate: number; printRate: number; minImpr: number;
  /** user's chosen main forma (4/8/16) */
  forma?: number;
  /** Optional physical production method. Missing keeps old saved calculations unchanged. */
  formaStyle?: FormaStyle;
  /** Press settings (inches / sheets). Missing = 0 so old saves keep their price. */
  gripper?: number; margin?: number; spare?: number;
  /** Gap between pages — only for cut (calendar) leaves; forma folding ignores it. */
  gap?: number;
};

export type Piece = { cutsX: number; cutsY: number; parts: number; pieceW: number; pieceH: number; ups?: number;
  /** piece was bigger than the machine: edges trimmed off (polar cutter) down to pieceW×pieceH; rawW×rawH is the cut piece before trimming */
  trimmed?: boolean; rawW?: number; rawH?: number };
export type Block = { cols: number; rows: number; cellW: number; cellH: number; w: number; h: number };

import { printBlocks, printCharge } from "@/lib/press/sides";

export const roundPages = (p: number) => (p <= 0 ? 0 : Math.ceil(p / 4) * 4);
const r2 = (v: number) => Math.round(v * 100) / 100;
const fit = (w: number, h: number, W: number, H: number) =>
  (w <= W * TOL && h <= H * TOL) || (h <= W * TOL && w <= H * TOL);

/** Ways to cut the full sheet into equal pieces that go into the machine. Most parts first. */
export function pieces(i: MagInput): Piece[] {
  const out: Piece[] = [];
  if (i.sheetW <= 0 || i.sheetH <= 0 || i.machineW <= 0 || i.machineH <= 0) return out;
  for (let cx = 1; cx <= 6; cx++) for (let cy = 1; cy <= 6; cy++) {
    const pw = r2(i.sheetW / cx), ph = r2(i.sheetH / cy);
    const inM = (pw <= i.machineW + 0.01 && ph <= i.machineH + 0.01) || (ph <= i.machineW + 0.01 && pw <= i.machineH + 0.01);
    if (inM) { out.push({ cutsX: cx, cutsY: cy, parts: cx * cy, pieceW: pw, pieceH: ph }); continue; }
    // Too big for the machine: trim the extra edge off (both orientations), keep the bigger usable piece.
    const tr = [[Math.min(pw, i.machineW), Math.min(ph, i.machineH)], [Math.min(pw, i.machineH), Math.min(ph, i.machineW)]]
      .sort((a, b) => b[0] * b[1] - a[0] * a[1])[0];
    out.push({ cutsX: cx, cutsY: cy, parts: cx * cy, pieceW: r2(tr[0]), pieceH: r2(tr[1]), trimmed: true, rawW: pw, rawH: ph });
  }
  // exact pieces win ties, so jobs that already fitted keep their old layout
  return out.sort((a, b) => b.parts - a.parts || Number(!!a.trimmed) - Number(!!b.trimmed));
}

/** Forma block: pages joined together, grid always as shop draws it. Tries upright and sideways pages. */
export function formaBlock(size: number, pageW: number, pageH: number, p: Piece, gap = 0): Block | null {
  const [c, r] = GRID[size];
  const g = gap > 0 ? gap : 0;
  const tries: Block[] = [
    { cols: c, rows: r, cellW: pageW, cellH: pageH, w: c * pageW + (c - 1) * g, h: r * pageH + (r - 1) * g },
    { cols: c, rows: r, cellW: pageH, cellH: pageW, w: c * pageH + (c - 1) * g, h: r * pageW + (r - 1) * g },
  ];
  return tries.find((b) => fit(b.w, b.h, p.pieceW, p.pieceH)) ?? null;
}

function methodBlock(i: MagInput, size: number, p: Piece): Block | null {
  const methodPages = formaStylePages(i.formaStyle ?? "back-to-back");
  if (methodPages && size !== methodPages) return null;
  if (i.formaStyle === "b2b-8" || i.formaStyle === "b2b-16") {
    const cols = 4;
    const rows = i.formaStyle === "b2b-8" ? 2 : 4;
    const tries: Block[] = [
      { cols, rows, cellW: i.pageW, cellH: i.pageH, w: cols * i.pageW, h: rows * i.pageH },
      { cols, rows, cellW: i.pageH, cellH: i.pageW, w: cols * i.pageH, h: rows * i.pageW },
    ];
    return tries.find((b) => fit(b.w, b.h, p.pieceW, p.pieceH)) ?? null;
  }
  return formaBlock(size, i.pageW, i.pageH, p, i.gap ?? 0);
}

/** How many forma blocks sit side by side on one piece. */
function upsOn(b: Block, p: Piece) {
  const a = Math.floor((p.pieceW * TOL) / b.w) * Math.floor((p.pieceH * TOL) / b.h);
  const c = Math.floor((p.pieceW * TOL) / b.h) * Math.floor((p.pieceH * TOL) / b.w);
  return Math.max(1, a, c);
}

// Speed only: pieceFor is a pure function of the fields below, so an identical question
// gets the identical earlier answer. Nothing is skipped or approximated.
const PIECE_MEMO = new Map<string, { piece: Piece; block: Block } | null>();

/** Piece that gives the most formas per full sheet (small pages → several formas on one piece). */
export function pieceFor(i: MagInput, size: number): { piece: Piece; block: Block } | null {
  const key = [size, i.formaStyle ?? "", i.sheetW, i.sheetH, i.machineW, i.machineH, i.pageW, i.pageH, i.gap ?? 0, i.gripper ?? 0, i.margin ?? 0].join("|");
  if (PIECE_MEMO.has(key)) return PIECE_MEMO.get(key) ?? null;
  const r = pieceForRaw(i, size);
  if (PIECE_MEMO.size > 20000) PIECE_MEMO.clear();
  PIECE_MEMO.set(key, r);
  return r;
}

function pieceForRaw(i: MagInput, size: number): { piece: Piece; block: Block } | null {
  if (i.formaStyle === "auto") {
    for (const st of autoStyles(size)) { const r = pieceFor({ ...i, formaStyle: st }, size); if (r) return r; }
    return null;
  }
  let best: { piece: Piece; block: Block } | null = null;
  let score = 0;
  const g = Math.max(0, i.gripper ?? 0), m = Math.max(0, i.margin ?? 0);
  // Work-and-Tumble (b2b-16, end-turn) flips top-to-bottom and uses BOTH gripper edges.
  const gAllow = i.formaStyle === "b2b-16" ? 2 * g : g;
  for (const p of pieces(i)) {
    // Printable area: margin all round, gripper on one edge (two opposite edges for Work-and-Tumble).
    const areas = gAllow > 0 || m > 0
      ? [[p.pieceW - 2 * m, p.pieceH - 2 * m - gAllow], [p.pieceW - 2 * m - gAllow, p.pieceH - 2 * m]]
      : [[p.pieceW, p.pieceH]];
    for (const [aw, ah] of areas) {
      if (aw <= 0 || ah <= 0) continue;
      const pu = { ...p, pieceW: aw, pieceH: ah };
      const b = methodBlock(i, size, pu);
      if (!b) continue;
      const ups = upsOn(b, pu);
      const sc = ups * p.parts;
      if (sc > score) { score = sc; best = { piece: { ...p, ups }, block: b }; }
    }
  }
  return best;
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
  plateRate: number; printRate: number; machineId?: string; machineName?: string; machineW: number; machineH: number;
  /** printing method actually priced for this line */
  style?: FormaStyle;
};

export type MagPlan = {
  key: string; size: number; label: string; lines: FormaLine[]; formas: number;
  plates: number; realImpressions: number; billedImpressions: number;
  pressSheets: number; fullSheets: number; reams: number;
  plateCost: number; printCost: number; paper: number; total: number;
};

type PF = { piece: Piece; block: Block } | null;

export function costLine(i: MagInput, size: number, count: number, cache?: Map<number, PF>): FormaLine | null {
  if (i.formaStyle === "auto") {
    let best: FormaLine | null = null;
    for (const st of autoStyles(size)) {
      const l = costLine({ ...i, formaStyle: st }, size, count);
      // Equal price: Jury wins (one cut less, faster); otherwise strictly cheapest.
      const jury = (x: FormaLine) => x.style === "jury-8-8" || x.style === "jury-16-16";
      if (l && (!best || l.total < best.total - 0.005 || (Math.abs(l.total - best.total) < 0.005 && jury(l) && !jury(best)))) best = l;
    }
    return best;
  }
  let pf = cache?.get(size);
  if (pf === undefined) { pf = pieceFor(i, size); cache?.set(size, pf); }
  if (!pf) return null;
  const back = i.back || 0;
  const sides = 2; // forma is always printed front, then turned and printed back
  const ups = pf.piece.ups ?? 1;
  const samePlate = isSamePlateStyle(i.formaStyle ?? "back-to-back");
  // Same-plate back-to-back: front+back pages on one plate, sheet turned, cut down the middle → 2 copies per sheet.
  const perForma = Math.ceil(i.copies / (ups * (samePlate ? 2 : 1)));
  const run = Math.max(perForma, i.minImpr || 0);
  const platesPer = samePlate ? Math.max(i.front, back) : i.front + back;
  const printPer = samePlate
    ? printCharge(platesPer, printBlocks(perForma * 2, i.minImpr || 1000), i.printRate)
    : printCharge(platesPer, printBlocks(perForma, i.minImpr || 1000), i.printRate);
  const pressSheets = perForma * count;
  // Make-ready / spoilage: the shop's extra full sheets are added once for every forma printed.
  const fullSheets = Math.ceil(pressSheets / pf.piece.parts) + Math.max(0, Math.round(i.spare ?? 0)) * count;
  const plateCost = platesPer * count * i.plateRate;
  const printCost = printPer * count;
  const paper = fullSheets * i.sheetPrice;
  return {
    size, count, piece: pf.piece, block: pf.block, platesPer, plates: platesPer * count,
    pressSheets, realImpressions: perForma * sides * count, billedImpressions: run * sides * count,
    fullSheets, plateCost, printCost, paper, total: r2(plateCost + printCost + paper),
    plateRate: i.plateRate, printRate: i.printRate, machineW: i.machineW, machineH: i.machineH,
    style: i.formaStyle ?? "back-to-back",
  };
}

export function buildPlanFromParts(i: MagInput, parts: { size: number; count: number }[], cache?: Map<number, PF>, lineMemo?: Map<string, FormaLine | null>): MagPlan | null {
  // lineMemo (same input i only): a size×count line is costed once and reused — identical result.
  const one = (p: { size: number; count: number }) => {
    if (!lineMemo) return costLine(i, p.size, p.count, cache);
    const k = `${p.size}:${p.count}`;
    if (!lineMemo.has(k)) lineMemo.set(k, costLine(i, p.size, p.count, cache));
    return lineMemo.get(k) ?? null;
  };
  const lines = parts.map(one);
  if (!lines.length || lines.some((l) => !l)) return null;
  return combineLines(lines as FormaLine[]);
}

/** Join forma lines (maybe on different machines) into one plan. */
export function combineLines(ls: FormaLine[]): MagPlan {
  const parts = ls;
  const mixed = new Set(ls.map((l) => l.machineId ?? "")).size > 1;
  const sum = (f: (l: FormaLine) => number) => ls.reduce((a, l) => a + f(l), 0);
  const fullSheets = sum((l) => l.fullSheets);
  const label = parts.map((p) => `${p.size}×${p.count}${styleShort(p.style) ? ` ${styleShort(p.style)}` : ""}${mixed ? ` (${p.machineName})` : ""}`).join(" + ");
  const key = parts.map((p) => `${p.size}×${p.count}${mixed ? `@${p.machineId}` : ""}`).join(" + ");
  return {
    key, size: parts[0].size, label, lines: ls,
    formas: sum((l) => l.count), plates: sum((l) => l.plates), realImpressions: sum((l) => l.realImpressions),
    billedImpressions: sum((l) => l.billedImpressions), pressSheets: sum((l) => l.pressSheets),
    fullSheets, reams: r2(fullSheets / REAM),
    plateCost: sum((l) => l.plateCost), printCost: sum((l) => l.printCost), paper: sum((l) => l.paper),
    total: r2(sum((l) => l.total)),
  };
}

export function buildPlan(i: MagInput, main: number, pages = i.pages): MagPlan | null {
  return buildPlanFromParts(i, splitPages(pages, main));
}

/** Every way to make `pages` from the given forma sizes (big first), e.g. 24 → 16+8, 8×3, 8×2+4×2, 4×6. */
// Speed only: the list of splits depends only on pages and sizes; repeat questions reuse it (read-only).
const SPLIT_MEMO = new Map<string, { size: number; count: number }[][]>();
export function allSplits(pages: number, sizes: number[]): { size: number; count: number }[][] {
  const key = `${roundPages(pages)}|${[...sizes].sort((a, b) => b - a).join(",")}`;
  const hit = SPLIT_MEMO.get(key);
  if (hit) return hit;
  const r = allSplitsRaw(pages, sizes);
  if (SPLIT_MEMO.size > 60) SPLIT_MEMO.clear();
  SPLIT_MEMO.set(key, r);
  return r;
}

function allSplitsRaw(pages: number, sizes: number[]): { size: number; count: number }[][] {
  const s = [...sizes].sort((a, b) => b - a);
  const out: { size: number; count: number }[][] = [];
  const go = (k: number, left: number, acc: { size: number; count: number }[]) => {
    if (out.length > 20000) return;
    if (left === 0) { if (acc.length) out.push(acc); return; }
    if (k >= s.length) return;
    const f = s[k];
    for (let c = Math.floor(left / f); c >= 0; c--) go(k + 1, left - c * f, c > 0 ? [...acc, { size: f, count: c }] : acc);
  };
  go(0, roundPages(pages), []);
  return out;
}

/** All forma splits that fit the machine, cheapest first, plus the chosen one (by key). */
export function magazinePlans(i: MagInput, chosen?: string) {
  const cache = new Map<number, PF>();
  const methodPages = formaStylePages(i.formaStyle ?? "back-to-back");
  const candidates = i.formaStyle === "auto" ? [...FORMA_SIZES] : methodPages ? FORMA_SIZES.filter((s) => s === methodPages) : FORMA_SIZES.filter((s) => s !== 32);
  const fits = candidates.filter((s) => { const p = pieceFor(i, s); cache.set(s, p); return !!p; });
  const auto = fits[0] ?? 0;
  const ok = i.pages > 0 && i.copies > 0;
  const lineMemo = new Map<string, FormaLine | null>();
  const line = (p: { size: number; count: number }) => {
    const k = `${p.size}:${p.count}`;
    if (!lineMemo.has(k)) lineMemo.set(k, costLine(i, p.size, p.count, cache));
    return lineMemo.get(k) ?? null;
  };
  // Same ranking as building every plan and sorting (stable sort, same total/formas maths),
  // but only the 12 kept plans are assembled — the other splits only need their total.
  const plans = ok ? topPlans(allSplits(i.pages, fits as number[]).map((sp) => sp.map(line)), (a, b) => a.total - b.total || a.formas - b.formas) : [];
  const byOld = i.forma ? plans.find((p) => p.key === splitPages(i.pages, i.forma!).map((x) => `${x.size}×${x.count}`).join(" + ")) : undefined;
  const plan = plans.find((p) => p.key === chosen) ?? byOld ?? plans[0];
  return { fits: fits as number[], auto, max: plan?.size ?? auto, plans, plan };
}

/** Cheapest plan on another machine size. */
export function machinePlan(i: MagInput, w: number, h: number) {
  const r = magazinePlans({ ...i, machineW: w, machineH: h, forma: undefined });
  return { w, h, plan: r.plans[0] };
}


export type MachineIn = { id: string; name: string; w: number; h: number; plateRate: number; printRate: number };
export const onMachine = (i: MagInput, m: MachineIn): MagInput => ({ ...i, machineW: m.w, machineH: m.h, plateRate: m.plateRate, printRate: m.printRate, forma: undefined });

/** Cost one forma line on a given machine (tagged with the machine), or null if it doesn't fit. */
export function lineOn(i: MagInput, m: MachineIn, size: number, count: number): FormaLine | null {
  const l = costLine(onMachine(i, m), size, count);
  return l ? { ...l, machineId: m.id, machineName: m.name } : null;
}

/** Splits where each part goes to its cheapest machine; only kept when 2+ machines are used. Cheapest first. */
export function mixedPlans(i: MagInput, ms: MachineIn[]): MagPlan[] {
  if (i.pages <= 0 || i.copies <= 0 || ms.length < 2) return [];
  const caches = new Map(ms.map((m) => [m.id, new Map<number, PF>()]));
  const best = new Map<string, FormaLine | null>();
  const cheapest = (size: number, count: number) => {
    const k = `${size}:${count}`;
    if (best.has(k)) return best.get(k) ?? null;
    let b: FormaLine | null = null;
    for (const m of ms) {
      const l = costLine(onMachine(i, m), size, count, caches.get(m.id));
      if (l && (!b || l.total < b.total)) b = { ...l, machineId: m.id, machineName: m.name };
    }
    best.set(k, b);
    return b;
  };
  const sizes = FORMA_SIZES.filter((s) => ms.some((m) => pieceFor(onMachine(i, m), s)));
  const sets: (FormaLine | null)[][] = [];
  for (const sp of allSplits(i.pages, sizes as number[])) {
    const ls = sp.map((p) => cheapest(p.size, p.count));
    if (ls.some((l) => !l)) continue;
    if (new Set((ls as FormaLine[]).map((l) => l.machineId)).size < 2) continue;
    sets.push(ls);
  }
  // Every split is unique, so plan keys never collide; ranking is identical to sorting all plans.
  return topPlans(sets, (a, b) => a.total - b.total);
}

/** Cheapest 12 complete line sets as plans, ranked exactly like a stable sort of all combined plans. */
function topPlans(sets: (FormaLine | null)[][], cmp: (a: { total: number; formas: number }, b: { total: number; formas: number }) => number): MagPlan[] {
  const rows: { ls: FormaLine[]; total: number; formas: number }[] = [];
  for (const ls of sets) {
    if (!ls.length || ls.some((l) => !l)) continue;
    const fl = ls as FormaLine[];
    rows.push({ ls: fl, total: r2(fl.reduce((a, l) => a + l.total, 0)), formas: fl.reduce((a, l) => a + l.count, 0) });
  }
  return rows.sort(cmp).slice(0, 12).map((r) => combineLines(r.ls));
}

/** Plain "how much to cut off" wording: `3" ও 1" কেটে` / `trim 3" and 1" off`. */
export function trimOffText(rawW: number, rawH: number, w: number, h: number, bn = true, unit: Unit = readUnit()): string {
  const f = (n: number) => formatIn(n, unit);
  const dw = r2(rawW - w), dh = r2(rawH - h);
  const off = [dw > 0.05 ? `${f(dw)}${bn ? "" : '"'}` : "", dh > 0.05 ? `${f(dh)}${bn ? "" : '"'}` : ""].filter(Boolean);
  if (!off.length) return "";
  return bn ? `${off.join(" ও ")} কেটে` : `trim ${off.join(" and ")} off`;
}

/** One plain line: the cut-off strip is already paid for in the paper cost. */
export const trimPaperNote = (bn = true): string => bn
  ? "যা কেটে ফেলা হবে, ওই কাগজের দামও কাগজের হিসাবের ধরা আছে।"
  : "the trimmed-off strip is already paid for in the paper cost";

/** Shop wording for how the full sheet becomes the machine piece (screen bn, PDF ascii). */
export function pieceCutText(p: Piece, bn = true, unit: Unit = readUnit()): string {
  const f = (n: number) => formatIn(n, unit);
  const x = bn ? "×" : " x ";
  const cut = p.parts > 1 ? (bn ? `${p.parts} ভাগ (${f(p.rawW ?? p.pieceW)}${x}${f(p.rawH ?? p.pieceH)})` : `${p.parts} parts (${f(p.rawW ?? p.pieceW)}${x}${f(p.rawH ?? p.pieceH)})`) : (bn ? "না কেটে পুরোটা" : "no cut");
  if (!p.trimmed) return p.parts > 1 ? (bn ? `${p.parts} ভাগ (${f(p.pieceW)}${x}${f(p.pieceH)})` : `${p.parts} parts (${f(p.pieceW)}${x}${f(p.pieceH)})`) : cut;
  const whole = bn ? "পুরো শিট" : "whole sheet";
  const cutT = p.parts > 1 ? cut : whole;
  const off = trimOffText(p.rawW ?? 0, p.rawH ?? 0, p.pieceW, p.pieceH, bn, unit);
  return bn
    ? `${cutT} → পোলারে ${off} ${f(p.pieceW)}${x}${f(p.pieceH)}`
    : `${cutT} -> ${off} on the polar cutter, final ${f(p.pieceW)}${x}${f(p.pieceH)}`;
}
