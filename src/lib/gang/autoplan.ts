// Auto gang planner: split an order into groups, pick the cheapest machine per group,
// decide cells (ups) per job and the run count. Uses the guillotine packer from compute.ts.
// Two-sided jobs: back-to-back (separate front/back plates) or work-and-turn (A+B on one plate,
// sheet turned side-to-side). Plates/impressions come from calcSides, same rule as the Job tab.
import { A_SERIES } from "@/lib/cutting/aseries";
import type { Machine } from "@/lib/magazine/machines";
import { calcSides, gripperCountForMode, isSamePlateMode, type PrintMode } from "@/lib/press/sides";
import { pack, pressPieces, num, newId, type Layout, type Piece } from "./compute";
import { twoSidedLayouts } from "./pairgrid";
import type { SegmentState } from "@/lib/press/segment";

export type OrderItem = {
  id: string; name: string; size: string; w: string; h: string;
  books?: string; pages?: string; qty: string; // legacy saves may contain books/pages
  colors: string; back?: string; sides: "1" | "2"; // colors = front colours
  /** Special (Pantone) ink — cannot ride on another job's CMYK plates. */ spot?: boolean;
  extras?: import("@/lib/gang/compute").ItemExtra[]; // this product's own costs
};

export type AutoState = { /** Own press-piece size (inch); blank = software picks per machine. */ cutW?: string; cutH?: string; name: string; customer: string; items: OrderItem[]; sheetW: string; sheetH: string; paperPrice: string; gripper: string; spare: string; /** Gap between products (inch); blank = 0. */ gap?: string; /** Margin on all four sides (inch); blank = 0. */ margin?: string; profitPct?: string; extraPct?: string; /** All two-sided jobs share one common back design → odd cell counts work in back-to-back (work-and-turn). */ sharedBack?: boolean; parts?: SegmentState[]; /** Shared costs for all jobs (cutting, tax...) — universal box lines, split across products. */ lines?: import("@/lib/gang/compute").ItemExtra[] };


export const newOrderItem = (): OrderItem => ({ id: newId(), name: "", size: "", w: "", h: "", qty: "", colors: "1", back: "", sides: "1" });
/** Copy one Auto Gang product as an independent row, including independent own-cost lines. */
export const duplicateOrderItem = (item: OrderItem): OrderItem => ({
  ...item,
  id: newId(),
  extras: item.extras?.map((extra) => ({ ...extra, id: newId() })),
});
export const emptyAuto = (): AutoState => ({ name: "", customer: "", items: [newOrderItem()], sheetW: "", sheetH: "", paperPrice: "", gripper: "0.5", spare: "" });

/** Convert old book × page orders into the single piece count used by gang layouts. */
export function normalizeAutoState(state: AutoState): AutoState {
  return { ...state, parts: Array.isArray(state.parts) ? state.parts.filter((p) => p.kind === "print" || p.kind === "material" || p.kind === "cost") : [], items: (Array.isArray(state.items) ? state.items : []).map((it) => {
    if (!it.books && !it.pages) return it;
    const qty = num(it.books) > 0 ? (num(it.pages) > 0 ? String(num(it.books) * num(it.pages)) : "") : it.qty;
    const { books, pages, ...rest } = it;
    return { ...rest, qty };
  }) };
}

export function orderSize(it: OrderItem) {
  const a = A_SERIES.find((e) => e.name === it.size.trim().toUpperCase());
  if (a) return { w: a.w, h: a.h };
  const m = it.size.match(/([\d.]+)\s*[x×*]\s*([\d.]+)/i);
  if (m) return { w: +m[1], h: +m[2] };
  return { w: num(it.w), h: num(it.h) };
}
export const orderNeed = (it: OrderItem) => (num(it.books) > 0 ? num(it.books) * num(it.pages) : num(it.qty));

export type Job = { id: string; name: string; w: number; h: number; need: number; colors: number; back: number; sides: number; spot?: boolean };

