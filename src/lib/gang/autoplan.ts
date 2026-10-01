// Auto gang planner: split an order into groups, pick the cheapest machine per group,
// decide cells (ups) per job and the run count. Uses the guillotine packer from compute.ts.
// Two-sided jobs: back-to-back (separate front/back plates) or work-and-turn (A+B on one plate,
// sheet turned side-to-side). Plates/impressions come from calcSides, same rule as the Job tab.
import { A_SERIES } from "@/lib/cutting/aseries";
import type { Machine } from "@/lib/magazine/machines";
import { calcSides, type PrintMode } from "@/lib/press/sides";
import { pack, pressPiece, num, newId, type Layout, type Piece } from "./compute";

export type OrderItem = {
  id: string; name: string; size: string; w: string; h: string;
  books: string; pages: string; qty: string; // qty used when books blank
  colors: string; back?: string; sides: "1" | "2"; // colors = front colours
};

export type AutoState = { name: string; customer: string; items: OrderItem[]; sheetW: string; sheetH: string; paperPrice: string; gripper: string; spare: string };

export const newOrderItem = (): OrderItem => ({ id: newId(), name: "", size: "A4", w: "", h: "", books: "", pages: "", qty: "", colors: "1", back: "", sides: "1" });
export const emptyAuto = (): AutoState => ({ name: "", customer: "", items: [newOrderItem()], sheetW: "23", sheetH: "36", paperPrice: "", gripper: "0.5", spare: "" });

export function orderSize(it: OrderItem) {
  const a = A_SERIES.find((e) => e.name === it.size.trim().toUpperCase());
  if (a) return { w: a.w, h: a.h };
  const m = it.size.match(/([\d.]+)\s*[x×*]\s*([\d.]+)/i);
  if (m) return { w: +m[1], h: +m[2] };
  return { w: num(it.w), h: num(it.h) };
}
export const orderNeed = (it: OrderItem) => (num(it.books) > 0 ? num(it.books) * num(it.pages) : num(it.qty));

export type Job = { id: string; name: string; w: number; h: number; need: number; colors: number; back: number; sides: number };

export type GroupPlan = {
  machine: Machine; jobs: Job[]; ups: Record<string, number>; runs: number;
  pieceW: number; pieceH: number; parts: number; fullSheets: number;
  plates: number; paper: number; plate: number; printing: number; total: number;
  layout: Layout; backLayout: Layout | null; colors: number; back: number; sides: number; rateMissing: boolean;
  mode: PrintMode; passes: number; impressions: number; perPlate: number;
  alt: { mode: PrintMode; total: number; plates: number } | null; // the other two-side method
  wtNote: string;                                                  // why work-and-turn is not possible
  compare: { name: string; total: number }[];                      // same group on other machines
};
export type AutoPlan = { groups: GroupPlan[]; total: number; label: string };

export const hasRates = (m: Machine) => num(m.plateRate) > 0 && num(m.printRate) > 0;

type Ctx = { W: number; H: number; grip: number; parts: number; front: number; back: number; sides: number; plateRate: number; printRate: number; minImp: number };

function ctxFor(jobs: Job[], m: Machine, s: AutoState): Ctx | null {
  const pp = pressPiece(num(s.sheetW), num(s.sheetH), m.w, m.h);
  if (!pp.fits) return null;
  const grip = num(s.gripper);
  const W = Math.min(pp.w, pp.h), H = Math.max(pp.w, pp.h) - grip;
  if (W <= 0 || H <= 0) return null;
  for (const j of jobs) if (!((j.w <= W && j.h <= H) || (j.h <= W && j.w <= H))) return null;
  return {
    W, H, grip, parts: pp.parts,
    front: Math.max(...jobs.map((j) => j.colors)), back: Math.max(...jobs.map((j) => j.back)), sides: Math.max(...jobs.map((j) => j.sides)),
    plateRate: num(m.plateRate), printRate: num(m.printRate), minImp: num(m.minImp) > 0 ? num(m.minImp) : 1000,
  };
}

function costFor(c: Ctx, jobs: Job[], ups: Record<string, number>, mode: PrintMode, s: AutoState) {
  const runs = Math.max(...jobs.map((j) => Math.ceil(j.need / ups[j.id])));
  const fullSheets = Math.ceil(runs / c.parts) + num(s.spare);
  const sd = calcSides({ mode, front: c.front, back: mode === "single" ? 0 : c.back, pressSheets: runs, upsPerPiece: 2, minImp: c.minImp });
  const paper = fullSheets * num(s.paperPrice);
  const plate = sd.plates * c.plateRate;
  const printing = sd.impressions * c.printRate;
  return { runs, fullSheets, paper, plate, printing, total: paper + plate + printing, plates: sd.plates, passes: sd.passes, impressions: sd.impressions, perPlate: sd.perPlate };
}

