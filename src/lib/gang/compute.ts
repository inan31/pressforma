import { clampInput } from "@/lib/inputLimits";
import { costLineAmount, costLineCalc } from "@/lib/press/costLine";
// Gang layout — many jobs on one press sheet. Pure calculation, no UI.
// Packing is guillotine-style so every layout can be cut on a real cutter.
import { A_SERIES } from "@/lib/cutting/aseries";
import { calcSides, gripperCountForMode, isSamePlateMode, printBlocks, printCharge, type PrintMode } from "@/lib/press/sides";
import { cutCandidates, type CutCandidate } from "@/lib/press/engine";
import { twoSidedLayouts } from "./pairgrid";

export type GangItem = {
  id: string;
  name: string;
  size: string;      // "A4" or blank when w/h typed
  w: string;
  h: string;
  need: string;
  ups: string;       // blank → auto
  rotate: boolean;
  allowExtra?: boolean; // false = do not fill the spare area with this job
  orient?: Orient;   // auto = software chooses; straight/turned = fixed by the user (old saves: from rotate)
  extras?: ItemExtra[]; // this product's own costs (binding, lamination...)
};

export type ItemExtra = import("@/lib/press/costLine").CostFields & { id: string; label: string; amount: string; per?: "total" | "piece" };

export type Orient = "auto" | "straight" | "turned";
export const orientOf = (it: GangItem): Orient => it.orient ?? (it.rotate ? "auto" : "straight");

/** Shared cost line (for all jobs): universal 4-box + total; old saves keep plain `amount`. */
export type CostLine = import("@/lib/press/costLine").CostFields & { id: string; label: string; amount: string };

export type GangState = {
  name: string;
  customer: string;
  sheetW: string;
  sheetH: string;
  machineW?: string;
  machineH?: string;
  /** Smallest sheet the press can feed; blank = half the machine size (same rule as Job). */
  minW?: string;
  minH?: string;
  gripper: string;
  margin: string;
  gap: string;
  runs: string;        // blank → auto
  parts: string;       // print sheets per purchased full sheet
  paperPrice: string;  // per full sheet
  spare: string;       // extra full sheets
  plates: string;
  plateRate: string;
  printRate: string;
  /** @deprecated old "times the print rate" box — ignored; kept so old saves load. */
  printCount: string;
  /** Optional override: 1000-blocks per plate (blank = auto from sheets). */
  printK?: string;
  lines: CostLine[];
  items: GangItem[];
  alt: number;
  fill?: boolean;       // optional surplus pieces, without changing the ordered quantity
  mode?: PrintMode;    // single / back-to-back / work-and-turn (old saves: single)
  sharedBack?: boolean; // all jobs share one common back design → odd cell counts allowed in work-and-turn
  front?: string;      // front colours
  back?: string;       // back colours
  markup?: string;     // profit % on cost
  extraPct?: string;   // applied to selling price after profit
  /** Picked cut ("WxH" of the press piece); blank = cheapest. */
  cutKey?: string;
  /** User's own press-piece size (inches); blank = software picks. */
  cutW?: string;
  cutH?: string;
};

export const newId = () => Math.random().toString(36).slice(2, 9);
export const num = (s: string | undefined) => {
  const v = parseFloat(s ?? "");
  return Number.isFinite(v) ? clampInput(v) : 0;
};

export function newItem(): GangItem {
  return { id: newId(), name: "", size: "", w: "", h: "", need: "", ups: "", rotate: true };
}

export function emptyGang(): GangState {
  return {
    name: "", customer: "", sheetW: "", sheetH: "", machineW: "", machineH: "", gripper: "", margin: "", gap: "",
    runs: "", parts: "1", paperPrice: "", spare: "", plates: "", plateRate: "", printRate: "", printCount: "",
    lines: [], items: [newItem()], alt: 0,
  };
}

/** Resolve an item's size in inches (A-series name wins when typed). */
export function itemSize(it: GangItem): { w: number; h: number } {
  const key = it.size.trim().toUpperCase();
  const a = A_SERIES.find((e) => e.name === key);
  if (a) return { w: a.w, h: a.h };
  return { w: num(it.w), h: num(it.h) };
}

export type Rect = { x: number; y: number; w: number; h: number };
export type Placed = Rect & { itemId: string; rotated: boolean; side?: "A" | "B"; pair?: number; mirrored?: boolean; tumbled?: boolean };

