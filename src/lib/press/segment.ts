import { clampInput } from "@/lib/inputLimits";
import { pressExtrasSeed } from "@/lib/settings/pressExtras";
import { costLineAmount, type CostFields, type CostCtx } from "./costLine";
// One job segment (cover / inside pages / insert …) — state + derived costing.
// The costing engine itself is untouched; this only wires a segment's fields into it.

import {
  splitOptions,
  calcCost,
  type SplitOption,
  type ChargeLine,
  type CostResult,
} from "./engine";
import { fitMaterial } from "./material";
import { layersPerSheet, layerSheetPrice, round2, pasteFromBacking, pasteLayerPrice, type Layer, type Backing, type Paste, type PasteLayer } from "./pasting";
import { computeGang, emptyGang, type GangState, type GangResult } from "@/lib/gang/compute";
import { computeDiarySegment, emptyDiary, type DiaryState } from "@/lib/diary/compute";
import { computeBox, emptyBox, type BoxState } from "@/lib/box/compute";
import { calcSides, effectiveUpsForMode, gripperCountForMode, isSamePlateMode, printBlocks, type PrintMode, type SidesResult } from "./sides";
import type { FoldKind, FoldStyle } from "./fold";

export type { FoldKind } from "./fold";

export type ChargeRow = { id: string; label: string; w: string; h: string; qty: string; rate: string };
/** amount wins; when blank, qty × rate is used. */
export type ExtraRow = CostFields & { id: string; label: string; amount: string };

export type SegmentKind = "print" | "material" | "cost" | "gang" | "diary" | "box";
export type TriFoldStyle = FoldStyle;

export const extraAmount = (e: ExtraRow, c?: CostCtx) => costLineAmount(e, c);

export type SegmentState = {
  id: string;
  kind?: SegmentKind;
  name: string;
  qty: string;
  prodW: string;
  prodH: string;
  sheetW: string;
  sheetH: string;
  sheetPrice: string;
  machineW: string;
  machineH: string;
  /** Smallest sheet the picked press can feed; blank = half the machine size. */
  minW?: string;
  minH?: string;
  /** Extra full sheets for make-ready/waste (ওয়েস্টেজ). */
  spare?: string;
  gripper: string;
  margin: string;
  gap: string;
  plateRate: string;
  plateCount: string;
  printRate: string;
  /** @deprecated old free multiplier box — ignored; kept so old saves load. */
  impressions: string;
  /** Optional override: 1000-blocks per plate (blank = auto from press sheets). */
  printK?: string;
  printMode?: PrintMode;
  colorsFront?: string;
  colorsBack?: string;
  charges: ChargeRow[];
  cutting: string;
  extras: ExtraRow[];
  pickedKey: string | null;
  /** User's own cut-piece size (inches); blank = software picks. */
  cutW?: string;
  cutH?: string;
  /** Optional profit % shown as a selling price; cost totals stay unchanged. */
  profitPct?: string;
  /** Extra percentage on the selling price after profit; never changes production cost. */
  extraPct?: string;
  /** Finishing guide only; never changes paper/plate/printing cost. */
  foldKind?: FoldKind;
  triFoldStyle?: TriFoldStyle;
  /** Roll-fold inner panel reduction in inches. */
  foldInset?: string;
  /** kind "gang": many jobs on one sheet, priced unchanged by computeGang. */
  gang?: GangState;
  /** kind "diary": diary / notebook part, priced by src/lib/diary/compute.ts. */
  diary?: DiaryState;
  /** kind "box": layered box / pasting, priced by src/lib/box/compute.ts. */
  box?: BoxState;
  /** Material: layers pasted into one sheet (board ply / carton). */
  layers?: Layer[];
  pasteRate?: string;
  /** Print: board pasted under the printed sheet. */
  backing?: Backing;
  /** Print: "পেস্টিং আছে?" — extra layers pasted to the printed sheet. */
  paste?: Paste;
};

export const newId = () => Math.random().toString(36).slice(2, 9);

export const num = (s: string) => {
  const v = parseFloat(s);
  return Number.isFinite(v) ? clampInput(v) : 0;
};