export type GroupPlan = {
  machine: Machine; jobs: Job[]; ups: Record<string, number>; runs: number;
  pieceW: number; pieceH: number; parts: number; cutsX: number; cutsY: number; requiredFullSheets: number; fullSheets: number;
  trimmed: boolean; rawW: number; rawH: number; // piece is trimmed to pieceW×pieceH off rawW×rawH
  plates: number; paper: number; plate: number; printing: number; total: number;
  layout: Layout; backLayout: Layout | null; colors: number; back: number; sides: number; rateMissing: boolean;
  mode: PrintMode; passes: number; impressions: number; perPlate: number;
  alt: { mode: PrintMode; total: number; plates: number } | null; // the other two-side method
  wtNote: string;                                                  // why work-and-turn is not possible
  compare: { name: string; total: number }[];                      // same group on other machines
};
export type AutoPlan = { groups: GroupPlan[]; total: number; label: string; /** vs. the other way (together vs separate colour runs): positive = this plan saves that much */ mergeNote?: { merged: boolean; diff: number } };

export const hasRates = (m: Machine) => num(m.plateRate) > 0 && num(m.printRate) > 0;

type Ctx = { W: number; H: number; pieceW: number; pieceH: number; grip: number; margin: number; parts: number; cutsX: number; cutsY: number; front: number; back: number; sides: number; plateRate: number; printRate: number; minImp: number; trimmed: boolean; rawW: number; rawH: number; gap: number };

/** turn=false: gripper on the long side (W = short); turn=true: gripper on the short side (W = long). */
function ctxFor(jobs: Job[], m: Machine, s: AutoState, turn: boolean, pp: ReturnType<typeof pressPieces>[number], gEdges: 1 | 2 = 1): Ctx | null {
  if (!pp.fits) return null;
  const grip = num(s.gripper);
  const lo = Math.min(pp.w, pp.h), hi = Math.max(pp.w, pp.h);
  const mg = num(s.margin ?? "");
  const pieceW = turn ? hi : lo;
  const pieceH = turn ? lo : hi;
  const W = pieceW - 2 * mg, H = pieceH - grip * gEdges - 2 * mg;
  if (W <= 0 || H <= 0) return null;
  for (const j of jobs) if (!((j.w <= W && j.h <= H) || (j.h <= W && j.w <= H))) return null;
  return {
    W, H, pieceW, pieceH, grip, margin: mg, parts: pp.parts, cutsX: pp.cutsX, cutsY: pp.cutsY, trimmed: !!pp.trimmed, rawW: pp.rawW, rawH: pp.rawH,
    front: Math.max(...jobs.map((j) => j.colors)), back: Math.max(...jobs.map((j) => j.back)), sides: Math.max(...jobs.map((j) => j.sides)),
    plateRate: num(m.plateRate), printRate: num(m.printRate), minImp: 1000, gap: num(s.gap ?? ""),
  };
}

function costFor(c: Ctx, jobs: Job[], ups: Record<string, number>, mode: PrintMode, s: AutoState) {
  const runs = Math.max(...jobs.map((j) => Math.ceil(j.need / ups[j.id])));
  const requiredFullSheets = Math.ceil(runs / c.parts);
  const fullSheets = requiredFullSheets + num(s.spare);
  const sd = calcSides({ mode, front: c.front, back: mode === "single" ? 0 : c.back, pressSheets: runs, upsPerPiece: 2, minImp: c.minImp });
  const paper = fullSheets * num(s.paperPrice);
  const plate = sd.plates * c.plateRate;
  const printing = sd.impressions * c.printRate;
  return { runs, requiredFullSheets, fullSheets, paper, plate, printing, total: paper + plate + printing, plates: sd.plates, passes: sd.passes, impressions: sd.impressions, perPlate: sd.perPlate };
}