export type ItemRow = {
  item: GangItem;
  w: number;
  h: number;
  need: number;
  ups: number;
  autoUps: boolean;
  get: number;
  extra: number;
  placed: number;
};

export type Layout = {
  placed: Placed[];
  free: Rect[];
  usedArea: number;
  areaW: number;
  areaH: number;
  util: number;       // % of print area used
  missing: number;    // pieces that did not fit
};

export type GangResult = {
  rows: ItemRow[];
  runs: number;
  area: Rect;          // printable area on the sheet
  press: { w: number; h: number; parts: number; cutsX: number; cutsY: number; cut: boolean; fits: boolean; trimmed?: boolean; rawW?: number; rawH?: number };
  layouts: Layout[];
  labels: string[];      // name of each layout choice
  layout: Layout | null;
  baseUps?: Record<string, number>; // minimum ordered cells before optional surplus
  backLayout: Layout | null;
  mode: PrintMode;
  /** impressions = plates × blocks (1000-blocks per plate, min 1). */
  sides: { plates: number; blocks: number; impressions: number; perPlate: number; passes: number; autoPlates: boolean; autoPrint: boolean; evened: boolean } | null;
  alt: { mode: PrintMode; plates: number; total: number } | null;
  fullSheets: number;
  requiredFullSheets: number;
  /** Other complete cuts (best first) for "অন্যভাবে কাটলে দেখুন". */
  cutChoices?: { key: string; w: number; h: number; parts: number; full: number; paper: number }[];
  ownCut?: "ok" | "machine" | "sheet" | "product";
  autoBestPaper?: number;
  cost: {
    paper: number; plate: number; printing: number; others: number; shared: number; own: number; total: number;
    markup: number; sell: number;
    shares: {
      itemId: string; name: string; pct: number; pieces: number;
      shared: number; own: number; ownLines: { label: string; amount: number; note: string }[];
      amount: number; perPiece: number; sell: number; sellPerPiece: number;
    }[];
  };
};

// ── Guillotine packer ─────────────────────────────────────────────────────

export type Piece = { itemId: string; w: number; h: number; rotate: boolean };

export function pack(W: number, H: number, pieces: Piece[], gap: number, splitShort: boolean, preferredRotation: Record<string, boolean> = {}): Layout {
  let free: Rect[] = [{ x: 0, y: 0, w: W, h: H }];
  const placed: Placed[] = [];
  let missing = 0;
  for (const p of pieces) {
    let best: { i: number; w: number; h: number; rot: boolean; score: number } | null = null;
    for (let i = 0; i < free.length; i++) {
      const f = free[i];
      const tries: [number, number, boolean][] = [[p.w, p.h, false]];
      if (p.rotate && p.w !== p.h) tries.push([p.h, p.w, true]);
      for (const [w, h, rot] of tries) {
        if (w <= f.w + 1e-6 && h <= f.h + 1e-6) {
          // Keep the preferred direction for this job until it cannot fit.
          // A locally tighter first cell may otherwise block an entire 2×2 grid.
          const score = f.y * 100000 + f.x * 100 + (rot === (preferredRotation[p.itemId] ?? false) ? 0 : 50) + Math.min(f.w - w, f.h - h) / 100;
          if (!best || score < best.score) best = { i, w, h, rot, score };
        }
      }
    }
    if (!best) { missing++; continue; }
    const f = free[best.i];
    placed.push({ x: f.x, y: f.y, w: best.w, h: best.h, itemId: p.itemId, rotated: best.rot });
    const gw = best.w + gap, gh = best.h + gap;
    const rightW = f.w - gw, bottomH = f.h - gh;
    free.splice(best.i, 1);
    // split along the shorter / longer leftover axis
    const horiz = splitShort ? rightW < bottomH : rightW >= bottomH;
    if (horiz) {
      if (rightW > 0) free.push({ x: f.x + gw, y: f.y, w: rightW, h: Math.min(best.h, f.h) });
      if (bottomH > 0) free.push({ x: f.x, y: f.y + gh, w: f.w, h: bottomH });
    } else {
      if (rightW > 0) free.push({ x: f.x + gw, y: f.y, w: rightW, h: f.h });
      if (bottomH > 0) free.push({ x: f.x, y: f.y + gh, w: Math.min(best.w, f.w), h: bottomH });
    }
    free = free.filter((r) => r.w > 0.05 && r.h > 0.05);
  }
  const usedArea = placed.reduce((a, r) => a + r.w * r.h, 0);
  return { placed, free: mergeFree(free), usedArea, areaW: W, areaH: H, util: W * H > 0 ? (usedArea / (W * H)) * 100 : 0, missing };
}