/** New segment; sheet / machine / allowance fields are inherited from `base` when given. */
export function newSegment(name: string, base?: SegmentState, kind: SegmentKind = "print"): SegmentState {
  if (kind !== "print" || (base && (base.kind ?? "print") !== "print")) base = undefined;
  return {
    id: newId(),
    kind,
    name,
    qty: "",
    prodW: "",
    prodH: "",
    sheetW: base?.sheetW ?? "",
    sheetH: base?.sheetH ?? "",
    sheetPrice: base?.sheetPrice ?? "",
    machineW: base?.machineW ?? "",
    machineH: base?.machineH ?? "",
    minW: base?.minW ?? "",
    minH: base?.minH ?? "",
    spare: base?.spare ?? "",
    gripper: base?.gripper ?? "",
    margin: base?.margin ?? "",
    gap: base?.gap ?? "",
    plateRate: base?.plateRate ?? "",
    plateCount: "",
    printRate: base?.printRate ?? "",
    impressions: "",
    printMode: base?.printMode ?? "single",
    colorsFront: base?.colorsFront ?? "",
    colorsBack: base?.colorsBack ?? "",
    charges: [],
    cutting: "",
    extras: [],
    pickedKey: null,
    foldKind: base?.foldKind ?? "flat",
    triFoldStyle: base?.triFoldStyle ?? "roll",
    foldInset: base?.foldInset ?? "0.12",
    ...(!base ? pressExtrasSeed(["spare", "gripper", "margin", "gap"] as const) : {}),
    ...(kind === "gang" ? { gang: { ...emptyGang(), ...pressExtrasSeed(["spare", "gripper", "margin", "gap"] as const) } } : {}),
    ...(kind === "diary" ? { diary: { ...emptyDiary(), sheetW: "", sheetH: "", ...pressExtrasSeed(["spare", "gripper", "margin", "gap"] as const) } } : {}),
    ...(kind === "box" ? { box: emptyBox() } : {}),
  };
}

export function firstSegment(name: string): SegmentState {
  return newSegment(name);
}


export function duplicateSegment(s: SegmentState, name: string): SegmentState {
  return {
    ...s,
    id: newId(),
    name,
    charges: s.charges.map((c) => ({ ...c, id: newId() })),
    extras: s.extras.map((e) => ({ ...e, id: newId() })),
    ...(s.gang ? { gang: JSON.parse(JSON.stringify(s.gang)) as GangState } : {}),
    ...(s.diary ? { diary: { ...s.diary } } : {}),
    ...(s.box ? { box: JSON.parse(JSON.stringify(s.box)) as BoxState } : {}),
  };
}

export type RankedPlan = { o: SplitOption; press: number; full: number; paper: number; valid: boolean };
export type MethodComparison = SidesResult & {
  cutPieces: number;
  totalSheets: number;
  paperCost: number;
  possible: boolean;
};

/** One row of the "best 3 ways" box: cutting × method on this machine, cheapest first. */
export type TopPlan = {
  pieceW: number;
  pieceH: number;
  parts: number;
  method: PrintMode; // single / b2b / wt
  sheets: number;    // full sheets
  plates: number;
  blocks: number;    // 1000-blocks per plate
  total: number;     // paper + plates + printing
  best: boolean;
};

export type SegmentResult = {
  options: SplitOption[];
  ranked: RankedPlan[];
  picked: SplitOption | null;
  resolved: ChargeLine[];
  cutPieces: number;
  totalSheets: number;
  cost: CostResult | null;
  sides: SidesResult | null;
  compare: { b2b: MethodComparison; wt: MethodComparison; wtumble: MethodComparison } | null;
  topPlans: TopPlan[];
  effPlateCount: number;
  effImpressions: number;
  /** 1000-blocks billed per plate (after any override). */
  effBlocks: number;
  /** 1000-blocks per plate from press sheets (min 1). */
  autoBlocks: number;
  effectiveUpsPerPiece: number;
  wtImpossible: boolean;
  /** Own cut size status: "ok", or a reason it cannot be used (then the best cut is used). */
  customCut?: "ok" | "machine" | "sheet" | "product";
  /** Paper cost of the software's best cut, for comparison with the own size. */
  autoBestPaper?: number;
  /** kind "gang" only. */
  gang?: GangResult;
};

function emptyResult(cost: CostResult | null): SegmentResult {
  return {
    options: [], ranked: [], picked: null, resolved: [],
    cutPieces: cost?.cutPieces ?? 0, totalSheets: cost?.totalSheets ?? 0,
    cost, sides: null, compare: null, topPlans: [], effPlateCount: 0, effImpressions: 0, effBlocks: 0, autoBlocks: 0, effectiveUpsPerPiece: 0, wtImpossible: false,
  };
}