const SORTS = [(x: Piece, y: Piece) => y.w * y.h - x.w * x.h, (x: Piece, y: Piece) => Math.max(y.w, y.h) - Math.max(x.w, x.h)];
function bestPack(W: number, H: number, pieces: Piece[]): Layout | null {
  let L: Layout | null = null;
  for (const sort of SORTS) for (const sp of [true, false]) for (const turn of [false, true]) {
    if (L && L.missing === 0) return L;
    const list = [...pieces].sort(sort).map((p) => (turn ? { ...p, w: p.h, h: p.w } : p));
    const t = pack(W, H, list, 0, sp);
    if (!L || t.missing < L.missing) L = t;
  }
  return L && L.missing === 0 ? L : null;
}

/**
 * Fixed grid for two-sided work (like a magazine forma): every cell of a job faces the same way,
 * jobs sit in rows top to bottom in order, and the same input always gives the same layout.
 * Each job's orientation is chosen once (prefer upright, then fewest turned jobs, then least height).
 */
function gridImpose(W: number, H: number, jobs: Job[], cells: Record<string, number>, alignRight = false): Layout | null {
  const n = jobs.length;
  const combos: boolean[][] = [];
  if (n <= 6) for (let mask = 0; mask < 1 << n; mask++) combos.push(jobs.map((_, i) => !!(mask & (1 << i))));
  else { combos.push(jobs.map(() => false)); combos.push(jobs.map(() => true)); }
  let best: { L: Layout; turned: number; height: number } | null = null;
  for (const turn of combos) {
    const placed: Layout["placed"] = [];
    const free: Layout["free"] = [];
    let y = 0, x = 0, rowH = 0, prevKey = "", ok = true, rowStart = 0;
    const closeRow = () => {
      const left = W - x;
      if (rowH > 0 && left > 0.05) {
        // work-and-turn: push the row against the centre line so each A sits right next to its B
        if (alignRight) { for (let q = rowStart; q < placed.length; q++) placed[q].x += left; free.push({ x: 0, y, w: left, h: rowH }); }
        else free.push({ x, y, w: left, h: rowH });
      }
      y += rowH; x = 0; rowH = 0; rowStart = placed.length;
    };
    jobs.forEach((j, i) => {
      if (!ok) return;
      const w = turn[i] ? j.h : j.w, h = turn[i] ? j.w : j.h;
      if (w > W + 1e-6) { ok = false; return; }
      const key = `${w}x${h}`;
      if (key !== prevKey) closeRow(); // a new size always starts a fresh row → clean straight cuts
      prevKey = key;
      for (let k = 0; k < cells[j.id]; k++) {
        if (x + w > W + 1e-6) closeRow();
        if (y + h > H + 1e-6) { ok = false; return; }
        placed.push({ x, y, w, h, itemId: j.id, rotated: turn[i] });
        x += w; rowH = Math.max(rowH, h);
      }
    });
    if (!ok) continue;
    closeRow();
    if (H - y > 0.05) free.push({ x: 0, y, w: W, h: H - y });
    const turned = turn.filter(Boolean).length;
    const usedArea = placed.reduce((a, p) => a + p.w * p.h, 0);
    const L: Layout = { placed, free, usedArea, areaW: W, areaH: H, util: (usedArea / (W * H)) * 100, missing: 0 };
    if (!best || turned < best.turned || (turned === best.turned && y < best.height - 1e-6)) best = { L, turned, height: y };
  }
  if (!best) return null;
  // pair numbers in reading order
  best.L.placed.forEach((p, i) => { p.pair = i + 1; });
  return best.L;
}

/** Mirror left↔right (what the sheet looks like after it is turned side-to-side). */
function mirror(L: Layout, W: number, side?: (s?: "A" | "B") => "A" | "B" | undefined): Layout {
  return {
    ...L,
    placed: L.placed.map((p) => ({ ...p, x: W - p.x - p.w, side: side ? side(p.side) : p.side, mirrored: !p.mirrored })),
    free: L.free.map((f) => ({ ...f, x: W - f.x - f.w })),
  };
}

