// Auto gang planner: split an order into groups, pick the cheapest machine per group,
// decide cells (ups) per job and the run count. Uses the guillotine packer from compute.ts.
import { A_SERIES } from "@/lib/cutting/aseries";
import type { Machine } from "@/lib/magazine/machines";
import { pack, pressPiece, num, newId, type Layout, type Piece } from "./compute";

export type OrderItem = {
  id: string; name: string; size: string; w: string; h: string;
  books: string; pages: string; qty: string; // qty used when books blank
  colors: string; sides: "1" | "2";
};

export type AutoState = { name: string; customer: string; items: OrderItem[]; sheetW: string; sheetH: string; paperPrice: string; gripper: string; spare: string };

export const newOrderItem = (): OrderItem => ({ id: newId(), name: "", size: "A4", w: "", h: "", books: "", pages: "", qty: "", colors: "1", sides: "1" });
export const emptyAuto = (): AutoState => ({ name: "", customer: "", items: [newOrderItem()], sheetW: "23", sheetH: "36", paperPrice: "", gripper: "0.5", spare: "" });

export function orderSize(it: OrderItem) {
  const a = A_SERIES.find((e) => e.name === it.size.trim().toUpperCase());
  if (a) return { w: a.w, h: a.h };
  const m = it.size.match(/([\d.]+)\s*[x×*]\s*([\d.]+)/i);
  if (m) return { w: +m[1], h: +m[2] };
  return { w: num(it.w), h: num(it.h) };
}
export const orderNeed = (it: OrderItem) => (num(it.books) > 0 ? num(it.books) * num(it.pages) : num(it.qty));

type Job = { id: string; name: string; w: number; h: number; need: number; colors: number; sides: number };

export type GroupPlan = {
  machine: Machine; jobs: Job[]; ups: Record<string, number>; runs: number;
  pieceW: number; pieceH: number; parts: number; fullSheets: number;
  plates: number; paper: number; plate: number; printing: number; total: number;
  layout: Layout; colors: number; sides: number; rateMissing: boolean;
};
export type AutoPlan = { groups: GroupPlan[]; total: number; label: string };

function groupCost(jobs: Job[], m: Machine, s: AutoState): GroupPlan | null {
  const pp = pressPiece(num(s.sheetW), num(s.sheetH), m.w, m.h);
  if (!pp.fits) return null;
  const grip = num(s.gripper);
  const W = Math.min(pp.w, pp.h), H = Math.max(pp.w, pp.h) - grip;
  if (W <= 0 || H <= 0) return null;
  for (const j of jobs) {
    const fit = (j.w <= W && j.h <= H) || (j.h <= W && j.w <= H);
    if (!fit) return null;
  }
  const colors = Math.max(...jobs.map((j) => j.colors));
  const sides = Math.max(...jobs.map((j) => j.sides));
  const plates = colors * sides;
  const plateRate = num(m.plateRate), printRate = num(m.printRate);
  const area = W * H;
  // candidate run counts
  const cand = new Set<number>();
  for (const j of jobs) for (let k = 1; k <= 60; k++) cand.add(Math.ceil(j.need / k));
  const runsList = [...cand].filter((r) => r > 0).sort((a, b) => a - b);
  let best: GroupPlan | null = null;
  for (const R of runsList) {
    const ups: Record<string, number> = {};
    let a = 0;
    for (const j of jobs) { ups[j.id] = Math.ceil(j.need / R); a += ups[j.id] * j.w * j.h; }
    if (a > area + 1e-6) continue;
    const runs = Math.max(...jobs.map((j) => Math.ceil(j.need / ups[j.id])));
    const fullSheets = Math.ceil(runs / pp.parts) + num(s.spare);
    const paper = fullSheets * num(s.paperPrice);
    const plate = plates * plateRate;
    const printing = plates * Math.max(1, Math.ceil(runs / 1000)) * printRate;
    const total = paper + plate + printing;
    if (best && total >= best.total) continue;
    const pieces: Piece[] = [];
    for (const j of jobs) for (let k = 0; k < ups[j.id]; k++) pieces.push({ itemId: j.id, w: j.w, h: j.h, rotate: true });
    let L: Layout | null = null;
    for (const sort of [(x: Piece, y: Piece) => y.w * y.h - x.w * x.h, (x: Piece, y: Piece) => Math.max(y.w, y.h) - Math.max(x.w, x.h)])
      for (const sp of [true, false]) for (const turn of [false, true]) {
        if (L && L.missing === 0) break;
        const list = [...pieces].sort(sort).map((p) => (turn ? { ...p, w: p.h, h: p.w } : p));
        const t = pack(W, H, list, 0, sp);
        if (!L || t.missing < L.missing) L = t;
      }
    if (!L || L.missing > 0) continue;
    best = { machine: m, jobs, ups, runs, pieceW: W, pieceH: H + grip, parts: pp.parts, fullSheets, plates, paper, plate, printing, total, layout: L, colors, sides, rateMissing: !(plateRate > 0 && printRate > 0) };
  }
  return best;
}