/** Join neighbouring free rectangles that share a full edge. */
function mergeFree(rs: Rect[]): Rect[] {
  const out = rs.map((r) => ({ ...r }));
  const eq = (a: number, b: number) => Math.abs(a - b) < 0.01;
  let changed = true;
  while (changed) {
    changed = false;
    outer: for (let i = 0; i < out.length; i++) for (let j = 0; j < out.length; j++) {
      if (i === j) continue;
      const a = out[i], b = out[j];
      if (eq(a.y, b.y) && eq(a.h, b.h) && eq(a.x + a.w, b.x)) { a.w += b.w; out.splice(j, 1); changed = true; break outer; }
      if (eq(a.x, b.x) && eq(a.w, b.w) && eq(a.y + a.h, b.y)) { a.h += b.h; out.splice(j, 1); changed = true; break outer; }
    }
  }
  return out.sort((a, b) => b.w * b.h - a.w * a.h);
}

/** How many w×h fit into a rectangle (straight or turned). */
export function fitCount(r: { w: number; h: number }, w: number, h: number, gap = 0): number {
  if (w <= 0 || h <= 0) return 0;
  const c = (W: number, H: number, a: number, b: number) =>
    Math.max(0, Math.floor((W + gap) / (a + gap))) * Math.max(0, Math.floor((H + gap) / (b + gap)));
  return Math.max(c(r.w, r.h, w, h), c(r.w, r.h, h, w));
}

/** Piece of the full sheet that goes into the machine (equal division, fewest parts). */
export function pressPiece(SW: number, SH: number, MW: number, MH: number, minW?: number, minH?: number) {
  return pressPieces(SW, SH, MW, MH, minW, minH)[0];
}

export type PressPiece = CutCandidate & { cut: boolean };

/**
 * Every cut of the full sheet that fits the machine (fewest parts first) — the same
 * candidate list the single-Job engine uses (cutCandidates), so one product gives the
 * same plan on both pages. Slivers under the machine's minimum feed size are skipped.
 */
export function pressPieces(SW: number, SH: number, MW: number, MH: number, minW?: number, minH?: number): PressPiece[] {
  return cutCandidates(SW, SH, MW, MH, minW, minH, 8).map((c) => ({ ...c, cut: c.parts > 1 }));
}

// ── Main ──────────────────────────────────────────────────────────────────