export const segCostCtx = (s: SegmentState, sheets: number): CostCtx => ({ pieces: num(s.qty), sheets, w: num(s.sheetW), h: num(s.sheetH) });
function extrasOf(s: SegmentState, sheets = 0) {
  return s.extras.map((e) => ({ id: e.id, label: e.label || "—", amount: Math.round(extraAmount(e, segCostCtx(s, sheets)) * 100) / 100 }));
}

function simpleCost(
  s: SegmentState,
  base: { totalSheets: number; paper: number; steps: CostResult["steps"] },
): CostResult {
  const extraTotals = extrasOf(s, base.totalSheets);
  const extrasTotal = extraTotals.reduce((a, e) => a + e.amount, 0);
  const grand = Math.round((base.paper + extrasTotal) * 100) / 100;
  const q = num(s.qty);
  const steps = [
    ...base.steps,
    ...extraTotals.map((e) => ({
      key: `x-${e.id}`, labelBn: e.label, labelEn: e.label, formula: "", value: e.amount, isMoney: true,
    })),
  ] as CostResult["steps"];
  return {
    totalSheets: base.totalSheets, cutPieces: 0, paper: base.paper, plate: 0, printing: 0,
    chargeTotals: [], chargesTotal: 0, cutting: 0, extraTotals, extrasTotal,
    grandTotal: grand, perPiece: q > 0 ? Math.round((grand / q) * 1000) / 1000 : 0, steps,
  };
}

export function computeSegment(s: SegmentState): SegmentResult {
  const kind = s.kind ?? "print";
  if (kind === "gang") return computeGangSegment(s);
  if (kind === "diary") return computeDiarySegment(s);
  if (kind === "box") return computeBox({ ...emptyBox(), ...(s.box ?? {}) }, computeSegment).result;
  if (kind === "cost") return emptyResult(simpleCost(s, { totalSheets: 0, paper: 0, steps: [] }));
  if (kind === "material") {
    const fit = fitMaterial(num(s.sheetW), num(s.sheetH), num(s.prodW), num(s.prodH), num(s.gap));
    const q = num(s.qty);
    const sheets = fit && fit.perSheet > 0 ? Math.ceil(q / fit.perSheet) : 0;
    // Layers without any price are ignored, so an empty added layer never zeroes the sheet price.
    const priced = (s.layers ?? []).filter((l) => layerSheetPrice(l) > 0);
    const layered = priced.length > 0;
    const price = layered ? round2(layersPerSheet(priced)) : num(s.sheetPrice);
    const pr = layered ? num(s.pasteRate ?? "") : 0;
    const steps = fit
      ? ([
          { key: "fit", labelBn: "1 শিটে পিস", labelEn: "Pieces per sheet", formula: `${fit.across} × ${fit.down}`, value: fit.perSheet, isMoney: false },
          { key: "sheets", labelBn: "শিট লাগবে", labelEn: "Sheets needed", formula: `${q} ÷ ${fit.perSheet}`, value: sheets, isMoney: false },
          { key: "mat", labelBn: layered ? `স্তরের কাগজ/বোর্ড (${priced.map((l) => l.name || "স্তর").join(" + ")})` : "ম্যাটেরিয়ালের দাম", labelEn: layered ? "Layer boards" : "Material cost", formula: `${sheets} × ${price}`, value: round2(sheets * price), isMoney: true },
          ...(pr > 0 ? [{ key: "paste", labelBn: "পেস্টিং", labelEn: "Pasting", formula: `${sheets} × ${pr}`, value: round2(sheets * pr), isMoney: true }] : []),
        ] as CostResult["steps"])
      : [];
    return emptyResult(simpleCost(s, { totalSheets: sheets, paper: round2(sheets * (price + pr)), steps }));
  }
  return computePrint(s);
}

/** Checks a user-typed cut size; when usable returns the only cut options for it. */
export function ownCutStatus(i: Parameters<typeof splitOptions>[0], cw: number, ch: number): { status: "ok" | "machine" | "sheet" | "product"; options: SplitOption[] } {
  const fitsM = i.machineW <= 0 || i.machineH <= 0 || (cw <= i.machineW + 1e-6 && ch <= i.machineH + 1e-6) || (ch <= i.machineW + 1e-6 && cw <= i.machineH + 1e-6);
  if (!fitsM) return { status: "machine", options: [] };
  const fitsS = (cw <= i.sheetW + 1e-6 && ch <= i.sheetH + 1e-6) || (ch <= i.sheetW + 1e-6 && cw <= i.sheetH + 1e-6);
  if (!fitsS) return { status: "sheet", options: [] };
  const options = splitOptions({ ...i, forcePiece: { w: cw, h: ch } });
  return options.length ? { status: "ok", options } : { status: "product", options: [] };
}