const SORTS = [(x: Piece, y: Piece) => y.w * y.h - x.w * x.h, (x: Piece, y: Piece) => Math.max(y.w, y.h) - Math.max(x.w, x.h)];
function bestPack(W: number, H: number, pieces: Piece[], gap = 0): Layout | null {
  let L: Layout | null = null;
  const ids = [...new Set(pieces.filter((p) => p.rotate && p.w !== p.h).map((p) => p.itemId))];
  const masks = ids.length <= 5 ? 1 << ids.length : 2;
  for (const sort of SORTS) for (const sp of [true, false]) for (let mask = 0; mask < masks; mask++) {
    const directions = Object.fromEntries(ids.map((id, i) => [id, ids.length <= 5 ? !!(mask & (1 << i)) : mask === 1]));
    const t = pack(W, H, [...pieces].sort(sort), gap, sp, directions);
    if (!L || t.missing < L.missing) L = t;
  }
  return L && L.missing === 0 ? L : null;
}

/** Lay out cells for a mode. Two-sided = fixed paired grid; work-and-turn: A left half, B mirrored right half. */
function layoutFor(c: Ctx, jobs: Job[], ups: Record<string, number>, mode: PrintMode, sharedBack = false): { front: Layout; back: Layout | null } | null {
  if (mode === "single") {
    const pieces: Piece[] = [];
    for (const j of jobs) for (let k = 0; k < ups[j.id]; k++) pieces.push({ itemId: j.id, w: j.w, h: j.h, rotate: true });
    const L = bestPack(c.W, c.H, pieces, c.gap);
    return L ? { front: L, back: null } : null;
  }
  return twoSidedLayouts(c.W, c.H, jobs, ups, mode as "b2b" | "wt" | "wtumble", c.gap, sharedBack);
}

function makePlan(m: Machine, c: Ctx, jobs: Job[], ups: Record<string, number>, mode: PrintMode, cost: ReturnType<typeof costFor>, lay: { front: Layout; back: Layout | null }): GroupPlan {
  return {
    machine: m, jobs, ups, runs: cost.runs, pieceW: c.pieceW, pieceH: c.pieceH, parts: c.parts,
    trimmed: c.trimmed, rawW: c.rawW, rawH: c.rawH,
    cutsX: c.cutsX, cutsY: c.cutsY,
    requiredFullSheets: cost.requiredFullSheets, fullSheets: cost.fullSheets,
    plates: cost.plates, paper: cost.paper, plate: cost.plate, printing: cost.printing, total: cost.total,
    layout: lay.front, backLayout: lay.back, colors: c.front, back: c.back, sides: c.sides,
    rateMissing: !(c.plateRate > 0 && c.printRate > 0), mode, passes: cost.passes, impressions: cost.impressions, perPlate: cost.perPlate,
    alt: null, wtNote: "", compare: [],
  };
}

function groupCostMode(jobs: Job[], m: Machine, s: AutoState, mode: PrintMode): GroupPlan | null {
  const a = groupCostModeOn(jobs, m, s, mode, false), b = groupCostModeOn(jobs, m, s, mode, true);
  return !a ? b : !b ? a : b.total < a.total - 0.01 ? b : a;
}

/** Own cut size when it fits this machine and sheet; otherwise the normal cut list. */
function piecesFor(s: AutoState, m: Machine): ReturnType<typeof pressPieces> {
  const SW = num(s.sheetW), SH = num(s.sheetH), cw = num(s.cutW), ch = num(s.cutH);
  if (cw > 0 && ch > 0) {
    const fitsM = (cw <= m.w + 1e-6 && ch <= m.h + 1e-6) || (ch <= m.w + 1e-6 && cw <= m.h + 1e-6);
    const a = Math.floor((SW + 1e-6) / cw) * Math.floor((SH + 1e-6) / ch), b = Math.floor((SW + 1e-6) / ch) * Math.floor((SH + 1e-6) / cw);
    if (fitsM && Math.max(a, b) >= 1) {
      const t = b > a, w = t ? ch : cw, h = t ? cw : ch, parts = Math.max(a, b);
      return [{ w, h, parts, cutsX: Math.floor((SW + 1e-6) / w), cutsY: Math.floor((SH + 1e-6) / h), trimmed: false, rawW: w, rawH: h, fits: true, cut: parts > 1 }];
    }
  }
  return pressPieces(SW, SH, m.w, m.h, m.minW, m.minH);
}