/** Tries every machine-fit cut and keeps the one needing the fewest full sheets with all cells placed (ties: fewer parts). */
// Exact-input reuse: identical state → identical (pure) result; never approximates.
const gangCache = new Map<string, GangResult>();
export function computeGang(s0: GangState): GangResult {
  const key = JSON.stringify(s0);
  const hit = gangCache.get(key);
  if (hit) { gangCache.delete(key); gangCache.set(key, hit); return hit; }
  const r = computeGangRaw(s0);
  gangCache.set(key, r);
  if (gangCache.size > 60) gangCache.delete(gangCache.keys().next().value as string);
  return r;
}
function computeGangRaw(s0: GangState): GangResult {
  // Runs, plates and thousands per plate are always automatic (fields removed); old hand-typed values are ignored.
  const s: GangState = { ...s0, runs: "", plates: "", printK: "" };
  const cands = pressPieces(num(s.sheetW), num(s.sheetH), num(s.machineW), num(s.machineH), num(s.minW ?? ""), num(s.minH ?? ""));
  let best = computeGangOn(s, cands[0]);
  const complete = (r: GangResult) => !!r.layout && r.layout.placed.length > 0 && r.layout.missing === 0 && r.runs > 0;
  const all: GangResult[] = [best];
  if (cands.length > 1 && complete(best)) {
    for (const c of cands.slice(1)) {
      const r = computeGangOn(s, c);
      all.push(r);
      if (complete(r) && r.requiredFullSheets < best.requiredFullSheets) best = r;
    }
  }
  const keyOf = (r: GangResult) => `${r.press.w}x${r.press.h}`;
  const seen = new Set<string>();
  const cutChoices = all.filter(complete).sort((a, b) => a.requiredFullSheets - b.requiredFullSheets || a.press.parts - b.press.parts)
    .filter((r) => !seen.has(keyOf(r)) && !!seen.add(keyOf(r)))
    .map((r) => ({ key: keyOf(r), w: r.press.w, h: r.press.h, parts: r.press.parts, full: r.requiredFullSheets, paper: r.cost.paper }));
  const auto = best;
  const SW = num(s.sheetW), SH = num(s.sheetH), MW = num(s.machineW), MH = num(s.machineH);
  const cw = num(s.cutW), ch = num(s.cutH);
  let ownCut: GangResult["ownCut"];
  if (cw > 0 && ch > 0) {
    const fitsM = !(MW > 0 && MH > 0) || (cw <= MW + 1e-6 && ch <= MH + 1e-6) || (ch <= MW + 1e-6 && cw <= MH + 1e-6);
    const a = Math.floor((SW + 1e-6) / cw) * Math.floor((SH + 1e-6) / ch), b = Math.floor((SW + 1e-6) / ch) * Math.floor((SH + 1e-6) / cw);
    if (!fitsM) ownCut = "machine";
    else if (Math.max(a, b) < 1) ownCut = "sheet";
    else {
      const turned = b > a, pw = turned ? ch : cw, ph = turned ? cw : ch;
      const piece: CutCandidate = { w: pw, h: ph, parts: Math.max(a, b), cutsX: Math.floor((SW + 1e-6) / pw), cutsY: Math.floor((SH + 1e-6) / ph), trimmed: false, rawW: pw, rawH: ph, fits: true };
      const r = computeGangOn(s, { ...piece, cut: piece.parts > 1 });
      if (complete(r)) { best = r; ownCut = "ok"; } else ownCut = "product";
    }
  } else if (s.cutKey) {
    const pick = all.find((r) => complete(r) && keyOf(r) === s.cutKey);
    if (pick) best = pick;
  }
  return { ...best, cutChoices, ownCut, autoBestPaper: ownCut === "ok" ? auto.cost.paper : undefined };
}