function computePrint(s: SegmentState): SegmentResult {
  const w = num(s.prodW);
  const h = num(s.prodH);

  const splitIn = {
    sheetW: num(s.sheetW), sheetH: num(s.sheetH),
    machineW: num(s.machineW), machineH: num(s.machineH),
    prodW: w, prodH: h,
    gripper: num(s.gripper), margin: num(s.margin), gap: num(s.gap),
    minPieceW: num(s.minW ?? ""), minPieceH: num(s.minH ?? ""),
  };
  const mode: PrintMode = s.printMode ?? "single";
  const cw = num(s.cutW ?? ""), ch = num(s.cutH ?? "");
  const optionsForEdges = (gEdges: 1 | 2) => {
    const inp = { ...splitIn, gripperEdges: gEdges };
    const auto = splitOptions(inp);
    const ownCheck = cw > 0 && ch > 0 ? ownCutStatus(inp, cw, ch) : null;
    return { auto, own: ownCheck, options: ownCheck?.status === "ok" ? ownCheck.options : auto };
  };
  const oneGrip = optionsForEdges(1);
  const twoGrip = mode !== "single" ? optionsForEdges(2) : null;
  const activeSet = gripperCountForMode(mode) === 2 && twoGrip ? twoGrip : oneGrip;
  const autoOptions = activeSet.auto;
  const own = activeSet.own;
  const options = activeSet.options;

  const q = num(s.qty);
  const sp = num(s.sheetPrice);

  // Rank for a given method. A plan that yields 0 finished products (e.g. work & turn
  // on a piece that holds only one product — no room for A + B) is invalid and sorts last.
  // A mixed-fill strip (straight rows + turned strip) only works on one-sided work:
  // on the back the turned cells would land on the wrong cards.
  const effUps = (m: PrintMode, o: SplitOption) =>
    o.strip && m !== "single" ? 0 : effectiveUpsForMode(m, o.upsPerPiece, o.cols, o.rows);
  const rankFor = (m: PrintMode, list?: SplitOption[]): RankedPlan[] =>
    (list ?? (gripperCountForMode(m) === 2 && twoGrip ? twoGrip.options : oneGrip.options))
      .map((o) => {
        const effectiveUps = effUps(m, o);
        const valid = effectiveUps > 0;
        const press = valid ? Math.ceil(q / effectiveUps) : 0;
        const full = valid && o.parts > 0 ? Math.ceil(press / o.parts) : 0;
        return { o, press, full, paper: full * sp, valid };
      })
      .sort((a, b) => Number(b.valid) - Number(a.valid) || a.full - b.full || a.press - b.press);

  const allRanked = rankFor(mode, options);
  const validRanked = allRanked.filter((x) => x.valid);
  const ranked = [...validRanked.slice(0, 6), ...allRanked.filter((x) => !x.valid).slice(0, 2)];
  const wtImpossible = isSamePlateMode(mode) && (options.length > 0 || oneGrip.options.length > 0) && validRanked.length === 0;

  const userPick = validRanked.find((x) => x.o.id === s.pickedKey)?.o;
  const picked = userPick ?? validRanked[0]?.o ?? null;

  const effectiveUpsPerPiece = picked ? effUps(mode, picked) : 0;
  const cutPieces = effectiveUpsPerPiece > 0 ? Math.ceil(q / effectiveUpsPerPiece) : 0;
  const spareSheets = Math.max(0, Math.floor(num(s.spare ?? "")));
  const totalSheets = picked && picked.parts > 0 ? Math.ceil(cutPieces / picked.parts) + spareSheets : 0;

  const resolved: ChargeLine[] = s.charges.map((c) => ({
    id: c.id,
    label: c.label,
    w: c.w.trim() === "" ? (picked?.pieceW ?? 0) : num(c.w),
    h: c.h.trim() === "" ? (picked?.pieceH ?? 0) : num(c.h),
    qty: c.qty.trim() === "" ? cutPieces : num(c.qty),
    rate: num(c.rate),
  }));

  const ups = picked?.upsPerPiece ?? 0;
  const front = num(s.colorsFront ?? "");
  const back = num(s.colorsBack ?? "") || front;
  const sides = front > 0
    ? calcSides({ mode, front, back, pressSheets: cutPieces, upsPerPiece: ups, cols: picked?.cols, rows: picked?.rows })
    : null;
  const comparisonFor = (comparisonMode: "b2b" | "wt" | "wtumble"): MethodComparison => {
    const sameGrip = gripperCountForMode(comparisonMode) === gripperCountForMode(mode);
    const plan = sameGrip && picked && !picked.strip && effectiveUpsForMode(comparisonMode, picked.upsPerPiece, picked.cols, picked.rows) > 0
      ? picked
      : rankFor(comparisonMode).find((x) => x.valid)?.o ?? null;
    const planUps = plan?.upsPerPiece ?? 0;
    const effectiveUps = plan?.strip ? 0 : effectiveUpsForMode(comparisonMode, planUps, plan?.cols, plan?.rows);
    const comparisonPieces = effectiveUps > 0 ? Math.ceil(q / effectiveUps) : 0;
    const comparisonSheets = plan && plan.parts > 0 ? Math.ceil(comparisonPieces / plan.parts) : 0;
    return {
      ...calcSides({ mode: comparisonMode, front, back, pressSheets: comparisonPieces, upsPerPiece: planUps, cols: plan?.cols, rows: plan?.rows }),
      cutPieces: comparisonPieces,
      totalSheets: comparisonSheets,
      paperCost: comparisonSheets * sp,
      possible: effectiveUps > 0,
    };
  };
  const compare = front > 0 && mode !== "single"
    ? { b2b: comparisonFor("b2b"), wt: comparisonFor("wt"), wtumble: comparisonFor("wtumble") }
    : null;
  const effPlateCount = s.plateCount.trim() !== "" ? num(s.plateCount) : (sides?.plates ?? 0);
  // Shop rule: print rate is per plate per 1000 (below 1000 = full 1000).
  // The old free "multiplier" box (`impressions`) is ignored; only 1000-blocks can be overridden.
  const autoBlocks = sides ? sides.blocks : cutPieces > 0 ? printBlocks(cutPieces) : 0;
  const effBlocks = (s.printK ?? "").trim() !== "" ? Math.max(0, num(s.printK ?? "")) : autoBlocks;
  const effImpressions = effPlateCount * effBlocks;

  const cost = picked
    ? calcCost({
        qty: q,
        upsPerSheet: effectiveUpsPerPiece * picked.parts,
        upsPerPiece: effectiveUpsPerPiece,
        parts: picked.parts,
        sheetPrice: sp,
        plateRate: num(s.plateRate), plateCount: effPlateCount,
        printRate: num(s.printRate), impressions: effImpressions,
        charges: resolved,
        cutting: num(s.cutting),
        spareSheets,
        extras: [...s.extras.map((e) => ({ id: e.id, label: e.label, amount: extraAmount(e, segCostCtx(s, totalSheets)) })), ...pasteRows(s, totalSheets).map((r) => ({ id: r.id, label: r.label, amount: r.amount }))],
      })
    : null;

  // "Best 3 ways" box: cheapest cut × method on this machine (single / jury / back-to-back).
  // Purely informational — the picked plan above still drives the price.
  const topPlans: TopPlan[] = [];
  if (front > 0 && q > 0 && (sp > 0 || num(s.plateRate) > 0 || num(s.printRate) > 0)) {
    const modesToTry: PrintMode[] = mode === "single" ? ["single", "b2b", "wt"] : ["single", "b2b", "wt", "wtumble"];
    for (const m of modesToTry) {
      const plan = m === mode && picked && !picked.strip
        ? picked
        : rankFor(m).find((x) => x.valid)?.o ?? null;
      if (!plan) continue;
      const effUps = plan.strip && m !== "single" ? 0 : effectiveUpsForMode(m, plan.upsPerPiece, plan.cols, plan.rows);
      if (effUps <= 0) continue;
      const pieces = Math.ceil(q / effUps);
      if (!(pieces > 0) || !(plan.parts > 0)) continue;
      const sheets = Math.ceil(pieces / plan.parts);
      const sd = calcSides({ mode: m, front, back: m === "single" ? 0 : back, pressSheets: pieces, upsPerPiece: plan.upsPerPiece, cols: plan.cols, rows: plan.rows });
      const total = sheets * sp + sd.plates * num(s.plateRate) + sd.plates * sd.blocks * num(s.printRate);
      topPlans.push({ pieceW: plan.pieceW, pieceH: plan.pieceH, parts: plan.parts, method: m, sheets, plates: sd.plates, blocks: sd.blocks, total, best: false });
    }
    topPlans.sort((a, b) => a.total - b.total || a.sheets - b.sheets);
    topPlans.forEach((t, i) => { t.best = i === 0; });
    topPlans.splice(3);
  }

  let autoBestPaper: number | undefined;
  if (own?.status === "ok") {
    const best = autoOptions.map((o) => { const e = effUps(mode, o); return e > 0 && o.parts > 0 ? Math.ceil(Math.ceil(q / e) / o.parts) * sp : Infinity; }).sort((a, b) => a - b)[0];
    if (Number.isFinite(best)) autoBestPaper = best;
  }
  return { options, ranked, picked, resolved, cutPieces, totalSheets, cost, sides, compare, topPlans, effPlateCount, effImpressions, effBlocks, autoBlocks, effectiveUpsPerPiece, wtImpossible, customCut: own?.status, autoBestPaper };
}

