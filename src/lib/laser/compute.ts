import { clampInput } from "@/lib/inputLimits";
// Colour laser / photocopy calculator — pure engine. Priced per cut sheet (one side / both sides),
// no plates or colour counts. Never touches press/segment engines. Sizes are inches.
import { fitCount, coverSize, type DrawingPlan, type PlanCell } from "./geometry";
import { bookPlan } from "./bookPlan";
export { fitCount } from "./geometry";

export type LaserPaper = { id: string; name: string; kind: "offset" | "art" | "sticker"; w: number; h: number; one: number; two: number };
export type LaserRates = { papers: LaserPaper[]; bwOne: number; bwTwo: number; lamPerSheet: number; bindings: { id: string; name: string; rate: number }[] };
export type SheetItem = { id: string; name: string; w: string; h: string; qty: string; sides: "1" | "2" };
export type Layout = { margin: number; gap: number; wastePct: number };

export const parseNum = (v: string | number | undefined) => {
  const n = parseFloat(String(v ?? "").replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/।/g, "."));
  return Number.isFinite(n) ? clampInput(n) : 0;
};

export type SheetLine = { id: string; name: string; w: number; h: number; qty: number; sides: 1 | 2; ups: number; cols: number; rows: number; turned: boolean; sheets: number; wasteSheets: number; rate: number; cost: number };

export type PackCell = { x: number; y: number; w: number; h: number; item: number; turned: boolean };
/** One sheet design printed `count` times. `items` = pieces per item index on this design. */
export type PackForm = { sides: 1 | 2; count: number; cells: PackCell[]; items: Record<number, number> };