/** Lay out cells for a mode. Two-sided = fixed paired grid; work-and-turn: A left half, B mirrored right half. */
function layoutFor(c: Ctx, jobs: Job[], ups: Record<string, number>, mode: PrintMode): { front: Layout; back: Layout | null } | null {
  if (mode === "wt") {
    const halfCells: Record<string, number> = {};
    for (const j of jobs) halfCells[j.id] = ups[j.id] / 2;
    const half = gridImpose(c.W / 2, c.H, jobs, halfCells, true);
    if (!half) return null;
    const A = half.placed.map((p) => ({ ...p, side: "A" as const }));
    const B = A.map((p) => ({ ...p, x: c.W - p.x - p.w, side: "B" as const, mirrored: true }));
    const free = [...half.free, ...half.free.map((f) => ({ ...f, x: c.W - f.x - f.w }))];
    const usedArea = half.usedArea * 2;
    const front: Layout = { placed: [...A, ...B], free, usedArea, areaW: c.W, areaH: c.H, util: (usedArea / (c.W * c.H)) * 100, missing: 0 };
    // after turning, cell under A now carries B on the back and vice versa → same plate image
    return { front, back: mirror(front, c.W, (s) => (s === "A" ? "B" : "A")) };
  }
  if (mode === "single") {
    const pieces: Piece[] = [];
    for (const j of jobs) for (let k = 0; k < ups[j.id]; k++) pieces.push({ itemId: j.id, w: j.w, h: j.h, rotate: true });
    const L = bestPack(c.W, c.H, pieces);
    return L ? { front: L, back: null } : null;
  }
  const L = gridImpose(c.W, c.H, jobs, ups);
  if (!L) return null;
  const front: Layout = { ...L, placed: L.placed.map((p) => ({ ...p, side: "A" as const })) };
  return { front, back: mirror(front, c.W, () => "B") };
}

function makePlan(m: Machine, c: Ctx, jobs: Job[], ups: Record<string, number>, mode: PrintMode, cost: ReturnType<typeof costFor>, lay: { front: Layout; back: Layout | null }): GroupPlan {
  return {
    machine: m, jobs, ups, runs: cost.runs, pieceW: c.W, pieceH: c.H + c.grip, parts: c.parts, fullSheets: cost.fullSheets,
    plates: cost.plates, paper: cost.paper, plate: cost.plate, printing: cost.printing, total: cost.total,
    layout: lay.front, backLayout: lay.back, colors: c.front, back: c.back, sides: c.sides,
    rateMissing: !(c.plateRate > 0 && c.printRate > 0), mode, passes: cost.passes, impressions: cost.impressions, perPlate: cost.perPlate,
    alt: null, wtNote: "", compare: [],
  };
}

function groupCostMode(jobs: Job[], m: Machine, s: AutoState, mode: PrintMode): GroupPlan | null {
  const c = ctxFor(jobs, m, s);
  if (!c) return null;
  const area = mode === "wt" ? (c.W / 2) * c.H : c.W * c.H;
  const cand = new Set<number>();
  for (const j of jobs) for (let k = 1; k <= 60; k++) cand.add(Math.ceil(j.need / k));
  const runsList = [...cand].filter((r) => r > 0).sort((a, b) => a - b);
  let best: GroupPlan | null = null;
  for (const R of runsList) {
    const ups: Record<string, number> = {};
    let a = 0;
    for (const j of jobs) {
      let u = Math.ceil(j.need / R);
      if (mode === "wt" && u % 2) u++;
      ups[j.id] = u;
      a += (mode === "wt" ? u / 2 : u) * j.w * j.h;
    }
    if (a > area + 1e-6) continue;
    const cost = costFor(c, jobs, ups, mode, s);
    if (best && cost.total >= best.total) continue;
    const lay = layoutFor(c, jobs, ups, mode);
    if (!lay) continue;
    best = makePlan(m, c, jobs, ups, mode, cost, lay);
  }
  return best;
}