function groupCostModeOn(jobs: Job[], m: Machine, s: AutoState, mode: PrintMode, turn: boolean): GroupPlan | null {
  let best: GroupPlan | null = null;
  for (const pp of piecesFor(s, m)) {
    const g = groupCostOnPiece(jobs, m, s, mode, turn, pp);
    if (g && (!best || g.total < best.total - 0.01 || (Math.abs(g.total - best.total) <= 0.01 && g.fullSheets < best.fullSheets))) best = g;
  }
  return best;
}

function groupCostOnPiece(jobs: Job[], m: Machine, s: AutoState, mode: PrintMode, turn: boolean, pp: ReturnType<typeof pressPieces>[number]): GroupPlan | null {
  const c = ctxFor(jobs, m, s, turn, pp, gripperCountForMode(mode));
  if (!c) return null;
  const samePlate = isSamePlateMode(mode);
  const area = samePlate ? (c.W * c.H) / 2 : c.W * c.H;
  const cand = new Set<number>();
  for (const j of jobs) for (let k = 1; k <= 60; k++) cand.add(Math.ceil(j.need / k));
  const runsList = [...cand].filter((r) => r > 0).sort((a, b) => a - b);
  let best: GroupPlan | null = null;
  for (const R of runsList) {
    const ups: Record<string, number> = {};
    let a = 0;
    for (const j of jobs) {
      let u = Math.ceil(j.need / R);
      if (samePlate && !s.sharedBack && u % 2) u++;
      ups[j.id] = u;
      const half = samePlate ? (s.sharedBack ? u : u / 2) : u;
      a += half * j.w * j.h;
    }
    if (a > area + 1e-6) continue;
    const cost = costFor(c, jobs, ups, mode, s);
    if (best && cost.total >= best.total) continue;
    const lay = layoutFor(c, jobs, ups, mode, !!s.sharedBack);
    if (!lay) continue;
    best = makePlan(m, c, jobs, ups, mode, cost, lay);
  }
  return best;
}

/** Best plan for one group on one machine; two-sided groups try both methods and keep the other as `alt`. */
// Exact memo: identical inputs (whole state + jobs + machine + method) always give the identical answer,
// so a repeated call returns the stored answer instead of redoing the same work.
const GC_MEMO = new Map<string, GroupPlan | null>();
function groupCost(jobs: Job[], m: Machine, s: AutoState, force?: PrintMode): GroupPlan | null {
  const key = JSON.stringify([s, jobs, m, force ?? ""]);
  if (GC_MEMO.has(key)) return GC_MEMO.get(key)!;
  const r = groupCostRaw(jobs, m, s, force);
  if (GC_MEMO.size > 3000) GC_MEMO.clear();
  GC_MEMO.set(key, r);
  return r;
}
function groupCostRaw(jobs: Job[], m: Machine, s: AutoState, force?: PrintMode): GroupPlan | null {
  const sides = Math.max(...jobs.map((j) => j.sides));
  if (sides === 1) return groupCostMode(jobs, m, s, "single");
  // one-sided jobs riding a two-sided sheet: Sheetwise (separate plates) only (their back cell stays blank)
  if (new Set(jobs.map((j) => j.sides)).size > 1) force = "b2b";
  const b2b = !force || force === "b2b" ? groupCostMode(jobs, m, s, "b2b") : null;
  const wt = !force || force === "wt" ? groupCostMode(jobs, m, s, "wt") : null;
  const wtumble = !force || force === "wtumble" ? groupCostMode(jobs, m, s, "wtumble") : null;
  const wtNote = wt || wtumble ? "" : "সব কাজ জোড়ায় জোড়ায় (সামনে A + পিছনে B) শিটের অর্ধেকে বসছে না";
  // When auto-picking: Work-and-Turn wins ties over Sheetwise; Work-and-Tumble (2-Gripper) wins only when strictly cheaper (or when Work-and-Turn does not fit).
  let pick: GroupPlan | null = null;
  if (force === "wt") pick = wt;
  else if (force === "wtumble") pick = wtumble;
  else if (force === "b2b") pick = b2b;
  else {
    pick = !wt ? b2b : !b2b ? wt : wt.total <= b2b.total ? wt : b2b;
    if (wtumble && (!pick || wtumble.total < pick.total - 0.01)) pick = wtumble;
  }
  if (!pick) return null;
  const others = [b2b, wt, wtumble].filter((x): x is GroupPlan => !!x && x !== pick).sort((a, b) => a.total - b.total);
  const other = others[0] ?? null;
  pick = { ...pick, wtNote, alt: other ? { mode: other.mode, total: other.total, plates: other.plates } : null };
  return pick;
}