// ── Grand totals across every segment ─────────────────────────────────────

export type SegmentTotalRow = {
  id: string;
  name: string;
  fullSheets: number;
  pressSheets: number;
  paper: number;
  plate: number;
  printing: number;
  otherTotal: number;   // finishing + cutting + extras
  total: number;
};

export type GrandTotals = {
  rows: SegmentTotalRow[];
  fullSheets: number;
  paper: number;
  plate: number;
  printing: number;
  otherTotal: number;
  grandTotal: number;
  perCopy: number | null;
};

export function grandTotals(
  segments: SegmentState[],
  results: SegmentResult[],
  copies: number,
): GrandTotals {
  const rows: SegmentTotalRow[] = segments.map((s, i) => {
    const c = results[i]?.cost;
    return {
      id: s.id,
      name: s.name,
      fullSheets: c?.totalSheets ?? 0,
      pressSheets: c?.cutPieces ?? 0,
      paper: c?.paper ?? 0,
      plate: c?.plate ?? 0,
      printing: c?.printing ?? 0,
      otherTotal: (c?.chargesTotal ?? 0) + (c?.cutting ?? 0) + (c?.extrasTotal ?? 0),
      total: c?.grandTotal ?? 0,
    };
  });

  const sum = (f: (r: SegmentTotalRow) => number) => rows.reduce((a, r) => a + f(r), 0);
  const grand = sum((r) => r.total);

  return {
    rows,
    fullSheets: sum((r) => r.fullSheets),
    paper: sum((r) => r.paper),
    plate: sum((r) => r.plate),
    printing: sum((r) => r.printing),
    otherTotal: sum((r) => r.otherTotal),
    grandTotal: Math.round(grand * 100) / 100,
    perCopy: copies > 0 ? Math.round((grand / copies) * 1000) / 1000 : null,
  };
}