/** Shelf-pack leftover pieces of several items onto shared sheets (rows of one item each). */
type Cluster = { w: number; h: number; members: { idx: number; left: number }[] };
function shelfPack(clusters: Cluster[], W: number, H: number, margin: number, gap: number, sides: 1 | 2): PackForm[] {
  const forms: PackForm[] = [];
  const uw = W - 2 * margin, uh = H - 2 * margin;
  const leftOf = (c: Cluster) => c.members.reduce((a, m) => a + m.left, 0);
  const queue = [...clusters].sort((a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.w * b.h - a.w * a.h);
  let guard = 0;
  while (queue.some(c => leftOf(c) > 0) && guard++ < 200000) {
    const cells: PackCell[] = []; const items: Record<number, number> = {};
    let y = 0;
    for (const c of queue) {
      const left = leftOf(c); if (left <= 0) continue;
      const opts = [{ w: c.w, h: c.h, t: false }, { w: c.h, h: c.w, t: true }].map(o => {
        const cols = Math.floor((uw + gap + 1e-9) / (o.w + gap));
        const rowsFit = cols > 0 ? Math.floor((uh - y + gap + 1e-9) / (o.h + gap)) : 0;
        const rows = Math.min(rowsFit, Math.ceil(left / Math.max(1, cols)));
        return { ...o, cols, rows, n: Math.min(left, rows * cols) };
      }).filter(o => o.n > 0).sort((a, b) => b.n - a.n || a.rows * a.h - b.rows * b.h);
      const o = opts[0]; if (!o) continue;
      let mi = 0;
      for (let i = 0; i < o.n; i++) {
        while (c.members[mi].left <= 0) mi++;
        const m = c.members[mi]; m.left--; items[m.idx] = (items[m.idx] || 0) + 1;
        cells.push({ x: margin + (i % o.cols) * (o.w + gap), y: margin + y + Math.floor(i / o.cols) * (o.h + gap), w: o.w, h: o.h, item: m.idx, turned: o.t });
      }
      y += o.rows * (o.h + gap);
    }
    if (!cells.length) break;
    // Repeat this identical sheet as many more times as every item on it still has full rows for.
    let extra = Infinity;
    for (const c of queue) for (const m of c.members) { const n = items[m.idx]; if (n) extra = Math.min(extra, Math.floor(m.left / n)); }
    // a member sharing a cluster may be split; only bulk-repeat when each member's own left is consumed independently
    const shared = queue.some(c => c.members.filter(m => items[m.idx]).length > 1);
    if (shared || !Number.isFinite(extra)) extra = 0;
    if (extra > 0) for (const c of queue) for (const m of c.members) { const n = items[m.idx]; if (n) m.left -= n * extra; }
    const key = JSON.stringify(items);
    const prev = forms.find(f => JSON.stringify(f.items) === key);
    if (prev) prev.count += 1 + extra; else forms.push({ sides, count: 1 + extra, cells, items });
  }
  return forms;
}

/** Items printed on sheets of the chosen paper. "separate" (legacy saves): every item on its own sheets.
 *  "together": items with the same sides share sheets (same-size items pooled; rows of other sizes fill free space).
 *  Never uses more sheets than "separate" for a group. */
export function computeSheets(items: SheetItem[], paper: Pick<LaserPaper, "w" | "h" | "one" | "two">, lay: Layout, packing: "together" | "separate" = "separate") {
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
  const fits = lines.every((l) => l.ups > 0);
  if (packing !== "together" || !fits) {
    const sheets = lines.reduce((a, l) => a + l.sheets, 0);
    const cost = Math.round(lines.reduce((a, l) => a + l.cost, 0) * 100) / 100;
    return { lines, sheets, cost, fits, forms: null as PackForm[] | null };
  }
  const M = Math.max(0, lay.margin), G = Math.max(0, lay.gap);
  const rateOf = (sides: 1 | 2) => sides === 2 ? (paper.two || paper.one * 2) : paper.one;
  /** Pack one group of items onto shared sheets printed with `sides`. */
  const packGroup = (g: number[], sides: 1 | 2) => {
    const cl: Cluster[] = [];
    for (const idx of g) {
      const l = lines[idx];
      const c = cl.find(c => (Math.abs(c.w - l.w) < 1e-6 && Math.abs(c.h - l.h) < 1e-6) || (Math.abs(c.w - l.h) < 1e-6 && Math.abs(c.h - l.w) < 1e-6));
      if (c) c.members.push({ idx, left: l.qty }); else cl.push({ w: l.w, h: l.h, members: [{ idx, left: l.qty }] });
    }
    let forms = shelfPack(cl, paper.w, paper.h, M, G, sides);
    const sepBase = g.reduce((a, idx) => a + Math.ceil(lines[idx].qty / lines[idx].ups), 0);
    if (forms.reduce((a, f) => a + f.count, 0) > sepBase) {
      forms = g.flatMap(idx => shelfPack([{ w: lines[idx].w, h: lines[idx].h, members: [{ idx, left: lines[idx].qty }] }], paper.w, paper.h, M, G, sides));
    }
    const base = forms.reduce((a, f) => a + f.count, 0);
    const waste = base ? Math.ceil(base * Math.max(0, lay.wastePct) / 100) : 0;
    const rate = rateOf(sides);
    return { g, forms, base, waste, rate, cost: (base + waste) * rate };
  };
  const idxOf = (sides: 1 | 2) => lines.map((l, i) => ({ l, i })).filter(x => x.l.sides === sides).map(x => x.i);
  const one = idxOf(1), twoS = idxOf(2);
  let groups = [one.length ? packGroup(one, 1) : null, twoS.length ? packGroup(twoS, 2) : null].filter(Boolean) as ReturnType<typeof packGroup>[];
  // One-sided items may ride on the two-sided sheets (their backs stay blank) when that costs less in total.
  if (one.length && twoS.length) {
    const all = packGroup(lines.map((_, i) => i), 2);
    if (all.cost < groups.reduce((a, x) => a + x.cost, 0) - 1e-9) groups = [all];
  }
  const forms: PackForm[] = [];
  let sheets = 0, cost = 0;
  for (const grp of groups) {
    // share each design's sheets among its items by piece area
    const share: Record<number, number> = {};
    for (const f of grp.forms) {
      const tot = Object.entries(f.items).reduce((a, [i, n]) => a + n * lines[+i].w * lines[+i].h, 0);
      for (const [i, n] of Object.entries(f.items)) share[+i] = (share[+i] || 0) + f.count * (n * lines[+i].w * lines[+i].h) / tot;
    }
    for (const idx of grp.g) {
      const l = lines[idx];
      const s = share[idx] || 0, ws = grp.base ? grp.waste * s / grp.base : 0;
      l.sheets = Math.round((s + ws) * 100) / 100; l.wasteSheets = Math.round(ws * 100) / 100;
      l.rate = grp.rate; l.cost = Math.round((s + ws) * grp.rate * 100) / 100;
    }
    sheets += grp.base + grp.waste; cost += grp.cost;
    forms.push(...grp.forms);
  }
  return { lines, sheets, cost: Math.round(cost * 100) / 100, fits, forms };
}

/** Cheapest paper of the same kind for these items (only papers where every item fits). */
export function comparePapers(items: SheetItem[], papers: LaserPaper[], kind: LaserPaper["kind"], lay: Layout, packing: "together" | "separate" = "separate") {
  return papers.filter((p) => p.kind === kind)
    .map((p) => ({ paper: p, ...computeSheets(items, p, lay, packing) }))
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
  arrangement?: "cut" | "fold"; colorPageNumbers?: string; margin?: number; gap?: number;
  spineMm?: number; coverBleedMm?: number;
  /** "repeat": same form stepped on the sheet, cut apart (new drafts). Missing = legacy sequential. */
  packing?: "repeat" | "sequential";
  crease?: { on: boolean; cost: number; per: "copy" | "job" };
};

/** Sheets for `p` pages when `ups` pages fit on one side of a sheet. */
function pageSheets(p: number, ups: number, duplex: boolean) {
  if (p <= 0 || ups <= 0) return { faces: 0, sheets: 0, two: 0, one: 0 };
  const faces = Math.ceil(p / ups);
  const sheets = duplex ? Math.ceil(faces / 2) : faces;
  const two = duplex ? Math.floor(faces / 2) : 0;
  return { faces, sheets, two, one: sheets - two };
}

/** Step-and-repeat: each form (one group) is repeated `ups` times on a sheet, so
 * sheets per form = ceil(copies / ups). Mirrored back cells keep registration. */
export function repeatBook(b: BookInput) {
  const fold = b.arrangement === "fold", m = Math.max(0, b.margin ?? 0), g = Math.max(0, b.gap ?? 0);
  const gw = b.bookW * (fold ? 2 : 1), gh = b.bookH;
  const fit = fitCount(b.inner.w, b.inner.h, gw, gh, m, g);
  const one = bookPlan({ ...b, margin: 0, gap: 0, inner: { ...b.inner, w: gw, h: gh } });
  const copies = Math.max(0, Math.round(b.copies));
  const per = fit.ups ? Math.ceil(copies / fit.ups) : 0;
  const pw = fit.turned ? gh : gw, ph = fit.turned ? gw : gh;
  const tile = (d: DrawingPlan, side: "front" | "back", title: string): DrawingPlan => {
    const cells: PlanCell[] = [];
    for (let k = 0; k < fit.ups; k++) {
      const col = k % fit.cols, row = Math.floor(k / fit.cols);
      const ox = side === "back" ? b.inner.w - m - col * (pw + g) - pw : m + col * (pw + g), oy = m + row * (ph + g);
      for (const c of d.cells) {
        const x = fit.turned ? c.y : c.x, y = fit.turned ? gw - c.x - c.w : c.y;
        const w = fit.turned ? c.h : c.w, h = fit.turned ? c.w : c.h;
        cells.push({ ...c, x: ox + x, y: oy + y, w, h, turned: fit.turned });
      }
    }
    return { title, W: b.inner.w, H: b.inner.h, cells, note: `একই অংশ শিটে ${fit.ups} বার · ছাপার পর কেটে ${fit.ups}টা · ${fold ? "মাঝের রেখা: ভাঁজ" : "পাতার রেখা: কাটিং"}` };
  };
  const forms = one.sheets.map((s, i) => {
    const pagesText = [...s.front.cells, ...(s.back?.cells ?? [])].map(c => c.page).filter((p): p is number => p != null).sort((a, b) => a - b).join("-");
    return { ...s, pagesText, sheets: per, total: Math.round(per * s.cost * 100) / 100,
      front: tile(s.front, "front", `অংশ ${i + 1} (${pagesText}) — সামনে · এই শিট ${per}টা ছাপতে হবে${s.back ? ` — সামনে ${per} বার + পেছনে ${per} বার (মোট ${per * 2} বার ছাপা)` : ` — শুধু সামনে ${per} বার`}`),
      back: s.back ? tile(s.back, "back", `অংশ ${i + 1} (${pagesText}) — পেছনে · একই ${per}টা শিটের পেছনে ${per} বার ছাপা`) : undefined };
  });
  return { fit, forms, perForm: per, plan: one, sheets: forms.length * per, cost: Math.round(forms.reduce((a, f) => a + f.total, 0) * 100) / 100 };
}

export function computeBook(b: BookInput) {
  const pages = Math.max(0, Math.round(b.pages)), copies = Math.max(0, Math.round(b.copies));
  const plan = bookPlan(b);
  const colorPages = plan.colorCount;
  const bwPages = pages - colorPages;
  const ups = fitCount(b.inner.w, b.inner.h, b.bookW, b.bookH).ups;
  const leaves = b.duplex ? Math.ceil(pages / 2) : pages;
  const c = pageSheets(colorPages, ups, b.duplex), k = pageSheets(bwPages, ups, b.duplex);
  const colorEach = c.two * (b.inner.two || b.inner.one * 2) + c.one * b.inner.one;
  const bwEach = k.two * (b.bwTwo || b.bwOne * 2) + k.one * b.bwOne;
  const planned = b.arrangement === "fold" || !!b.colorPageNumbers?.trim() || !!b.margin || !!b.gap;
  const rep = b.packing === "repeat" ? repeatBook(b) : null;
  const innerEach = rep ? (copies ? rep.cost / copies : 0) : Math.round((planned ? plan.costEach : colorEach + bwEach) * 100) / 100;
  const cover = coverSize(b.bookW, b.bookH, b.spineMm, b.coverBleedMm);
  let coverUps = 0, coverSheets = 0, coverCost = 0, lamCost = 0;
  if (b.cover) {
    coverUps = fitCount(b.cover.paper.w, b.cover.paper.h, cover.printW, cover.printH).ups;
    coverSheets = coverUps ? Math.ceil(copies / coverUps) : 0;
    coverCost = coverSheets * (b.cover.sides === 2 ? (b.cover.paper.two || b.cover.paper.one * 2) : b.cover.paper.one);
    lamCost = b.cover.lam ? coverSheets * b.cover.lamPerSheet : 0;
  }
  const binding = copies * b.bindingRate;
  const crease = b.crease?.on ? (b.crease.per === "job" ? b.crease.cost : b.crease.cost * copies) : 0;
  const inner = rep ? rep.cost : innerEach * copies;
  const total = Math.round((inner + coverCost + lamCost + binding + crease) * 100) / 100;
  return {
    pages, copies, colorPages, bwPages, ups: planned ? plan.fit.ups * (b.arrangement === "fold" ? 2 : 1) : ups, leaves, plan, cover,
    colorSheetsEach: planned ? plan.sheets.filter(s => s.color).length : c.sheets, bwSheetsEach: planned ? plan.sheets.filter(s => s.bw).length : k.sheets, innerEach,
    colorSheets: (planned ? plan.sheets.filter(s => s.color).length : c.sheets) * copies, bwSheets: (planned ? plan.sheets.filter(s => s.bw).length : k.sheets) * copies, inner: Math.round(inner * 100) / 100,
    innerSheets: (planned ? plan.sheets.length : c.sheets + k.sheets) * copies,
    coverUps, coverSheets, coverCost, lamCost, binding, crease, total, rep,
    perCopy: copies ? Math.round((total / copies) * 100) / 100 : 0,
    fits: rep ? rep.fit.ups > 0 && rep.plan.valid && (!b.cover || coverUps > 0) : (planned ? plan.fit.ups > 0 : ups > 0) && plan.valid && (!b.cover || coverUps > 0),
    offsetHint: copies >= 300,
  };
}

export type BookOption = { paper: LaserPaper; arrangement: "cut" | "fold"; ups: number; sheets: number; cost: number };
/** Display-only ranking of inner papers × arrangements; never applies itself. */
export function rankBookOptions(b: BookInput, papers: LaserPaper[]): BookOption[] {
  const out: BookOption[] = [];
  for (const paper of papers.filter(p => p.kind !== "sticker")) for (const arrangement of ["cut", "fold"] as const) {
    if (arrangement === "fold" && b.mode === "mixed" && !b.colorPageNumbers?.trim()) continue;
    const r = repeatBook({ ...b, arrangement, inner: paper });
    if (!r.fit.ups || !r.plan.valid || !r.forms.length) continue;
    out.push({ paper, arrangement, ups: r.fit.ups, sheets: r.sheets, cost: r.cost });
  }
  return out.sort((a, b) => a.cost - b.cost || a.sheets - b.sheets);
}
/** Cheapest cover paper (art/offset) for the open cover size. */
export function rankCoverPapers(openW: number, openH: number, copies: number, sides: 1 | 2, papers: LaserPaper[]) {
  return papers.filter(p => p.kind !== "sticker").map(p => {
    const ups = fitCount(p.w, p.h, openW, openH).ups, sheets = ups ? Math.ceil(copies / ups) : 0;
    return { paper: p, ups, sheets, cost: sheets * (sides === 2 ? (p.two || p.one * 2) : p.one) };
  }).filter(x => x.ups > 0).sort((a, b) => a.cost - b.cost);
}