const mArea = (m: Machine) => m.w * m.h;

function bestForGroup(jobs: Job[], machines: Machine[], s: AutoState, cache: Map<string, GroupPlan | null>) {
  const key = jobs.map((j) => j.id).sort().join(",");
  if (cache.has(key)) return cache.get(key)!;
  let best: GroupPlan | null = null;
  const compare: { name: string; total: number }[] = [];
  for (const m of machines) {
    const g = groupCost(jobs, m, s);
    if (!g) continue;
    compare.push({ name: m.name, total: g.total });
    // nearly the same price → the smaller machine wins (less setup, frees the big press)
    if (!best || g.total < best.total - 1 || (Math.abs(g.total - best.total) <= 1 && mArea(m) < mArea(best.machine))) best = g;
  }
  if (best) best = { ...best, compare: compare.sort((a, b) => a.total - b.total) };
  cache.set(key, best);
  return best;
}

/** All ways to put jobs into at most k groups (restricted growth strings). */
function partitions<T>(xs: T[], k: number): T[][][] {
  const out: T[][][] = [];
  const rec = (i: number, groups: T[][]) => {
    if (out.length > 4000) return;
    if (i === xs.length) { out.push(groups.map((g) => [...g])); return; }
    for (let g = 0; g < groups.length; g++) { groups[g].push(xs[i]); rec(i + 1, groups); groups[g].pop(); }
    if (groups.length < k) { groups.push([xs[i]]); rec(i + 1, groups); groups.pop(); }
  };
  rec(0, []);
  return out;
}

function buildJobs(s: AutoState): Job[] {
  return s.items.map((it) => {
    const sides = it.sides === "2" ? 2 : 1;
    const front = Math.max(1, num(it.colors));
    const back = sides === 2 ? (num(it.back) > 0 ? num(it.back) : front) : 0;
    return { id: it.id, name: it.name || "কাজ", ...orderSize(it), need: orderNeed(it), colors: front, back, sides, ...(it.spot ? { spot: true } : {}) };
  }).filter((j) => j.w > 0 && j.h > 0 && j.need > 0);
}

const classKey = (j: Job, sharedBack = false) => (j.sides === 2 ? `2-${j.colors}-${sharedBack ? "shared" : j.back}` : `1-${j.colors}`);

/** Machines the auto planner compares: enabled and with both rates typed (blank rate ≠ free). */
export function usableMachines(all: Machine[], fixed?: string) {
  const en = all.filter((m) => m.enabled && (!fixed || m.id === fixed));
  if (fixed) return { machines: en, skipped: [] as Machine[] };
  const rated = en.filter(hasRates);
  return { machines: rated, skipped: en.filter((m) => !hasRates(m)) };
}

/** With a usable own cut size, only machines that take that size are compared — otherwise a cheaper
 *  machine's normal cut silently replaced the user's size. Unusable own size keeps all machines. */