// ── Local persistence ─────────────────────────────────────────────────────

const KEY = "job-segments-v1";

export function loadSegments(): { segments: SegmentState[]; copies: string } | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!Array.isArray(p?.segments) || p.segments.length === 0) return null;
    return { segments: (p.segments as SegmentState[]).map(normalizeSegment), copies: typeof p.copies === "string" ? p.copies : "" };
  } catch {
    return null;
  }
}

export function saveSegments(segments: SegmentState[], copies: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ segments, copies }));
  } catch {
    /* ignore */
  }
}

/** Gang part: the gang engine's own totals, mapped into the shared cost shape. */
export function computeGangSegment(s: SegmentState): SegmentResult {
  const g = { ...emptyGang(), ...(s.gang ?? {}) } as GangState;
  const r = computeGang(g);
  const ok = r.runs > 0 && r.press.fits && !(r.layout && r.layout.missing > 0);
  const c = r.cost;
  const other = Math.round((c.others + c.own) * 100) / 100;
  const pieces = r.rows.reduce((a, row) => a + row.need, 0);
  const steps = [
    { key: "paper", labelBn: "কাগজ", labelEn: "Paper", formula: `${r.fullSheets} × ${g.paperPrice || 0}`, value: c.paper, isMoney: true },
    { key: "plate", labelBn: "প্লেট", labelEn: "Plates", formula: `${r.sides?.plates ?? 0} × ${g.plateRate || 0}`, value: c.plate, isMoney: true },
    { key: "print", labelBn: "ছাপা", labelEn: "Printing", formula: `${r.sides?.plates ?? 0} × ${r.sides?.blocks ?? 0} × ${g.printRate || 0}`, value: c.printing, isMoney: true },
    ...(other ? [{ key: "other", labelBn: "অন্যান্য ও কাজের নিজের খরচ", labelEn: "Other and job costs", formula: "—", value: other, isMoney: true }] : []),
    { key: "total", labelBn: "মোট", labelEn: "Total", formula: "—", value: c.total, isMoney: true },
  ];
  const cost: CostResult | null = ok ? {
    totalSheets: r.fullSheets, cutPieces: r.runs, paper: c.paper, plate: c.plate, printing: c.printing,
    chargeTotals: [], chargesTotal: 0, cutting: 0,
    extraTotals: other ? [{ id: "gang-other", label: "অন্যান্য ও কাজের নিজের খরচ", amount: other }] : [], extrasTotal: other,
    grandTotal: c.total, perPiece: pieces > 0 ? Math.round((c.total / pieces) * 1000) / 1000 : 0, steps,
  } : null;
  return { ...emptyResult(cost), gang: r };
}

