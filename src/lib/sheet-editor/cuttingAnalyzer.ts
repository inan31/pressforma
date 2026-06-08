// Phase 2 — Guillotine cutting analysis.
// A layout is "guillotine-cuttable" if the sheet can be recursively
// divided by full-width straight cuts (horizontal/vertical) without
// slicing any placement. We return either the cut sequence or the
// minimal set of obstacle placement IDs.

import { rectOf, type Rect } from "./geometry";
import type { Placement, ProductDef } from "./types";

export type CutLine = {
  orientation: "h" | "v";
  /** y if h, x if v, in inches */
  pos: number;
  /** along axis, the region this cut applies to */
  from: number;
  to: number;
  order: number;
};

export type CuttingResult = {
  ok: boolean;
  cuts: CutLine[];
  obstacles: string[];
};
  from: number;
  to: number;
  order: number;
};

export type CuttingResult =
  | { ok: true; cuts: CutLine[] }
  | { ok: false; obstacles: string[]; cuts: CutLine[] /* partial */ };

const EPS = 1e-4;

type Region = { x0: number; y0: number; x1: number; y1: number };

function inside(r: Rect, region: Region): boolean {
  return r.x >= region.x0 - EPS && r.y >= region.y0 - EPS && r.x + r.w <= region.x1 + EPS && r.y + r.h <= region.y1 + EPS;
}

function crossesH(r: Rect, y: number): boolean {
  return r.y < y - EPS && r.y + r.h > y + EPS;
}
function crossesV(r: Rect, x: number): boolean {
  return r.x < x - EPS && r.x + r.w > x + EPS;
}

type Item = { id: string; rect: Rect };

function analyzeRegion(region: Region, items: Item[], orderRef: { n: number }, cuts: CutLine[]): { ok: boolean; obstacles: string[] } {
  if (items.length <= 1) return { ok: true, obstacles: [] };
  // candidate horizontal cut lines = all unique top/bottom edges strictly inside region
  const hSet = new Set<number>();
  const vSet = new Set<number>();
  for (const it of items) {
    if (it.rect.y > region.y0 + EPS && it.rect.y < region.y1 - EPS) hSet.add(it.rect.y);
    const yb = it.rect.y + it.rect.h;
    if (yb > region.y0 + EPS && yb < region.y1 - EPS) hSet.add(yb);
    if (it.rect.x > region.x0 + EPS && it.rect.x < region.x1 - EPS) vSet.add(it.rect.x);
    const xr = it.rect.x + it.rect.w;
    if (xr > region.x0 + EPS && xr < region.x1 - EPS) vSet.add(xr);
  }
  // Try horizontal cuts
  for (const y of [...hSet].sort((a, b) => a - b)) {
    if (items.some((i) => crossesH(i.rect, y))) continue;
    const top = items.filter((i) => i.rect.y + i.rect.h <= y + EPS);
    const bot = items.filter((i) => i.rect.y >= y - EPS);
    if (top.length === 0 || bot.length === 0) continue;
    const order = ++orderRef.n;
    const myCut: CutLine = { orientation: "h", pos: y, from: region.x0, to: region.x1, order };
    const topRes = analyzeRegion({ ...region, y1: y }, top, orderRef, cuts);
    if (!topRes.ok) continue;
    const botRes = analyzeRegion({ ...region, y0: y }, bot, orderRef, cuts);
    if (!botRes.ok) continue;
    cuts.push(myCut);
    return { ok: true, obstacles: [] };
  }
  // Try vertical cuts
  for (const x of [...vSet].sort((a, b) => a - b)) {
    if (items.some((i) => crossesV(i.rect, x))) continue;
    const left = items.filter((i) => i.rect.x + i.rect.w <= x + EPS);
    const right = items.filter((i) => i.rect.x >= x - EPS);
    if (left.length === 0 || right.length === 0) continue;
    const order = ++orderRef.n;
    const myCut: CutLine = { orientation: "v", pos: x, from: region.y0, to: region.y1, order };
    const lRes = analyzeRegion({ ...region, x1: x }, left, orderRef, cuts);
    if (!lRes.ok) continue;
    const rRes = analyzeRegion({ ...region, x0: x }, right, orderRef, cuts);
    if (!rRes.ok) continue;
    cuts.push(myCut);
    return { ok: true, obstacles: [] };
  }
  // Not guillotine — every item is an obstacle for this region
  return { ok: false, obstacles: items.map((i) => i.id) };
}

export function analyzeCutting(
  placements: Placement[],
  products: ProductDef[],
  sheetW: number,
  sheetH: number,
  gripper: number,
): CuttingResult {
  const items: Item[] = [];
  for (const p of placements) {
    const r = rectOf(p, products, 0);
    if (r) items.push({ id: p.id, rect: r });
  }
  if (items.length === 0) return { ok: true, cuts: [] };
  const region: Region = { x0: 0, y0: gripper, x1: sheetW, y1: sheetH };
  // ensure all items are within region
  for (const it of items) if (!inside(it.rect, region)) {
    return { ok: false, obstacles: [it.id], cuts: [] };
  }
  const cuts: CutLine[] = [];
  const res = analyzeRegion(region, items, { n: 0 }, cuts);
  if (res.ok) return { ok: true, cuts: cuts.sort((a, b) => a.order - b.order) };
  return { ok: false, obstacles: res.obstacles, cuts };
}