function ownCutMachines(machines: Machine[], s: AutoState): Machine[] {
  const cw = num(s.cutW), ch = num(s.cutH), SW = num(s.sheetW), SH = num(s.sheetH);
  if (!(cw > 0 && ch > 0)) return machines;
  const fromSheet = Math.max(Math.floor((SW + 1e-6) / cw) * Math.floor((SH + 1e-6) / ch), Math.floor((SW + 1e-6) / ch) * Math.floor((SH + 1e-6) / cw)) >= 1;
  if (!fromSheet) return machines;
  const fit = machines.filter((m) => (cw <= m.w + 1e-6 && ch <= m.h + 1e-6) || (ch <= m.w + 1e-6 && cw <= m.h + 1e-6));
  return fit.length ? fit : machines;
}

/** Names of jobs that fit on no usable machine even alone — left out so the rest still get a plan. */
export function unfitJobs(s: AutoState, allMachines: Machine[], fixed?: string): string[] {
  const machines = ownCutMachines(usableMachines(allMachines, fixed).machines, s);
  if (!machines.length || !(num(s.sheetW) > 0 && num(s.sheetH) > 0)) return [];
  return buildJobs(s).filter((j) => !machines.some((m) => groupCost([j], m, s))).map((j) => j.name);
}

function runClasses(jobs: Job[], key: (j: Job) => string, machines: Machine[], s: AutoState, cache: Map<string, GroupPlan | null>): AutoPlan[] {
  const classes = new Map<string, Job[]>();
  for (const j of jobs) { const k = key(j); classes.set(k, [...(classes.get(k) ?? []), j]); }
  const perClass: AutoPlan[][] = [];
  for (const cls of classes.values()) {
    const maxK = Math.min(cls.length, cls.length > 9 ? 2 : 3);
    const found: AutoPlan[] = [];
    for (const parts of partitions(cls, maxK)) {
      const groups: GroupPlan[] = [];
      let ok = true;
      for (const p of parts) { const g = bestForGroup(p, machines, s, cache); if (!g) { ok = false; break; } groups.push(g); }
      if (ok) found.push({ groups, total: groups.reduce((a, g) => a + g.total, 0), label: "" });
    }
    found.sort((a, b) => a.total - b.total || a.groups.length - b.groups.length);
    if (!found.length) return [];
    perClass.push(found.slice(0, 6));
  }
  let combos: AutoPlan[] = [{ groups: [], total: 0, label: "" }];
  for (const list of perClass) {
    const next: AutoPlan[] = [];
    for (const c of combos) for (const l of list) next.push({ groups: [...c.groups, ...l.groups], total: c.total + l.total, label: "" });
    combos = next.sort((a, b) => a.total - b.total).slice(0, 12);
  }
  return combos;
}