/** Fill missing gang fields on old/partial saves so a gang part always reopens intact. */
export function normalizeSegment(s: SegmentState): SegmentState {
  if (s.kind === "diary") {
    const d = { ...emptyDiary(), innerOnly: false, ...(s.diary ?? {}) };
    // Old saves: "pages" meant the whole book (unique included) — convert once to inner pages.
    if (!d.innerOnly) {
      if (d.unit === "pages" && d.total.trim() !== "") {
        const u = Math.ceil(Math.max(0, Math.floor(parseFloat(d.unique) || 0)) / 2) * 2;
        d.total = String(Math.max(0, Math.floor(parseFloat(d.total) || 0) - u));
      }
      d.innerOnly = true;
    }
    return { ...s, diary: d };
  }
  if (s.kind === "box") return { ...s, box: { ...emptyBox(), ...(s.box ?? {}) } };
  if (s.kind !== "gang") return s;
  return { ...s, gang: { ...emptyGang(), ...(s.gang ?? {}) } as GangState };
}

export type PasteFit = { sheetW: number; sheetH: number; pieceW: number; pieceH: number; across: number; down: number; perSheet: number };
/** fit: presentation-only cut picture for an other-paper/board layer (never changes amounts). */
/** print: presentation-only cut/machine info for a printed layer (never changes amounts). */
export type PastePrint = { sheetW: number; sheetH: number; cutsX: number; cutsY: number; pieceW: number; pieceH: number; ups: number; machineW: number; machineH: number; pressSheets: number; plates: number; reused: boolean;
  /** Picture-only data so the layer can draw the same full-sheet + press-sheet layout as the main job. */
  plan?: { cols: number; rows: number; stripCols?: number; stripRows?: number; prodW: number; prodH: number; rotated: boolean; gripper: number; margin: number; gap: number; wastePct: number } };
export type PasteRow = { id: string; label: string; amount: number; sheets: number; fit?: PasteFit; name?: string; print?: PastePrint };

/** Cost lines for a printed part's pasted layers. Each different layer is its own
 *  ordinary segment (print or material) priced by computeSegment — engines untouched. */