function computeGangOn(s: GangState, press: ReturnType<typeof pressPiece>): GangResult {
  const gripper = num(s.gripper), margin = num(s.margin), gap = num(s.gap);
  const mode: PrintMode = s.mode ?? "single";
  const gEdges = gripperCountForMode(mode);
  const area: Rect = {
    x: margin, y: gripper + margin,
    w: press.fits ? Math.max(0, press.w - margin * 2) : 0,
    h: press.fits ? Math.max(0, press.h - gripper * gEdges - margin * 2) : 0,
  };

  const twoSided = mode !== "single";
  const samePlate = isSamePlateMode(mode);
  const valid = s.items.map((it) => {
    const sz = itemSize(it), o = orientOf(it);
    const turned = o === "turned";
    return { it, w: turned ? sz.h : sz.w, h: turned ? sz.w : sz.h, canRotate: o === "auto", need: num(it.need) };
  });
  const needs = valid.filter((v) => v.need > 0).map((v) => v.need);
  let baseRuns = num(s.runs) > 0 ? num(s.runs) : needs.length ? Math.min(...needs) : 0;

  const upsFor = (R: number) => valid.map((v) => {
    const manual = num(v.it.ups);
    const ups = manual > 0 ? Math.round(manual) : R > 0 && v.need > 0 ? Math.ceil(v.need / R) : 0;
    // Work-and-turn mirrors A|A around the fold — normally even cells; with one shared
    // back design the right half is the common back, so odd counts work too.
    const even = samePlate && !s.sharedBack && ups % 2 === 1;
    return { ...v, ups: even ? ups + 1 : ups, autoUps: !(manual > 0), even };
  });

  // Fill the sheet: fewest runs whose cells all still fit (the designer's trick: 1000 pcs → 2 cells × 500).
  if (!(num(s.runs) > 0) && area.w > 0 && area.h > 0 && valid.some((v) => !(num(v.it.ups) > 0) && v.need > 0 && v.w > 0 && v.h > 0)) {
    const sized = (p: ReturnType<typeof upsFor>) => p.filter((v) => v.w > 0 && v.h > 0 && v.ups > 0);
    const fits = (p: ReturnType<typeof upsFor>) => {
      const ps = sized(p);
      if (!ps.length) return false;
      if (ps.some((v) => !((v.w <= area.w + 1e-6 && v.h <= area.h + 1e-6) || (v.canRotate && v.h <= area.w + 1e-6 && v.w <= area.h + 1e-6)))) return false;
      const a = ps.reduce((t, v) => t + (samePlate ? (s.sharedBack ? v.ups : v.ups / 2) : v.ups) * (v.w + gap) * (v.h + gap), 0);
      if (a > (area.w + gap) * (area.h + gap) + 1e-6) return false;
      if (twoSided) {
        const gj = ps.map((v) => ({ id: v.it.id, w: v.w, h: v.h }));
        const ups = Object.fromEntries(ps.map((v) => [v.it.id, v.ups]));
        const ok = (t: ReturnType<typeof twoSidedLayouts>) => !!t && t.front.missing === 0;
        const m2 = mode as "b2b" | "wt" | "wtumble";
        if (ok(twoSidedLayouts(area.w, area.h, gj, ups, m2, gap, !!s.sharedBack))) return true;
        return ok(twoSidedLayouts(area.w, area.h, gj.map((g) => (ps.find((v) => v.it.id === g.id)?.canRotate ? { ...g, w: g.h, h: g.w } : g)), ups, m2, gap, !!s.sharedBack));
      }
      const pieces: Piece[] = [];
      for (const v of ps) for (let k = 0; k < v.ups; k++) pieces.push({ itemId: v.it.id, w: v.w, h: v.h, rotate: v.canRotate });
      const rot = ps.filter((v) => v.canRotate && v.w !== v.h).map((v) => v.it.id);
      const prefsList = [{}, Object.fromEntries(rot.map((id) => [id, true]))];
      const sorts: ((x: Piece, y: Piece) => number)[] = [() => 0, (x, y) => y.w * y.h - x.w * x.h, (x, y) => Math.max(y.w, y.h) - Math.max(x.w, x.h)];
      for (const o of sorts) for (const sp of [true, false]) for (const pr of prefsList) if (pack(area.w, area.h, [...pieces].sort(o), gap, sp, pr).missing === 0) return true;
      return false;
    };
    const cand = new Set<number>();
    for (const v of valid) if (!(num(v.it.ups) > 0) && v.need > 0) for (let k = 1; k <= 200; k++) cand.add(Math.ceil(v.need / k));
    for (const R of [...cand].filter((r) => r > 0).sort((a, b) => a - b)) {
      if (fits(upsFor(R))) { baseRuns = R; break; }
    }
  }

  const pre = upsFor(baseRuns);
  const evened = pre.some((v) => v.even);
  const runs = num(s.runs) > 0
    ? num(s.runs)
    : pre.reduce((m, v) => (v.ups > 0 && v.need > 0 ? Math.max(m, Math.ceil(v.need / v.ups)) : m), 0);

  // pieces list
  const pieces: Piece[] = [];
  for (const v of pre) if (v.w > 0 && v.h > 0) for (let k = 0; k < v.ups; k++) pieces.push({ itemId: v.it.id, w: v.w, h: v.h, rotate: v.canRotate });

  const orders: ((a: Piece, b: Piece) => number)[] = [
    () => 0, // list order (↑ ↓ buttons): first job sits at the top
    (a, b) => b.w * b.h - a.w * a.h,
    (a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h),
    (a, b) => Math.min(b.w, b.h) - Math.min(a.w, a.h),
  ];
  const layouts: Layout[] = [];
  const splitOf = new Map<Layout, boolean>();
  const seen = new Set<string>();
  const bigFree = (L: Layout) => (L.free[0]?.w ?? 0) * (L.free[0]?.h ?? 0);
  const better = (a: Layout, b: Layout) => a.missing - b.missing || bigFree(b) - bigFree(a);
  const packBest = (ps: Piece[]) => {
    let best: Layout | null = null;
    for (const o of orders) for (const sp of [true, false]) {
      const L = pack(area.w, area.h, [...ps].sort(o), gap, sp);
      if (!best || better(L, best) < 0) best = L;
    }
    return best;
  };
  if (area.w > 0 && area.h > 0 && pieces.length) {
    const rotatable = pre.filter((v) => v.canRotate && v.w !== v.h && v.ups > 0).map((v) => v.it.id);
    const rotations: Record<string, boolean>[] = [];
    const masks = rotatable.length <= 5 ? 1 << rotatable.length : 2;
    for (let mask = 0; mask < masks; mask++) {
      const prefs: Record<string, boolean> = {};
      rotatable.forEach((id, i) => { prefs[id] = rotatable.length <= 5 ? !!(mask & (1 << i)) : mask === 1; });
      rotations.push(prefs);
    }
    for (const o of orders) for (const sp of [true, false]) for (const prefs of rotations) {
      const L = pack(area.w, area.h, [...pieces].sort(o), gap, sp, prefs);
      const sig = L.placed.map((p) => `${p.itemId}:${p.x.toFixed(2)}:${p.y.toFixed(2)}:${p.w.toFixed(2)}:${p.h.toFixed(2)}`).sort().join("|");
      if (seen.has(sig)) continue;
      seen.add(sig);
      splitOf.set(L, sp);
      layouts.push(L);
    }
    layouts.sort(better);
  }

  // Named, genuinely different choices for the shop (best always first).
  const top: Layout[] = [];
  const labels: string[] = [];
  const shapes: string[] = [];
  const shapeSig = (L: Layout) => L.placed.map((p) => [p.x, p.y, p.w, p.h].map((n) => (Math.round(n * 4) / 4).toFixed(2)).join(":")).sort().join("|");
  const addCand = (L: Layout | null | undefined, label: string) => {
    if (!L || L.placed.length === 0 || top.length >= 6) return;
    if (layouts[0]?.missing === 0 && L.missing !== 0) return;
    const sh = shapeSig(L);
    if (shapes.includes(sh)) return;
    const near = top.some((T) => T.missing === L.missing && Math.abs(T.util - L.util) < 2 && Math.abs(bigFree(T) - bigFree(L)) <= 0.02 * Math.max(1, bigFree(T)));
    if (near && top.length > 0) return;
    top.push(L); labels.push(label); shapes.push(sh);
  };
  if (!twoSided && layouts.length) {
    const minMissing = layouts[0].missing;
    const complete = layouts.filter((L) => L.missing === minMissing);
    addCand(layouts[0], "সবচেয়ে ভালো");
    addCand(packBest(pieces.map((p) => ({ ...p, rotate: false }))), "সব সোজা");
    addCand(packBest(pieces.map((p) => (p.rotate ? { ...p, w: p.h, h: p.w, rotate: false } : { ...p, rotate: false }))), "সব ঘোরানো");
    addCand([...complete].sort((a, b) => bigFree(b) - bigFree(a))[0], "বড় খালি জায়গা রেখে");
    addCand(complete.find((L) => splitOf.get(L) === true), "আড়াআড়ি সারি");
    addCand(complete.find((L) => splitOf.get(L) === false), "লম্বালম্বি সারি");
    for (const L of complete) { if (labels.includes("অন্যভাবে")) break; addCand(L, "অন্যভাবে"); }
  }
  let layout = top[Math.min(s.alt, top.length - 1)] ?? null;
  let backLayout: Layout | null = null;
  if (twoSided && area.w > 0 && area.h > 0) {
    // two-sided: one fixed paired grid (no free rotation) so fronts and backs register
    const gj = pre.filter((v) => v.w > 0 && v.h > 0 && v.ups > 0).map((v) => ({ id: v.it.id, w: v.w, h: v.h }));
    const ups = Object.fromEntries(pre.map((v) => [v.it.id, v.ups]));
    const total = pre.reduce((a, v) => a + (v.w > 0 && v.h > 0 ? v.ups : 0), 0);
    const empty: Layout = { placed: [], free: [], usedArea: 0, areaW: area.w, areaH: area.h, util: 0, missing: total };
    const m2 = mode as "b2b" | "wt" | "wtumble";
    const straight = gj.length ? twoSidedLayouts(area.w, area.h, gj, ups, m2, gap, !!s.sharedBack) : null;
    const canTurn = pre.some((v) => v.canRotate && v.w !== v.h && v.ups > 0);
    const turned = gj.length && canTurn
      ? twoSidedLayouts(area.w, area.h, gj.map((g) => (pre.find((v) => v.it.id === g.id)?.canRotate ? { ...g, w: g.h, h: g.w } : g)), ups, m2, gap, !!s.sharedBack)
      : null;
    const rawOpts = [{ t: straight, label: "সব সোজা" }, { t: turned, label: "সব ঘোরানো" }].filter((o) => o.t && o.t.front.placed.length > 0);
    const opts = rawOpts.some((o) => o.t?.front.missing === 0) ? rawOpts.filter((o) => o.t?.front.missing === 0) : rawOpts;
    const pick = opts.length ? opts[Math.min(s.alt, opts.length - 1)] : null;
    layout = pick ? pick.t!.front : straight ? straight.front : empty;
    backLayout = pick ? pick.t!.back : straight ? straight.back : null;
    if (opts.length > 1) opts.forEach((o) => { top.push(o.t!.front); labels.push(o.label); });
  }

  const rows: ItemRow[] = pre.map((v) => {
    const get = v.ups * runs;
    return {
      item: v.it, w: v.w, h: v.h, need: v.need, ups: v.ups, autoUps: v.autoUps,
      get, extra: v.need > 0 ? get - v.need : 0,
      placed: layout ? layout.placed.filter((p) => p.itemId === v.it.id).length : 0,
    };
  });

  // cost
  const parts = press.parts;
  const requiredFullSheets = runs > 0 ? Math.ceil(runs / parts) : 0;
  const fullSheets = requiredFullSheets + num(s.spare);
  const paper = fullSheets * num(s.paperPrice);
  const front = num(s.front), back = num(s.back);
  const colorsGiven = front > 0 || (twoSided && back > 0);
  const sdFor = (m: PrintMode) => calcSides({ mode: m, front: Math.max(front, m === "single" ? 0 : 1), back: m === "single" ? 0 : back > 0 ? back : front, pressSheets: runs, upsPerPiece: 2 });
  const sd = colorsGiven ? sdFor(mode) : null;
  const autoPlates = !!sd && s.plates.trim() === "";
  const plates = autoPlates ? sd!.plates : num(s.plates);
  // Shop rule: print rate is per plate per 1000 (below 1000 = full 1000).
  const perPlate = sd ? sd.perPlate : runs;
  const autoBlocks = runs > 0 ? printBlocks(perPlate) : 0;
  const autoPrint = (s.printK ?? "").trim() === "";
  const blocks = autoPrint ? autoBlocks : Math.max(0, num(s.printK));
  const printCount = plates * blocks;
  const plate = plates * num(s.plateRate);
  const printing = printCharge(plates, blocks, num(s.printRate));
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const totalPieces = rows.reduce((a, r) => a + (r.need > 0 ? r.need : r.get), 0);
  const sharedCtx = { pieces: totalPieces, sheets: fullSheets, w: num(s.sheetW), h: num(s.sheetH) };
  const others = r2(s.lines.reduce((a, l) => a + costLineAmount(l, sharedCtx), 0));
  const shared = r2(paper + plate + printing + others);
  // each product's own costs (per piece × pieces ordered, or a fixed amount)
  const ownOf = (r: ItemRow) => {
    const pieces = r.need > 0 ? r.need : r.get;
    const lines = (r.item.extras ?? []).map((e) => {
      const c = costLineCalc(e, { pieces, w: r.w, h: r.h });
      return { label: e.label || "খরচ", amount: r2(c.amount), note: c.formula || "মোট" };
    }).filter((l) => l.amount > 0);
    return { pieces, lines, sum: r2(lines.reduce((x, l) => x + l.amount, 0)) };
  };
  const own = r2(rows.reduce((a, r) => a + ownOf(r).sum, 0));
  const total = r2(shared + own);
  const markup = Math.max(0, num(s.markup));
  const withM = (n: number) => r2(r2(n * (1 + markup / 100)) * (1 + Math.max(0, num(s.extraPct)) / 100));
  let alt: GangResult["alt"] = null;
  if (twoSided && colorsGiven) {
    // Compare the cheapest valid other two-sided method (checking actual fit with that method's gripper rule).
    const othersModes: ("b2b" | "wt" | "wtumble")[] = (["b2b", "wt", "wtumble"] as const).filter((m) => m !== mode);
    const gj = pre.filter((v) => v.w > 0 && v.h > 0 && v.ups > 0).map((v) => ({ id: v.it.id, w: v.w, h: v.h }));
    for (const om of othersModes) {
      const og = gripperCountForMode(om);
      const oAreaH = press.fits ? Math.max(0, press.h - gripper * og - margin * 2) : 0;
      const oUps = Object.fromEntries(pre.map((v) => [v.it.id, isSamePlateMode(om) && !s.sharedBack && v.ups % 2 === 1 ? v.ups + 1 : v.ups]));
      const fitsAlt = gj.length > 0 && oAreaH > 0 && !!twoSidedLayouts(area.w, oAreaH, gj, oUps, om, gap, !!s.sharedBack);
      if (!fitsAlt) continue;
      const o = sdFor(om);
      const altTotal = r2(paper + o.plates * num(s.plateRate) + printCharge(o.plates, o.blocks, num(s.printRate)) + others + own);
      if (!alt || altTotal < alt.total) alt = { mode: om, plates: o.plates, total: altTotal };
    }
  }
  const sides = sd || plates > 0
    ? { plates, blocks, impressions: printCount, perPlate, passes: sd ? sd.passes : runs, autoPlates, autoPrint, evened }
    : null;
  const totalArea = rows.reduce((a, r) => a + r.ups * r.w * r.h, 0);
  const shares = rows.filter((r) => r.ups > 0 || (r.item.extras ?? []).some((e) => costLineAmount(e, { pieces: r.need > 0 ? r.need : r.get }) > 0)).map((r) => {
    const pct = totalArea > 0 ? (r.ups * r.w * r.h) / totalArea * 100 : 0;
    const sh = r2((shared * pct) / 100);
    const o = ownOf(r);
    const amount = r2(sh + o.sum);
    const per = (n: number) => (o.pieces > 0 ? Math.round((n / o.pieces) * 1000) / 1000 : 0);
    const sell = withM(amount);
    return { itemId: r.item.id, name: r.item.name || "—", pct, pieces: o.pieces, shared: sh, own: o.sum, ownLines: o.lines, amount, perPiece: per(amount), sell, sellPerPiece: per(sell) };
  });

  const result: GangResult = { rows, runs, area, press, layouts: top, labels, layout, backLayout, mode, sides, alt, fullSheets, requiredFullSheets, cost: { paper, plate, printing, others, shared, own, total, markup, sell: withM(total), shares } };
  return s.fill ? fillGangSurplus(s, result) : result;
}