export function autoPlans(s: AutoState, allMachines: Machine[], fixed?: string): AutoPlan[] {
  const machines = ownCutMachines(usableMachines(allMachines, fixed).machines, s);
  const jobs = buildJobs(s).filter((j) => machines.some((m) => groupCost([j], m, s)));
  if (!jobs.length || !machines.length || !(num(s.sheetW) > 0 && num(s.sheetH) > 0)) return [];
  const cache = new Map<string, GroupPlan | null>();
  // separate colour classes, plus a merged try: lower-colour jobs ride on the higher-colour plates
  // (e.g. 1-colour on the black plate of a 4-colour run) — kept only when strictly cheaper.
  // Special (spot) inks never ride on other plates, so they keep their own class.
  const ck = (j: Job) => (j.spot ? `spot-${j.id}` : classKey(j, !!s.sharedBack));
  const sideKey = (j: Job) => (j.spot ? ck(j) : j.sides === 2 ? `2-${s.sharedBack ? "shared" : "own"}` : "1");
  const allKey = (j: Job) => (j.spot ? ck(j) : "all");
  const nC = new Set(jobs.map(ck)).size;
  const sep = runClasses(jobs, ck, machines, s, cache);
  const merged = new Set(jobs.map(sideKey)).size < nC ? runClasses(jobs, sideKey, machines, s, cache) : [];
  const all = new Set(jobs.map(allKey)).size < new Set(jobs.map(sideKey)).size ? runClasses(jobs, allKey, machines, s, cache) : [];
  const combos = [...sep, ...merged, ...all].sort((a, b) => a.total - b.total || a.groups.length - b.groups.length);
  const bestSep = sep[0]?.total, joined = [...merged, ...all].sort((a, b) => a.total - b.total)[0]?.total;
  const isMerged = (p: AutoPlan) => p.groups.some((g) => new Set(g.jobs.map(ck)).size > 1);
  if (bestSep != null && joined != null) for (const p of combos) {
    p.mergeNote = isMerged(p) ? { merged: true, diff: bestSep - p.total } : { merged: false, diff: joined - p.total };
  }
  const seen = new Set<string>();
  return combos.filter((p) => {
    p.label = p.groups.map((g) => g.machine.name).join(" + ");
    const sig = p.groups.map((g) => `${g.machine.id}:${g.jobs.map((j) => j.id).sort()}`).sort().join("|");
    if (seen.has(sig)) return false; seen.add(sig); return true;
  }).slice(0, 6);
}

/** Cost one group with fixed ups per job (used for manual edits). Work-and-turn rounds odd cells up. */
export function costGroupFixed(jobs: Job[], m: Machine, s: AutoState, upsIn: Record<string, number>, modeIn?: PrintMode): GroupPlan | null {
  const a = costGroupFixedOn(jobs, m, s, upsIn, modeIn, false), b = costGroupFixedOn(jobs, m, s, upsIn, modeIn, true);
  return !a ? b : !b ? a : b.total < a.total - 0.01 ? b : a;
}

function costGroupFixedOn(jobs: Job[], m: Machine, s: AutoState, upsIn: Record<string, number>, modeIn: PrintMode | undefined, turn: boolean): GroupPlan | null {
  let best: GroupPlan | null = null;
  for (const pp of piecesFor(s, m)) {
    const g = costGroupFixedOnPiece(jobs, m, s, upsIn, modeIn, turn, pp);
    if (g && (!best || g.total < best.total - 0.01 || (Math.abs(g.total - best.total) <= 0.01 && g.fullSheets < best.fullSheets))) best = g;
  }
  return best;
}

function costGroupFixedOnPiece(jobs: Job[], m: Machine, s: AutoState, upsIn: Record<string, number>, modeIn: PrintMode | undefined, turn: boolean, pp: ReturnType<typeof pressPieces>[number]): GroupPlan | null {
  const sides = Math.max(...jobs.map((j) => j.sides));
  const mode: PrintMode = sides === 1 ? "single" : modeIn && modeIn !== "single" ? modeIn : "b2b";
  const c = ctxFor(jobs, m, s, turn, pp, gripperCountForMode(mode));
  if (!c) return null;
  const samePlate = isSamePlateMode(mode);
  const ups: Record<string, number> = {};
  for (const j of jobs) {
    let u = Math.max(1, upsIn[j.id] ?? 1);
    if (samePlate && !s.sharedBack && u % 2) u++;
    ups[j.id] = u;
  }
  const cost = costFor(c, jobs, ups, mode, s);
  if (!(cost.runs > 0)) return null;
  const lay = layoutFor(c, jobs, ups, mode, !!s.sharedBack);
  if (!lay) return null;
  const g = makePlan(m, c, jobs, ups, mode, cost, lay);
  if (c.sides === 2) {
    const others: ("b2b" | "wt" | "wtumble")[] = (["b2b", "wt", "wtumble"] as const).filter((om) => om !== mode);
    let bestAlt: { mode: PrintMode; total: number; plates: number } | null = null;
    let anySamePlateFits = samePlate;
    for (const om of others) {
      const ocCtx = ctxFor(jobs, m, s, turn, pp, gripperCountForMode(om));
      if (!ocCtx) continue;
      const oUps = Object.fromEntries(jobs.map((j) => [j.id, isSamePlateMode(om) && !s.sharedBack && ups[j.id] % 2 ? ups[j.id] + 1 : ups[j.id]]));
      if (!layoutFor(ocCtx, jobs, oUps, om, !!s.sharedBack)) continue;
      if (isSamePlateMode(om)) anySamePlateFits = true;
      const oc = costFor(ocCtx, jobs, oUps, om, s);
      if (!bestAlt || oc.total < bestAlt.total) bestAlt = { mode: om, total: oc.total, plates: oc.plates };
    }
    g.alt = bestAlt;
    if (mode === "b2b" && !anySamePlateFits) g.wtNote = "এই ঘরগুলো জোড়ায় অর্ধেক শিটে বসছে না";
  }
  return g;
}