export function pasteRows(s: SegmentState, printedSheets: number): PasteRow[] {
  const p = s.paste ?? pasteFromBacking(s.backing);
  if (!p?.on || p.layers.length === 0) return [];
  const rows: PasteRow[] = [];
  // Printed layer: same artwork reuses the main plates (printing only); different artwork gets its own plates.
  const pushPrint = (seg: SegmentState, l: PasteLayer, nm: string, pre?: SegmentResult) => {
    const r = pre ?? computeSegment(seg), c = r.cost;
    if (!c) return;
    const reused = l.design === "same";
    const o = r.picked;
    const print: PastePrint | undefined = o ? { sheetW: num(seg.sheetW), sheetH: num(seg.sheetH), cutsX: o.cutsX, cutsY: o.cutsY, pieceW: o.pieceW, pieceH: o.pieceH, ups: o.upsPerPiece,
      machineW: num(seg.machineW), machineH: num(seg.machineH), pressSheets: r.cutPieces, plates: reused ? 0 : r.effPlateCount, reused,
      plan: { cols: o.cols, rows: o.rows, stripCols: o.strip?.cols, stripRows: o.strip?.rows, prodW: num(seg.prodW), prodH: num(seg.prodH), rotated: o.rotated, gripper: num(seg.gripper), margin: num(seg.margin), gap: num(seg.gap), wastePct: o.wastePct } } : undefined;
    if (!reused && c.plate > 0) rows.push({ id: `pp-${l.id}`, label: `${nm} — প্লেট (${r.effPlateCount}টা)`, amount: round2(c.plate), sheets: 0, name: nm, print });
    rows.push({ id: `pr-${l.id}`, label: `${nm} — ছাপা (${r.cutPieces} শিট${reused ? ", উপরের প্লেটেই" : ""})`, amount: round2(c.printing), sheets: 0, name: nm, print: reused || c.plate <= 0 ? print : undefined });
  };
  p.layers.forEach((l, i) => {
    const nm = l.name ? `পেস্টিং স্তর ${i + 2} (${l.name})` : `পেস্টিং স্তর ${i + 2}`;
    if (l.same) {
      const amt = round2(printedSheets * num(s.sheetPrice));
      rows.push({ id: `pl-${l.id}`, label: `${nm} — কাগজ (একই কাগজ, ${printedSheets} শিট × ৳${num(s.sheetPrice)})`, amount: amt, sheets: printedSheets, name: nm });
      if (l.printed && l.design) pushPrint({ ...s, id: `p-${l.id}`, kind: "print", name: nm, colorsFront: l.design === "same" ? s.colorsFront : (l.colors || s.colorsFront), colorsBack: "", printMode: "single",
        plateCount: "", printK: "", charges: [], extras: [], cutting: "", paste: undefined, backing: undefined }, l, nm);
      return;
    }
    const price = round2(pasteLayerPrice(l));
    const sw = l.sheetW.trim() ? l.sheetW : s.sheetW;
    const sh = l.sheetH.trim() ? l.sheetH : s.sheetH;
    if (!l.sheetW.trim() && !l.sheetH.trim() && !l.printed) {
      // Same sheet size as the printed paper: same sheet count.
      rows.push({ id: `pl-${l.id}`, label: `${nm} — কাগজ (${printedSheets} শিট × ৳${price})`, amount: round2(printedSheets * price), sheets: printedSheets, name: nm });
      return;
    }
    const seg: SegmentState = l.printed
      ? { ...s, id: `p-${l.id}`, kind: "print", name: nm, sheetW: sw, sheetH: sh, sheetPrice: String(price),
          colorsFront: l.design === "same" ? s.colorsFront : l.colors, colorsBack: "", printMode: "single", plateCount: "", printK: "", pickedKey: null,
          charges: [], extras: [], cutting: "", paste: undefined, backing: undefined }
      : { ...s, id: `p-${l.id}`, kind: "material", name: nm, sheetW: sw, sheetH: sh, sheetPrice: String(price),
          extras: [], layers: undefined, paste: undefined, backing: undefined };
    const full = computeSegment(seg), c = full.cost;
    const sheets = c?.totalSheets ?? 0;
    const f = !l.printed ? fitMaterial(num(sw), num(sh), num(s.prodW), num(s.prodH), num(s.gap)) : null;
    rows.push({ id: `pl-${l.id}`, label: `${nm} — কাগজ (${sw}×${sh}, ${sheets} শিট × ৳${price})`, amount: round2(c?.paper ?? 0), sheets, name: nm,
      fit: f ? { sheetW: num(sw), sheetH: num(sh), pieceW: f.pieceW, pieceH: f.pieceH, across: f.across, down: f.down, perSheet: f.perSheet } : undefined });
    if (l.printed) pushPrint(seg, l, nm, full);
  });
  const joins = p.layers.length;
  const paste = round2(printedSheets * joins * num(p.rate));
  if (paste > 0) rows.push({ id: "paste", label: `পেস্টিং মজুরি — ${printedSheets} শিট × ${joins} জোড়া × ৳${num(p.rate)}`, amount: paste, sheets: 0 });
  p.extras.forEach((e) => { const a = num(e.amount); if (a) rows.push({ id: `pe-${e.id}`, label: e.label || "বাড়তি খরচ", amount: round2(a), sheets: 0 }); });
  return rows;
}