function bestForGroup(jobs: Job[], machines: Machine[], s: AutoState, cache: Map<string, GroupPlan | null>) {
  const key = jobs.map((j) => j.id).sort().join(",");
  if (cache.has(key)) return cache.get(key)!;
  let best: GroupPlan | null = null;
  for (const m of machines) {
    const g = groupCost(jobs, m, s);
    if (g && (!best || g.total < best.total)) best = g;
  }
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
  return s.items.map((it) => ({ id: it.id, name: it.name || "কাজ", ...orderSize(it), need: orderNeed(it), colors: Math.max(1, num(it.colors)), sides: it.sides === "2" ? 2 : 1 }))
    .filter((j) => j.w > 0 && j.h > 0 && j.need > 0);
}

export function autoPlans(s: AutoState, allMachines: Machine[], fixed?: string): AutoPlan[] {
  const machines = allMachines.filter((m) => m.enabled && (!fixed || m.id === fixed));
  const jobs = buildJobs(s);
  if (!jobs.length || !machines.length || !(num(s.sheetW) > 0 && num(s.sheetH) > 0)) return [];
  const cache = new Map<string, GroupPlan | null>();
  // jobs with different colour/side setups always print on separate plates → own group class
  const classes = new Map<string, Job[]>();
  for (const j of jobs) { const k = `${j.colors}-${j.sides}`; classes.set(k, [...(classes.get(k) ?? []), j]); }
  // best few plans per class, then combine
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

/** Cost one group with fixed ups per job (used for manual edits). */
export function costGroupFixed(jobs: Job[], m: Machine, s: AutoState, ups: Record<string, number>): GroupPlan | null {
  const pp = pressPiece(num(s.sheetW), num(s.sheetH), m.w, m.h);
  if (!pp.fits) return null;
  const grip = num(s.gripper);
  const W = Math.min(pp.w, pp.h), H = Math.max(pp.w, pp.h) - grip;
  if (W <= 0 || H <= 0) return null;
  for (const j of jobs) {
    const fit = (j.w <= W && j.h <= H) || (j.h <= W && j.w <= H);
    if (!fit) return null;
  }
  const colors = Math.max(...jobs.map((j) => j.colors));
  const sides = Math.max(...jobs.map((j) => j.sides));
  const plates = colors * sides;
  const plateRate = num(m.plateRate), printRate = num(m.printRate);
  const runs = Math.max(...jobs.map((j) => Math.ceil(j.need / Math.max(1, ups[j.id] ?? 1))));
  if (!(runs > 0)) return null;
  const fullSheets = Math.ceil(runs / pp.parts) + num(s.spare);
  const paper = fullSheets * num(s.paperPrice);
  const plate = plates * plateRate;
  const printing = plates * Math.max(1, Math.ceil(runs / 1000)) * printRate;
  const total = paper + plate + printing;
  const pieces: Piece[] = [];
  for (const j of jobs) for (let k = 0; k < Math.max(1, ups[j.id] ?? 1); k++) pieces.push({ itemId: j.id, w: j.w, h: j.h, rotate: true });
  let L: Layout | null = null;
  for (const sort of [(x: Piece, y: Piece) => y.w * y.h - x.w * x.h, (x: Piece, y: Piece) => Math.max(y.w, y.h) - Math.max(x.w, x.h)])
    for (const sp of [true, false]) for (const turn of [false, true]) {
      if (L && L.missing === 0) break;
      const list = [...pieces].sort(sort).map((p) => (turn ? { ...p, w: p.h, h: p.w } : p));
      const t = pack(W, H, list, 0, sp);
      if (!L || t.missing < L.missing) L = t;
    }
  if (!L || L.missing > 0) return null;
  const fixedUps: Record<string, number> = {};
  for (const j of jobs) fixedUps[j.id] = Math.max(1, ups[j.id] ?? 1);
  return { machine: m, jobs, ups: fixedUps, runs, pieceW: W, pieceH: H + grip, parts: pp.parts, fullSheets, plates, paper, plate, printing, total, layout: L, colors, sides, rateMissing: !(plateRate > 0 && printRate > 0) };
}

/** A hand-edited arrangement: which jobs sit in which group, on which machine, with how many cells. */
export type ManualGroup = { machineId: string; jobIds: string[]; ups: Record<string, number> };

export function planToManual(p: AutoPlan): ManualGroup[] {
  return p.groups.map((g) => ({ machineId: g.machine.id, jobIds: g.jobs.map((j) => j.id), ups: { ...g.ups } }));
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
    if (new Set(js.map((j) => `${j.colors}-${j.sides}`)).size > 1) return null;
    const g = costGroupFixed(js, m, s, mg.ups);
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