/** A hand-edited arrangement: which jobs sit in which group, on which machine, with how many cells. */
export type ManualGroup = { machineId: string; jobIds: string[]; ups: Record<string, number>; mode?: PrintMode };

export function planToManual(p: AutoPlan): ManualGroup[] {
  return p.groups.map((g) => ({ machineId: g.machine.id, jobIds: g.jobs.map((j) => j.id), ups: { ...g.ups }, mode: g.mode }));
}

/** Recompute a hand-edited arrangement into a full plan. Null if any group no longer fits. */
export function buildManualPlan(s: AutoState, allMachines: Machine[], groups: ManualGroup[]): AutoPlan | null {
  const jobs = buildJobs(s);
  const gs: GroupPlan[] = [];
  for (const mg of groups) {
    const m = allMachines.find((x) => x.id === mg.machineId && x.enabled);
    if (!m) return null;
    const js = mg.jobIds.map((id) => jobs.find((j) => j.id === id)).filter((j): j is Job => !!j);
    if (!js.length) continue;
    // one-sided jobs may ride a two-sided sheet only back-to-back (blank back cell)
    const mixed = new Set(js.map((j) => j.sides)).size > 1;
    const g = costGroupFixed(js, m, s, mg.ups, mixed ? "b2b" : mg.mode);
    if (!g) return null;
    gs.push(g);
  }
  if (!gs.length) return null;
  return { groups: gs, total: gs.reduce((a, g) => a + g.total, 0), label: gs.map((g) => g.machine.name).join(" + ") };
}

/** Parse a pasted order like the shop's text ("Size: A4", "Quantity: 10 Books", "Pages: 1,000 Pages / Book"). */
export function parseOrderText(text: string): OrderItem[] {
  const blocks = text.split(/\n\s*(?=\d+\.\s)/).filter((b) => /^\s*\d+\.\s/.test(b));
  return blocks.map((b) => {
    const it = newOrderItem();
    it.name = (b.match(/^\s*\d+\.\s*(.+)/)?.[1] ?? "").trim();
    const size = b.match(/Size:\s*([^\n]+)/i)?.[1] ?? "";
    const m = size.match(/([\d.]+)\s*[x×*]\s*([\d.]+)/);
    it.size = m ? `${m[1]}x${m[2]}` : size.trim().split(/\s/)[0] || "A4";
    const n = (s?: string) => (s ? s.replace(/,/g, "") : "");
    const q = b.match(/Quantity:\s*([\d,]+)\s*(\w+)?/i);
    const per = b.match(/([\d,]+)\s*Pages?\s*\/\s*Book/i);
    if (q && /book/i.test(q[2] ?? "")) it.qty = per ? String(Number(n(q[1])) * Number(n(per[1]))) : "";
    else it.qty = n(q?.[1]);
    if (/Print:\s*Colou?r/i.test(b)) it.colors = "4";
    return it;
  });
}