/** Best plan for one group on one machine; two-sided groups try both methods and keep the other as `alt`. */
function groupCost(jobs: Job[], m: Machine, s: AutoState, force?: PrintMode): GroupPlan | null {
  const sides = Math.max(...jobs.map((j) => j.sides));
  if (sides === 1) return groupCostMode(jobs, m, s, "single");
  const b2b = !force || force === "b2b" ? groupCostMode(jobs, m, s, "b2b") : null;
  const wt = !force || force === "wt" ? groupCostMode(jobs, m, s, "wt") : null;
  const wtNote = wt ? "" : "সব কাজ জোড়ায় জোড়ায় (সামনে A + পিছনে B) শিটের অর্ধেকে বসছে না";
  let pick = force === "wt" ? wt : force === "b2b" ? b2b : !wt ? b2b : !b2b ? wt : wt.total <= b2b.total ? wt : b2b;
  if (!pick) return null;
  const other = pick === wt ? b2b : wt;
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
    return { id: it.id, name: it.name || "কাজ", ...orderSize(it), need: orderNeed(it), colors: front, back, sides };
  }).filter((j) => j.w > 0 && j.h > 0 && j.need > 0);
}

const classKey = (j: Job) => (j.sides === 2 ? `2-${j.colors}-${j.back}` : `1-${j.colors}`);

/** Machines the auto planner compares: enabled and with both rates typed (blank rate ≠ free). */
export function usableMachines(all: Machine[], fixed?: string) {
  const en = all.filter((m) => m.enabled && (!fixed || m.id === fixed));
  if (fixed) return { machines: en, skipped: [] as Machine[] };
  const rated = en.filter(hasRates);
  return rated.length ? { machines: rated, skipped: en.filter((m) => !hasRates(m)) } : { machines: en, skipped: [] as Machine[] };
}

export function autoPlans(s: AutoState, allMachines: Machine[], fixed?: string): AutoPlan[] {
  const { machines } = usableMachines(allMachines, fixed);
  const jobs = buildJobs(s);
  if (!jobs.length || !machines.length || !(num(s.sheetW) > 0 && num(s.sheetH) > 0)) return [];
  const cache = new Map<string, GroupPlan | null>();
  // jobs with different colour/side setups always print on separate plates → own group class
  const classes = new Map<string, Job[]>();
  for (const j of jobs) { const k = classKey(j); classes.set(k, [...(classes.get(k) ?? []), j]); }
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
  const seen = new Set<string>();
  return combos.filter((p) => {
    p.label = p.groups.map((g) => g.machine.name).join(" + ");
    const sig = p.groups.map((g) => `${g.machine.id}:${g.jobs.map((j) => j.id).sort()}`).sort().join("|");
    if (seen.has(sig)) return false; seen.add(sig); return true;
  }).slice(0, 6);
}

/** Cost one group with fixed ups per job (used for manual edits). Work-and-turn rounds odd cells up. */
export function costGroupFixed(jobs: Job[], m: Machine, s: AutoState, upsIn: Record<string, number>, modeIn?: PrintMode): GroupPlan | null {
  const c = ctxFor(jobs, m, s);
  if (!c) return null;
  const mode: PrintMode = c.sides === 1 ? "single" : modeIn && modeIn !== "single" ? modeIn : "b2b";
  const ups: Record<string, number> = {};
  for (const j of jobs) {
    let u = Math.max(1, upsIn[j.id] ?? 1);
    if (mode === "wt" && u % 2) u++;
    ups[j.id] = u;
  }
  const cost = costFor(c, jobs, ups, mode, s);
  if (!(cost.runs > 0)) return null;
  const lay = layoutFor(c, jobs, ups, mode);
  if (!lay) return null;
  const g = makePlan(m, c, jobs, ups, mode, cost, lay);
  if (c.sides === 2) {
    const otherMode: PrintMode = mode === "wt" ? "b2b" : "wt";
    const oc = costFor(c, jobs, ups, otherMode, s);
    g.alt = { mode: otherMode, total: oc.total, plates: oc.plates };
    if (mode === "b2b" && !layoutFor(c, jobs, Object.fromEntries(jobs.map((j) => [j.id, ups[j.id] % 2 ? ups[j.id] + 1 : ups[j.id]])), "wt")) g.wtNote = "এই ঘরগুলো জোড়ায় অর্ধেক শিটে বসছে না";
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
    // different colour/side setups cannot share a plate
    if (new Set(js.map(classKey)).size > 1) return null;
    const g = costGroupFixed(js, m, s, mg.ups, mg.mode);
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
    if (q && /book/i.test(q[2] ?? "") && per) { it.books = n(q[1]); it.pages = n(per[1]); }
    else it.qty = n(q?.[1]);
    if (/Print:\s*Colou?r/i.test(b)) it.colors = "4";
    return it;
  });
}