/** Add only cells that the cutter-safe packer can actually place at the same press run. */
export function fillGangSurplus(s: GangState, base: GangResult): GangResult {
  if (!base.runs || base.layout?.missing !== 0 || base.rows.some((r) => r.ups > 0 && r.placed < r.ups)) return base;
  const eligible = base.rows.filter((r) => r.autoUps && r.need > 0 && r.item.allowExtra !== false && r.w > 0 && r.h > 0);
  if (!eligible.length) return base;
  const baseUps = Object.fromEntries(base.rows.map((r) => [r.item.id, r.ups]));
  const ups = { ...baseUps };
  let best = base;
  // Limit work on large orders; stop as soon as no single extra cell can fit.
  for (let step = 0; step < 30 && Object.values(ups).reduce((a, b) => a + b, 0) < 140; step++) {
    let chosen: { id: string; result: GangResult; area: number; surplus: number } | null = null;
    for (const row of eligible) {
      const id = row.item.id;
      const nextUps = { ...ups, [id]: ups[id] + (isSamePlateMode(base.mode) && !s.sharedBack ? 2 : 1) };
      const candidate = computeGang({ ...s, fill: false, runs: String(base.runs), alt: 0, items: s.items.map((it) => ({ ...it, ups: String(nextUps[it.id] ?? 0) })) });
      if (candidate.layout?.missing !== 0 || candidate.rows.some((r) => r.ups > 0 && r.placed < r.ups) || candidate.backLayout?.missing) continue;
      const area = candidate.layout.usedArea;
      const surplus = (ups[id] * base.runs - row.need) / Math.max(1, row.need);
      if (!chosen || area > chosen.area + 1e-6 || (Math.abs(area - chosen.area) < 1e-6 && surplus < chosen.surplus)) chosen = { id, result: candidate, area, surplus };
    }
    if (!chosen) break;
    ups[chosen.id] += isSamePlateMode(base.mode) && !s.sharedBack ? 2 : 1;
    best = chosen.result;
  }
  if (best === base) return base;
  // Surplus mode changes the chosen cells, not the saved manual/automatic status.
  return { ...best, baseUps, cost: base.cost, rows: best.rows.map((row) => ({ ...row, autoUps: base.rows.find((r) => r.item.id === row.item.id)?.autoUps ?? false })) };
}

export const GANG_COLORS = [
  "hsl(259 80% 60%)", "hsl(38 92% 50%)", "hsl(188 80% 42%)", "hsl(330 75% 58%)",
  "hsl(152 60% 40%)", "hsl(0 72% 55%)", "hsl(215 80% 55%)", "hsl(80 60% 42%)",
];

export const fmt = (n: number) => (Math.round(n * 100) / 100).toString();
