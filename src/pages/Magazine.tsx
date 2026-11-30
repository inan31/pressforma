import PerPieceAsk from "@/components/press/PerPieceAsk";
import { passText } from "@/components/press/ProductionSummary";
import { costLineAmount, type CostFields } from "@/lib/press/costLine";
import CostLinesEditor from "@/components/press/CostLinesEditor";
import { usePdfName, joinName, todayTag } from "@/lib/pdfName";
import { useI18n } from "@/lib/i18n";
import UnitToggle from "@/components/UnitToggle";
import { useRoughParts } from "@/components/press/RoughParts";
import { ResetButton } from "@/components/press/StepUI";
// Magazine / book — segment based like Job.
// Inner pages use shop forma rules (pages joined, front + back); cover & binding reuse Job segments.
import { useEffect, useMemo, useState } from "react";
import { Plus, X, Copy, Download, Save, FolderOpen, Trash2, Eye } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import JobSegment from "@/components/press/JobSegment";
import LayoutTip from "@/components/press/LayoutTip";
import SimpleSegment from "@/components/press/SimpleSegment";
import FormaSheet from "@/components/magazine/FormaSheet";
import DetailedSummary from "@/components/press/DetailedSummary";
import { Step, StepBox, PriceRow } from "@/components/press/StepUI";
import { taka, type CostResult } from "@/lib/press/engine";
import { buildJobPDF, type JobPdfSegment } from "@/lib/press/jobPdf";
import { drawText, splitText } from "@/lib/quotation/pdfText";
import { txPdf } from "@/lib/autoTx";
import { computeSegment, newSegment, newId, num, type SegmentState, type SegmentKind } from "@/lib/press/segment";
import { pieceCutText, trimPaperNote, magazinePlans, mixedPlans, onMachine, lineOn, combineLines, pieceFor, FORMA_SIZES, type MagPlan, type MachineIn, roundPages, REAM, type MagInput } from "@/lib/magazine/forma";
import { useUnit } from "@/lib/useUnit";
import { formatIn, UNIT_LABEL_SHORT } from "@/lib/units";
import { printBlocks, printCharge } from "@/lib/press/sides";
import PresetSelect from "@/components/press/PresetSelect";
import PaperMachineBox from "@/components/press/PaperMachineBox";
import PressExtrasRow from "@/components/press/PressExtrasRow";
import { usePresetLists, paperSheetPrice } from "@/lib/settings/presets";
import { loadMachines, saveMachines, useMachines, type Machine } from "@/lib/magazine/machines";
import { PRESETS_EVENT } from "@/lib/settings/presets";

import { formaStyleLabel, isSamePlateStyle, formaPlates, type FormaStyle } from "@/lib/magazine/imposition";
import { listMag, saveMag, deleteMag, type MagSave } from "@/lib/magazine/saves";
import { sellingPrice } from "@/lib/press/selling";
import QtyCompare from "@/components/press/QtyCompare";
import { useRequireAccount } from "@/components/auth/GuestDialogs";
import { consumeAiMagazineBridge } from "@/lib/ai/estimator/apply";

const KEY = "magazine-v2";
const IF = ["pages", "pageW", "pageH", "sheetW", "sheetH", "sheetPrice", "machineW", "machineH",
  "front", "back", "plateRate", "printRate", "minImpr", "wastePct", "forma", "platesOv", "imprOv", "spare", "gripper", "margin", "gap"] as const;
type IK = (typeof IF)[number];
type Extra = CostFields & { id: string; name: string; amount: string };
type Inner = { id: string; type: "inner"; name: string; wt: boolean; formaStyle?: FormaStyle; extras?: Extra[]; fc?: Record<string, { f: string; b: string }>; mach?: string; lm?: Record<string, string> } & Record<IK, string>;
type Seg = Inner | { id: string; type: "job"; seg: SegmentState };

// Shop paper sizes (inches)

const newInner = (base?: Inner): Inner => ({
  id: newId(), type: "inner", name: "", wt: false,
  ...(Object.fromEntries(IF.map((k) => [k, base?.[k] ?? ""])) as Record<IK, string>),
  pages: "", forma: "", minImpr: "1000", platesOv: "", imprOv: "",
  formaStyle: base?.formaStyle ?? "auto",
  extras: [],
});

const colors = (v: string) => (v.trim() === "" ? 1 : num(v));
const int = (v: number) => v.toLocaleString("en-US");

let MS: Machine[] = loadMachines();
// Speed only: identical inputs (same fields, copies and machines) reuse the earlier identical result.
const CALC_MEMO = new Map<string, ReturnType<typeof innerCalcRaw>>();
// keep the calc cache in sync when machines change on /settings or other pages
window.addEventListener(PRESETS_EVENT, () => { MS = loadMachines(); CALC_MEMO.clear(); });
window.addEventListener("storage", () => { MS = loadMachines(); CALC_MEMO.clear(); });

export type MOpt = { id: string; name: string; plan: MagPlan; m?: Machine; mixed?: boolean; plans: MagPlan[]; why?: string };

function innerCalc(s: Inner, copies: number) {
  const key = JSON.stringify([IF.map((k) => s[k] ?? ""), s.formaStyle ?? null, s.mach ?? "", s.lm && Object.keys(s.lm).length ? s.lm : null, copies]);
  const hit = CALC_MEMO.get(key);
  if (hit) return hit;
  const r = innerCalcRaw(s, copies);
  if (CALC_MEMO.size > 300) CALC_MEMO.clear();
  CALC_MEMO.set(key, r);
  return r;
}

function innerCalcRaw(s: Inner, copies: number) {
  const legacy = /^\d+$/.test(s.forma ?? "") ? num(s.forma) : undefined;
  const manual = num(s.machineW) > 0 && num(s.machineH) > 0;
  const base: MagInput = {
    pages: roundPages(num(s.pages)), pageW: num(s.pageW), pageH: num(s.pageH), copies,
    sheetW: num(s.sheetW), sheetH: num(s.sheetH), sheetPrice: num(s.sheetPrice),
    machineW: num(s.machineW), machineH: num(s.machineH),
    front: colors(s.front), back: colors(s.back), plateRate: num(s.plateRate), printRate: num(s.printRate),
    minImpr: 1000, forma: legacy,
    formaStyle: s.formaStyle,
    spare: num(s.spare ?? ""), gripper: num(s.gripper ?? ""), margin: num(s.margin ?? ""),
  };
  const mi = (m: Machine): MachineIn => ({
    id: m.id, name: m.name, w: m.w, h: m.h,
    plateRate: num(m.plateRate) > 0 ? num(m.plateRate) : base.plateRate,
    printRate: num(m.printRate) > 0 ? num(m.printRate) : base.printRate,
  });
  const tag = (p: MagPlan, m: Machine): MagPlan => ({ ...p, lines: p.lines.map((l) => ({ ...l, machineId: m.id, machineName: m.name })) });
  if (manual) {
    let r = magazinePlans(base, s.forma);
    let b = base;
    if (!r.plans.length && (s.formaStyle ?? "auto") !== "auto") { b = { ...base, formaStyle: "auto" }; r = magazinePlans(b, s.forma); }
    return { i: b, m: undefined as Machine | undefined, ...r, options: [] as MOpt[], none: [] as Machine[], manual, mixed: false, pickId: "", styleFallback: b !== base };
  }
  const on = MS.filter((m) => m.enabled && m.w > 0 && m.h > 0);
  // A machine without both rates cannot take part in a price comparison: zero-rate
  // cards otherwise look cheapest and can silently win. The shared manual rates are
  // still a valid fallback for old saves that used them for every machine.
  const priced = on.filter((m) =>
    (num(m.plateRate) > 0 || base.plateRate > 0) &&
    (num(m.printRate) > 0 || base.printRate > 0));
  // If the shop has not entered any rates yet, keep the old paper-only preview so
  // the rate warning and editable machine boxes remain reachable.
  const comparable = priced.length ? priced : on;
  const runAll = (b: MagInput) => comparable.map((m) => { const i = { ...onMachine(b, mi(m)), forma: legacy }; return { m, i, r: magazinePlans(i, s.forma) }; });
  let all = runAll(base);
  // Old saves may pin a method (e.g. b2b-16) that no machine can take for this page size.
  // Instead of a dead "nothing fits", fall back to auto so the cheapest fitting way shows.
  let effBase = base;
  let styleFallback = false;
  if (!all.some((o) => o.r.plans.length) && (s.formaStyle ?? "auto") !== "auto") {
    effBase = { ...base, formaStyle: "auto" };
    all = runAll(effBase);
    styleFallback = all.some((o) => o.r.plans.length);
  }
  const options: MOpt[] = all.filter((o) => o.r.plans.length).map((o) => {
    const plans = o.r.plans.map((p) => tag(p, o.m));
    return { id: o.m.id, name: `${o.m.name} ${o.m.w}×${o.m.h}`, m: o.m, plans, plan: plans[0] };
  });
  const bestSingle = Math.min(...options.map((o) => o.plan.total));
  const mix = mixedPlans(effBase, comparable.map(mi)).filter((p) => p.total < bestSingle);
  if (mix.length) {
    options.push({ id: "mix", name: "মিশ্র", mixed: true, plans: mix, plan: mix[0],
      why: `এক মেশিনে সব করলে ${taka(bestSingle - mix[0].total)} বেশি লাগত` });
  }
  options.sort((a, b) => a.plan.total - b.plan.total);
  const none = all.filter((o) => o.r.fits.length === 0).map((o) => o.m);
  const pick = options.find((o) => o.id === s.mach) ?? options[0];
  const src = pick?.m ? all.find((o) => o.m.id === pick.m!.id)! : all.find((o) => o.r.fits.length) ?? all[0];
  const i = src?.i ?? base;
  const plans = pick?.plans ?? [];
  let plan = plans.find((p) => p.key === s.forma) ?? plans[0];
  // hand-picked machine per forma line
  if (plan && s.lm && Object.keys(s.lm).length) {
    let changed = false;
    const lines = plan.lines.map((l, k) => {
      const id = s.lm![k]; const m = id && on.find((x) => x.id === id);
      if (!m || m.id === l.machineId) return l;
      const nl = lineOn(effBase, mi(m), l.size, l.count);
      if (nl) changed = true;
      return nl ?? l;
    });
    if (changed) plan = { ...combineLines(lines), key: plan.key };
  }
  const fits = FORMA_SIZES.filter((sz) => comparable.some((m) => pieceFor(onMachine(effBase, mi(m)), sz))) as number[];
  return { i, m: pick?.m, fits, plans, plan, options, none, manual, mixed: !!pick?.mixed, pickId: pick?.id ?? "", on: comparable, mi, base, styleFallback };
}

/** Where the cheapest machine changes as copies grow. */
const HINT_COPIES = [100, 200, 300, 500, 1000, 2000, 5000, 10000];
const hintName = (s: Inner, c: number) => { const o = innerCalc({ ...s, mach: "", forma: "", lm: {} }, c).options[0]; return o ? (o.mixed ? "মিশ্র মেশিন" : o.m!.name) : ""; };
function hintText(s: Inner, names: string[]): string {
  if (num(s.machineW) > 0 && num(s.machineH) > 0) return "";
  const w = HINT_COPIES.map((c, k) => ({ c, n: names[k] })).filter((x) => x.n);
  if (w.length < 2) return "";
  if (w.every((x) => x.n === w[0].n)) return `সব পরিমাণে (${int(w[0].c)}–${int(w[w.length - 1].c)} কপি) ${w[0].n} সস্তা।`;
  const parts: string[] = [];
  for (let k = 1; k < w.length; k++) if (w[k].n !== w[k - 1].n) parts.push(`প্রায় ${int(w[k].c)} কপি থেকে ${w[k].n}`);
  return `এই বইয়ে ${int(w[0].c)} কপিতে ${w[0].n} সস্তা, ${parts.join(", ")} সস্তা।`;
}

export type FormaRow = { key: string; no: number; size: number; machine?: string; machineId?: string; front: number; back: number; edited: boolean; perForma: number; plates: number; impr: number; style: FormaStyle; samePlate: boolean; plateCost: number; printCost: number; printRate: number; blocks: number };

/** One row per forma. "All formas" colours apply to all; a row's own colours (s.fc) override. */
function formaRows(s: Inner, plan: ReturnType<typeof innerCalc>["plan"]): FormaRow[] {
  if (!plan) return [];
  const rows: FormaRow[] = [];
  let no = 0;
  const fc = s.fc ?? {};
  plan.lines.forEach((l) => {
    const perForma = l.count > 0 ? l.pressSheets / l.count : 0;
    for (let k = 0; k < l.count; k++) {
      no++;
      const key = `${plan.key}-${no}`;
      const o = fc[key];
      const front = o ? num(o.f) : colors(s.front);
      const back = o ? num(o.b) : colors(s.back);
      const style = (l.style ?? s.formaStyle ?? "back-to-back") as FormaStyle;
      const samePlate = isSamePlateStyle(style);
      const plates = formaPlates(front, back, style);
      const blocks = printBlocks(perForma * (samePlate ? 2 : 1));
      rows.push({
        key, no, size: l.size, machine: l.machineName, machineId: l.machineId, front, back, edited: !!o, perForma, plates, style, samePlate, impr: perForma * 2,
        plateCost: plates * l.plateRate, printCost: printCharge(plates, blocks, l.printRate),
        printRate: l.printRate, blocks,
      });
    }
  });
  return rows;
}

/** Final numbers for the inner part: per-forma rows, impression override and extra cost lines. */
export function innerFinal(s: Inner, copies: number) {
  const { plan, m, mixed } = innerCalc(s, copies);
  const rows = formaRows(s, plan);
  const plates = rows.reduce((a, r) => a + r.plates, 0);
  const realImpr = rows.reduce((a, r) => a + r.impr, 0);
  const impr = s.imprOv?.trim() ? num(s.imprOv) : realImpr;
  const plateCost = rows.reduce((a, r) => a + r.plateCost, 0);
  // Override changes how many sheets each plate prints; billing stays per plate per 1000 (min 1000).
  const ratio = realImpr > 0 ? impr / realImpr : 0;
  const printCost = s.imprOv?.trim()
    ? rows.reduce((a, r) => a + (r.perForma * ratio > 0 ? printCharge(r.plates, printBlocks(r.perForma * (r.samePlate ? 2 : 1) * ratio), r.printRate) : 0), 0)
    : rows.reduce((a, r) => a + r.printCost, 0);
  const cctx = { pieces: copies, sheets: plan?.fullSheets ?? 0, w: num(s.pageW), h: num(s.pageH) };
  const extras = (s.extras ?? []).map((e) => ({ ...e, amount: String(costLineAmount(e, cctx)), mode: undefined, per: undefined })).filter((e) => num(e.amount) > 0);
  const extrasTotal = extras.reduce((a, e) => a + num(e.amount), 0);
  const paper = plan?.paper ?? 0;
  const total = Math.round((paper + plateCost + printCost + extrasTotal) * 100) / 100;
  return { plan, m, mixed, rows, plates, impr, plateCost, printCost, paper, extras, extrasTotal, total };
}

function innerCost(s: Inner, copies: number): CostResult {
  const fin = innerFinal(s, copies);
  const { plan } = fin;
  const g = fin.total;
  let rowIdx = 0;
  const steps = (plan?.lines ?? []).map((l, k) => {
    const lineRows = fin.rows.slice(rowIdx, rowIdx + l.count);
    rowIdx += l.count;
    const linePlates = lineRows.reduce((a, r) => a + r.plates, 0);
    const linePlateCost = lineRows.reduce((a, r) => a + r.plateCost, 0);
    const linePrintCost = lineRows.reduce((a, r) => a + r.printCost, 0);
    const lineTotal = Math.round((l.paper + linePlateCost + linePrintCost) * 100) / 100;
    return {
      key: `f${k}`, labelBn: `${l.size} পৃষ্ঠার ফর্মা × ${l.count}${l.machineName ? ` (${l.machineName})` : ""}`, labelEn: `${l.size}-page forma × ${l.count}${l.machineName ? ` (${l.machineName})` : ""}`,
      formula: `plate ${linePlates} · sheet ${l.pressSheets} · impression ${l.realImpressions}`, value: lineTotal, isMoney: true,
    };
  }) as CostResult["steps"];
  fin.extras.forEach((e) => steps.push({ key: e.id, labelBn: e.name || "অন্যান্য", labelEn: e.name || "Other", formula: "", value: num(e.amount), isMoney: true } as CostResult["steps"][number]));
  return {
    totalSheets: plan?.fullSheets ?? 0, cutPieces: plan?.pressSheets ?? 0, paper: plan?.paper ?? 0,
    plate: fin.plateCost, printing: fin.printCost, chargeTotals: [], chargesTotal: 0, cutting: 0,
    extraTotals: fin.extras.map((e) => ({ id: e.id, label: e.name || "অন্যান্য", amount: num(e.amount) })),
    extrasTotal: fin.extrasTotal, grandTotal: g, perPiece: copies > 0 ? Math.round((g / copies) * 1000) / 1000 : 0, steps,
  };
}

/** The value once it has stopped changing for a short moment (typing paused). */
function useSettled<T>(v: T, ms = 450): T {
  const [x, setX] = useState(v);
  useEffect(() => { if (x === v) return; const t = window.setTimeout(() => setX(v), ms); return () => clearTimeout(t); }, [v, x, ms]);
  return x;
}

function F({ label, v, on, w = "w-20" }: { label: string; v: string; on: (v: string) => void; w?: string }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      {label}
      <Input inputMode="decimal" value={v} onChange={(e) => on(e.target.value)} className={`${w} h-9 text-sm text-foreground`} />
    </label>
  );
}

function InnerSegment({ s, copies, onCopies, upd }: { s: Inner; copies: number; onCopies: (v: string) => void; upd: (p: Partial<Inner>) => void }) {
  const { lang } = useI18n();
  const bn = lang !== "en";
  const { unit } = useUnit();
  const u = UNIT_LABEL_SHORT[unit];
  const ms = useMachines();
  const { sizes, papers } = usePresetLists();
  const setMs = (n: Machine[]) => saveMachines(n);
  const setM = (id: string, p: Partial<Machine>) => setMs(ms.map((m) => (m.id === id ? { ...m, ...p } : m)));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const calc = useMemo(() => innerCalc(s, copies), [s, copies, ms]);
  const { fits, plans, plan, options, none, manual } = calc;
  const showM = calc.mixed || Object.keys(s.lm ?? {}).length > 0;
  const f = (k: IK, label: string, w?: string) => <F label={label} v={s[k]} on={(v) => upd({ [k]: v } as Partial<Inner>)} w={w} />;
  const pages = roundPages(num(s.pages));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fin = useMemo(() => innerFinal(s, copies), [s, copies, ms]);
  const cheapest = plans[0]?.key ?? "";
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? plans : plans.slice(0, 6);
  const rawPages = num(s.pages);
  // Side hints (other copy counts, 4-page rounding, machine hint) wait until typing pauses,
  // so each keystroke only works out the main price. Same calculation, just a moment later.
  const sLater = useSettled(s), copiesLater = useSettled(copies);
  const rawLater = num(sLater.pages);
  const manualLater = num(sLater.machineW) > 0 && num(sLater.machineH) > 0;
  // Worked out one small step at a time so the screen never freezes, even for very big books.
  const [side, setSide] = useState<{ lower: ReturnType<typeof innerFinal> | null; perCopy: { c: number; v: number; best?: string }[]; hint: string } | null>(null);
  useEffect(() => {
    let alive = true, timer = 0;
    const out: { lower: ReturnType<typeof innerFinal> | null; perCopy: { c: number; v: number; best?: string }[]; names: string[] } = { lower: null, perCopy: [], names: [] };
    const jobs: (() => void)[] = [
      () => { out.lower = rawLater % 4 !== 0 && rawLater > 4 ? innerFinal({ ...sLater, pages: String(Math.floor(rawLater / 4) * 4), forma: "" }, copiesLater) : null; },
      ...[500, 1000, 2000].map((c) => () => { const x = innerFinal(sLater, c); const b = manualLater ? undefined : innerCalc({ ...sLater, mach: "", forma: "", lm: {} }, c).options[0]; out.perCopy.push({ c, v: c > 0 ? x.total / c : 0, best: b?.mixed ? "মিশ্র" : b?.m?.name }); }),
      ...(manualLater ? [] : HINT_COPIES.map((c) => () => { out.names.push(hintName(sLater, c)); })),
    ];
    const step = (k: number) => {
      if (!alive) return;
      if (k >= jobs.length) { setSide({ lower: out.lower, perCopy: out.perCopy, hint: manualLater ? "" : hintText(sLater, out.names) }); return; }
      jobs[k]();
      timer = window.setTimeout(() => step(k + 1), 0);
    };
    timer = window.setTimeout(() => step(0), 0);
    return () => { alive = false; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sLater, copiesLater, manualLater, ms]);
  const lower = side?.lower ?? null;
  const perCopy = side?.perCopy ?? [];
  const hint = side?.hint ?? "";
  const extras = s.extras ?? [];
  const setEx = (id: string, p: Partial<Extra>) => upd({ extras: extras.map((e) => (e.id === id ? { ...e, ...p } : e)) });
  const actualImpressions = fin.rows.reduce((a, r) => a + r.impr, 0);
  const imprintRatio = actualImpressions > 0 ? fin.impr / actualImpressions : 0;
  const machineCosts = plan ? plan.lines.reduce((groups, line) => {
    const id = line.machineId ?? "manual";
    let group = groups.find((g) => g.id === id);
    if (!group) {
      group = { id, name: line.machineName || calc.m?.name || "এই মেশিন", plates: 0, impressions: 0, billed: 0, plateCost: 0, printCost: 0, plateRate: line.plateRate, printRate: line.printRate };
      groups.push(group);
    }
    return groups;
  }, [] as { id: string; name: string; plates: number; impressions: number; billed: number; plateCost: number; printCost: number; plateRate: number; printRate: number }[]) : [];
  fin.rows.forEach((row) => {
    const group = machineCosts.find((g) => g.id === (row.machineId ?? "manual"));
    if (!group) return;
    const blocks = printBlocks(row.perForma * (row.samePlate ? 2 : 1) * imprintRatio);
    group.plates += row.plates;
    group.impressions += row.impr * imprintRatio;
    group.billed += s.imprOv?.trim() && row.perForma * imprintRatio <= 0 ? 0 : row.plates * blocks;
    group.plateCost += row.plateCost;
    group.printCost += s.imprOv?.trim() && row.perForma * imprintRatio <= 0 ? 0 : printCharge(row.plates, blocks, row.printRate);
  });
  const setMachineRate = (id: string, field: "plateRate" | "printRate", v: string) => {
    if (id === "manual") upd({ [field]: v });
    else setM(id, { [field]: v });
  };
  const hasSize = num(s.sheetW) > 0 && num(s.sheetH) > 0 && num(s.pageW) > 0 && num(s.pageH) > 0;
  const main = plan?.lines[0];
  const formaStyle = s.formaStyle ?? "back-to-back";
  const up4 = Math.ceil(rawPages / 4) * 4, down4 = Math.floor(rawPages / 4) * 4;
  // Search every machine option (not just the picked one), cheapest first.
  const findP = (ok: (p: MagPlan) => boolean): { p?: MagPlan; o?: MOpt } => {
    if (manual || !options.length) return { p: plans.find(ok) };
    let best: { p?: MagPlan; o?: MOpt } = {};
    options.forEach((o) => o.plans.forEach((p) => { if (ok(p) && (!best.p || p.total < best.p.total)) best = { p, o }; }));
    return best;
  };
  const quick: { t: string; p?: MagPlan; o?: MOpt }[] = [
    { t: "সব 4 পৃষ্ঠার", ...findP((p) => p.lines.every((l) => l.size === 4)) },
    { t: "সব 8 পৃষ্ঠার", ...findP((p) => p.lines.every((l) => l.size === 8 || (l.size === 4 && l.count === 1)) && p.lines.some((l) => l.size === 8)) },
    { t: "সব 16 পৃষ্ঠার", ...findP((p) => p.lines.every((l) => l.size === 16 || l.size === 8 || l.size === 4) && p.lines.some((l) => l.size === 16)) },
    { t: "মিশ্র (সবচেয়ে কম দাম)", ...findP(() => true) },
  ];
  const noRate = manual ? [] : ms.filter((m) => m.enabled && m.w > 0 && (!(num(m.plateRate) > 0 || num(s.plateRate) > 0) || !(num(m.printRate) > 0 || num(s.printRate) > 0))).map((m) => m.name || `${m.w}×${m.h}`);
  return (
    <div className="space-y-4">
      <StepBox n={1} title="বই / ম্যাগাজিন" hint="মোট পৃষ্ঠা, পৃষ্ঠার মাপ ও কপি দিন">
        <div className="flex flex-wrap items-end gap-3">
          {f("pages", "মোট পৃষ্ঠা")}
          <F label="কপি" v={copies ? String(copies) : ""} on={onCopies} w="w-28" />
          <PresetSelect label="পৃষ্ঠার মাপ — প্রচলিত মাপ" options={sizes.map((z) => ({ id: z.id, label: z.name, w: z.w, h: z.h }))}
            w={s.pageW} h={s.pageH} onPick={(o) => upd({ pageW: String(o.w), pageH: String(o.h) })}
            onW={(v) => upd({ pageW: v })} onH={(v) => upd({ pageH: v })} />
        </div>
        {rawPages > 0 && rawPages % 4 !== 0 && (
          <div className="rounded-lg border-2 border-destructive/50 bg-destructive/5 p-3 text-sm space-y-2">
            <p><b>{rawPages} পৃষ্ঠা হবে না</b> — ফর্মায় পৃষ্ঠা 4 করে বসে। কাছের সংখ্যা নিন:</p>
            <div className="flex flex-wrap gap-2">
              {down4 >= 4 && <button onClick={() => upd({ pages: String(down4), forma: "", fc: {} })} className="rounded-md border border-border bg-background px-3 py-1.5 text-xs font-semibold hover:bg-muted">{down4} পৃষ্ঠা{lower?.plan && rawLater === rawPages ? ` · ${taka(lower.total)}` : ""}</button>}
              <button onClick={() => upd({ pages: String(up4), forma: "", fc: {} })} className="rounded-md border border-border bg-background px-3 py-1.5 text-xs font-semibold hover:bg-muted">{up4} পৃষ্ঠা{fin.plan ? ` · ${taka(fin.total)}` : ""}</button>
            </div>
            <p className="text-xs text-muted-foreground">না বাছলে {up4} পৃষ্ঠা ধরে হিসাব হবে ({up4 - rawPages} পৃষ্ঠা খালি থাকবে)।</p>
          </div>
        )}
      </StepBox>
      <StepBox n={2} title="কাগজ ও মেশিন" hint="ফুল শিটের মাপ দিন; টিক দেওয়া সব মেশিনে হিসাব করে সস্তাটা বাছা হবে">
        <PaperMachineBox sheetW={s.sheetW} sheetH={s.sheetH} sheetPrice={s.sheetPrice} onSheet={(p) => upd(p)} noRate={noRate}>
          <PressExtrasRow spare={s.spare} gripper={s.gripper} margin={s.margin} gap={s.gap} onChange={(p) => upd(p as Partial<Inner>)} gapOff="ফর্মায় গ্যাপ লাগে না — এটা হিসাবে কাজ করবে না" />
          {manual && <p className="text-xs">পুরনো সেভ: শুধু {s.machineW}×{s.machineH} মেশিনের হিসাব। <button onClick={() => upd({ machineW: "", machineH: "" })} className="rounded-md border border-border px-2 py-0.5 text-xs hover:bg-muted">সব মেশিনে তুলনা করুন</button></p>}
        </PaperMachineBox>
        {copies <= 0 && <p className="text-xs text-destructive">উপরে বইয়ের কপি দিন।</p>}
      </StepBox>

      {!hasSize ? (
        <p className="text-sm text-muted-foreground">ফুল শিট আর পৃষ্ঠার মাপ দিলেই নিচে মেশিন আর ফর্মা আসবে।</p>
      ) : fits.length === 0 ? (
        <p className="text-sm text-destructive">{manual ? "এই মাপের পৃষ্ঠা দিয়ে ৪ পৃষ্ঠার ফর্মাও এই মেশিনে ধরছে না। পৃষ্ঠার মাপ ছোট করুন বা বড় মেশিন চালু করুন।" : "চালু কোনো মেশিনেই এই পৃষ্ঠার ৪ পৃষ্ঠার ফর্মাও ধরছে না। পৃষ্ঠার মাপ আর মেশিনের মাপ মিলিয়ে দেখুন।"}</p>
      ) : !plan || !main ? (
        <p className="text-sm text-muted-foreground">মোট পৃষ্ঠা আর কপি দিলেই ফর্মার হিসাব আসবে।</p>
      ) : (
        <>
          {!manual && (
            <StepBox n={2.5} title="কোন মেশিনে ছাপবেন (সস্তা থেকে দামি)" hint="একটা চাপুন — নিচের ফর্মা, রং, মোট আর PDF সেই মেশিনে বদলাবে">
              {noRate.length > 0 && <p className="rounded-lg border-2 border-destructive/50 bg-destructive/5 px-3 py-2 text-sm text-destructive">এই মেশিনগুলোর প্লেট/ছাপার রেট দিন: <b>{noRate.join(", ")}</b> — ধাপ 2-এর "মেশিন আর রেট" খোলা আছে। রেট ছাড়া দাম শুধু কাগজের, তুলনা ঠিক হবে না।</p>}
              <div className="grid gap-3 sm:grid-cols-3">
                {options.map((o) => {
                  const p = o.plan; const on = o.id === calc.pickId;
                  const more = p.total - (options[0]?.plan.total ?? p.total);
                  return (
                    <button key={o.id} onClick={() => upd({ mach: o.id, forma: "", lm: {} })}
                      className={`rounded-xl border-2 p-3 text-left text-xs space-y-0.5 ${on ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}>
                      <div className="flex items-center justify-between gap-1">
                        <b className="text-sm">{o.mixed ? "মিশ্র মেশিন" : o.name}</b>
                        <span className="flex gap-1">
                          {o === options[0] && <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] text-accent-foreground">সবচেয়ে সস্তা</span>}
                          {on && <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground">বাছাই</span>}
                        </span>
                      </div>
                      <div>সেরা ভাগ: <b>{o.mixed ? p.lines.map((l) => `${l.size * l.count} পৃষ্ঠা ${l.machineName}-তে`).join(" + ") : p.label}</b></div>
                      {o.why && <div className="text-[11px] font-semibold text-primary">{o.why}</div>}
                      <div>প্লেট {int(p.plates)} · ছাপ {int(p.realImpressions)}</div>
                      <div className="text-muted-foreground">কাগজ {taka(p.paper)} · প্লেট {taka(p.plateCost)} · ছাপা {taka(p.printCost)}</div>
                      <div className="text-sm font-bold">{taka(p.total)}</div>
                      {more > 0 && <div className="text-[11px] text-destructive">{taka(more)} বেশি</div>}
                    </button>
                  );
                })}
                {none.map((m) => (
                  <div key={m.id} className="rounded-xl border-2 border-dashed border-border p-3 text-xs text-muted-foreground">
                    <b>{m.name} {m.w}×{m.h}</b><div>এই মাপের পৃষ্ঠা এই মেশিনে হয় না</div>
                  </div>
                ))}
              </div>
              {hint && <p className="rounded-lg bg-accent/15 px-3 py-2 text-xs">{hint}</p>}
              <p className="text-xs text-muted-foreground">দাম প্রতি পাশে 1 রং ধরে। মেশিনে চাপলে নিচের ফর্মা, রং, মোট আর PDF সেই মেশিনে বদলাবে।</p>
            </StepBox>
          )}
          <StepBox n={3} title="ফর্মা বাছাই" hint="একটা চাপুন — নিচের হিসাব সেভাবে বদলাবে">
            {formaStyle === "auto" ? (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-primary/5 px-3 py-2 text-xs font-semibold text-primary">
                <span>প্রতিটা ফর্মায় Work-and-Turn / Work-and-Tumble (একই প্লেট) আর Sheetwise (আলাদা প্লেট) সব মেশিনে হিসাব করে সস্তাটা নিজে বাছা হয়েছে।</span>
                <LayoutTip
                  anchor="book-forma"
                  en="Book signatures use 4, 8, 16, or 32 pages per folded sheet. For glue/perfect binding, allow ~2–3 mm spine milling margin, and place the front cover near the gripper edge for stable ink density."
                  bn="বই-ম্যাগাজিনে 4, 8, 16 বা 32 পৃষ্ঠার ফর্মা হয়। গ্লু বাইন্ডিংয়ে স্পাইনে প্রায় 2–3 mm মিলিং মার্জিন রাখুন এবং সামনের কভার গ্রিপারের দিকে বসালে রঙের মান ভালো থাকে।"
                />
              </div>
            ) : calc.styleFallback ? (
              <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border-2 border-primary/40 bg-primary/5 px-3 py-2 text-xs">
                <span>পুরোনো সেভের <b>{formaStyleLabel(formaStyle)}</b> পদ্ধতিতে এই মাপ কোনো মেশিনে ধরে না — তাই সব উপায়ে তুলনা করে সস্তাটা দেখানো হচ্ছে।</span>
                <button type="button" onClick={() => upd({ formaStyle: "auto", forma: "", lm: {} })} className="rounded-md border border-border bg-background px-2 py-1 font-semibold hover:bg-muted">এভাবেই রাখুন</button>
              </div>
            ) : (
              <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs">
                <span>পুরোনো সেভ: {formaStyleLabel(formaStyle)} পদ্ধতিতে হিসাব।</span>
                <button type="button" onClick={() => upd({ formaStyle: "auto", forma: "", lm: {} })} className="rounded-md border border-border bg-background px-2 py-1 font-semibold hover:bg-muted">সব উপায়ে তুলনা করুন</button>
              </div>
            )}
            <p className="mb-3 text-xs text-muted-foreground">ব্ল্যাংক বাদে বাকি অংশগুলোর দাম শেষের মোট হিসাবে যোগ হবে।</p>
           <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {quick.map((q) => {
                const on = q.p && q.p.key === plan.key && (!q.o || q.o.id === calc.pickId);
                return (
                  <button key={q.t} disabled={!q.p} onClick={() => q.p && upd({ ...(q.o ? { mach: q.o.id } : {}), forma: q.p.key, lm: {} })}
                    className={`rounded-xl border-2 p-3 text-left disabled:opacity-50 ${on ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}>
                    <div className="flex items-center justify-between gap-1"><b className="text-base">{q.t}</b>{on && <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground">বাছাই</span>}</div>
                    {q.p ? <>
                      <div className="text-xs text-muted-foreground">{q.o ? `${q.o.mixed ? "মিশ্র মেশিনে" : `${q.o.m?.name}-তে`} · ` : ""}{q.p.label} · {q.p.formas} ফর্মা · {int(q.p.plates)} প্লেট</div>
                      <div className="text-lg font-bold">{taka(q.p.total)}{q.p.lines.some((l) => !l.plateRate || !l.printRate) && <span className="ml-2 rounded bg-destructive/10 px-1.5 py-0.5 text-[10px] font-semibold text-destructive">রেট বাকি</span>}</div>
                    </> : <div className="text-xs text-destructive">কোনো চালু মেশিনে হয় না</div>}
                  </button>
                );
              })}
            </div>
            <details className="rounded-lg border border-border p-3">
              <summary className="cursor-pointer text-sm font-semibold">অন্য উপায় দেখুন ({plans.length}টা ভাগ)</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {shown.map((p) => {
                const on = p.key === plan.key;
                const l = p.lines[0];
                const more = p.total - (plans[0]?.total ?? p.total);
                const allOne = p.lines.length === 1;
                return (
                  <button key={p.key} onClick={() => upd({ forma: p.key, lm: {} })}
                    className={`flex flex-col justify-start rounded-xl border-2 p-3 text-left space-y-2 transition ${on ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}>
                    <div className="flex items-center justify-between gap-1">
                      <b className="text-sm">{allOne ? `সব ${l.size} পৃষ্ঠার` : p.label}</b>
                      <span className="flex gap-1">
                        {p.key === cheapest && <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] text-accent-foreground">সবচেয়ে সস্তা</span>}
                        {on && <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground">বাছাই</span>}
                      </span>
                    </div>
                    <FormaSheet size={l.size} block={l.block} piece={l.piece} style={l.style ?? formaStyle} small />
                    <div className="text-xs space-y-0.5">
                      <div>{pages} পৃষ্ঠা = <b>{p.label}</b></div>
                      <div>প্লেট: <b>{int(p.plates)}</b> · কেনা ফুল শিট: {int(p.fullSheets)}</div>
                      <div className="text-sm font-bold">{taka(p.total)}</div>
                      {more > 0 && <div className="text-[11px] text-destructive">সস্তার চেয়ে {taka(more)} বেশি</div>}
                      {p.lines.some((x) => !x.plateRate || !x.printRate) && <div className="text-[10px] text-destructive">এই মেশিনের রেট দিন</div>}
                    </div>
                  </button>
                );
              })}
            </div>
            {plans.length > 6 && (
              <button onClick={() => setShowAll(!showAll)} className="mt-2 rounded-md border border-border px-3 py-1 text-xs hover:bg-muted">
                {showAll ? "কম দেখুন" : `আরও দেখুন (${plans.length - 6}টা)`}
              </button>
            )}
            </details>
          </StepBox>

          <StepBox n={4} title="কাটিং, ছাপা ও রং" hint={`বাছাই: ${plan.label}${calc.m && !calc.mixed ? ` · ${calc.m.name} মেশিন (${calc.m.w}×${calc.m.h})` : ""}`} className="text-sm">
            {plan.lines.map((l, li) => {
              const firstPage = 1 + plan.lines.slice(0, li).reduce((sum, line) => sum + line.size * line.count, 0);
              return (
              <div key={li} className="rounded-xl border-2 border-foreground/50 bg-muted/40 p-3 space-y-2 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{l.size} পৃষ্ঠার ফর্মা × {l.count} (সামনে {l.size / 2} + পিছনে {l.size / 2})</p>
                  {!manual && calc.on && (
                    <label className="flex items-center gap-1 text-xs">মেশিন:
                      <select value={l.machineId ?? ""} onChange={(e) => upd({ lm: { ...(s.lm ?? {}), [li]: e.target.value } })}
                        className="h-8 rounded-md border border-border bg-background px-1 text-xs">
                        {calc.on.filter((m) => m.id === l.machineId || pieceFor(onMachine(calc.i!, calc.mi!(m)), l.size)).map((m) => <option key={m.id} value={m.id}>{m.name} {m.w}×{m.h}</option>)}
                      </select>
                    </label>
                  )}
                </div>
                <div className="space-y-4">
                  {Array.from({ length: l.count }, (_, formaNo) => (
                    <FormaSheet key={formaNo} size={l.size} block={l.block} piece={l.piece}
                      startPage={firstPage + formaNo * l.size} style={l.style ?? formaStyle} />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  ফর্মার মাপ {formatIn(l.block.w, unit)} × {formatIn(l.block.h, unit)} {u} · ফুল শিট {formatIn(num(s.sheetW), unit)}×{formatIn(num(s.sheetH), unit)} {u} → {pieceCutText(l.piece, bn, unit)} মেশিনে যাবে
                </p>
                {(l.piece.ups ?? 1) > 1 && <p className="font-semibold text-primary">• ছোট পৃষ্ঠা: 1 টুকরায় {l.piece.ups}টা ফর্মা পাশাপাশি বসবে → 1 শিটে {l.piece.ups} কপি</p>}
                {(() => {
                  const ls = l.style ?? formaStyle;
                  const samePl = isSamePlateStyle(ls);
                  const div = (l.piece.ups ?? 1) * (samePl ? 2 : 1);
                  return <p>• কাগজ: {l.count} ফর্মা × {int(copies)} কপি{div > 1 ? ` ÷ ${div}${samePl ? " (এক শিটে 2 কপি)" : ""}` : ""} = <b>{int(l.pressSheets)} শিট</b>{num(s.spare ?? "") > 0 ? <> + ওয়েস্টেজ প্রতি ফর্মায় {int(num(s.spare ?? ""))} বড় শিট × {l.count} = {int(num(s.spare ?? "") * l.count)}</> : null} → কেনা ফুল শিট {int(l.fullSheets)}</p>;
                })()}
                <p>• ছাপা: প্রথমে সামনে {int(l.pressSheets / l.count)}, তারপর কাগজ ঘুরিয়ে পিছনে {int(l.pressSheets / l.count)} → প্রতি ফর্মায় {int((l.pressSheets / l.count) * 2)} ছাপ, মোট <b>{int(l.realImpressions)} ছাপ</b></p>
                {l.style && l.style !== "back-to-back" && <p className="font-semibold text-primary">• {formaStyleLabel(l.style)}: {l.style === "b2b-16" ? "একই প্লেট, কাগজ উপর-নিচে উল্টে 2য় ছাপ (দুই কিনারায় গ্রিপার — শিট সমান কাটা জরুরি) — এক শিট থেকে মাঝে কেটে 2 কপি" : isSamePlateStyle(l.style) ? "একই প্লেট ও একই গ্রিপার রেখে বাম-ডানে উল্টে 2য় ছাপ — এক শিট থেকে মাঝে কেটে 2 কপি" : "সামনে ও পিছনের জন্য আলাদা প্লেট-সেট লাগবে"}</p>}
                <p>• প্লেট: নিচের রং তালিকা থেকে গোনা হবে</p>
              </div>
            );})}
            <div className="rounded-lg border border-border p-3 space-y-2">
              <p className="font-semibold">রং — প্রতিটা ফর্মা আলাদা, বদলালে মোট নিজে বদলাবে</p>
              <p className="text-[11px] text-muted-foreground">সব ফর্মা 1 + 1 রং ধরা আছে। কোনো ফর্মায় বেশি রং হলে শুধু সেই লাইনে লিখুন। ছাপা = প্লেট × হাজার × রেট (1000-এর কম হলেও পুরো 1000)।</p>
              {Object.keys(s.fc ?? {}).length > 0 && !fin.rows.some((r) => r.edited) && <p className="rounded border-2 border-destructive/50 bg-destructive/10 p-2 text-xs font-semibold text-destructive">ফর্মা বদলেছে — আগের হাতে লেখা রং আবার দিন</p>}
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead><tr className="text-left text-muted-foreground">
                    <th className="p-1">ফর্মা</th>{showM ? <th className="p-1">মেশিন</th> : null}<th className="p-1">সামনে রং</th><th className="p-1">পিছনে রং</th><th className="p-1">প্লেট</th><th className="p-1">ছাপ</th><th className="p-1">প্লেট ৳</th><th className="p-1">ছাপা ৳</th><th></th>
                  </tr></thead>
                  <tbody>
                    {fin.rows.map((r) => {
                      const setC = (p: { f?: string; b?: string }) => {
                        const cur = s.fc?.[r.key] ?? { f: String(r.front), b: String(r.back) };
                        upd({ fc: { ...(s.fc ?? {}), [r.key]: { ...cur, ...p } } });
                      };
                      const reset = () => { const n = { ...(s.fc ?? {}) }; delete n[r.key]; upd({ fc: n }); };
                      return (
                        <tr key={r.key} className={`border-t border-border ${r.edited ? "bg-accent/15" : ""}`}>
                          <td className="p-1 whitespace-nowrap">ফর্মা {r.no} <span className="text-muted-foreground">({r.size} পৃ.)</span><span className="block text-[10px] text-muted-foreground">{[r.machine, formaStyleLabel(r.style), r.samePlate ? "প্লেট = বড়টা (একই প্লেট)" : "প্লেট = সামনে + পিছন"].filter(Boolean).join(" · ")}</span></td>
                          {showM ? <td className="p-1 whitespace-nowrap">{r.machine}</td> : null}
                          <td className="p-1"><Input inputMode="decimal" value={s.fc?.[r.key]?.f ?? String(r.front)} onChange={(e) => setC({ f: e.target.value })} className="h-8 w-14 text-xs" /></td>
                          <td className="p-1"><Input inputMode="decimal" value={s.fc?.[r.key]?.b ?? String(r.back)} onChange={(e) => setC({ b: e.target.value })} className="h-8 w-14 text-xs" /></td>
                          <td className="p-1 font-semibold">{r.plates}</td>
                          <td className="p-1">{int(r.impr)}</td>
                          <td className="p-1">{taka(r.plateCost)}</td>
                          <td className="p-1">{taka(r.printCost)}<div className="text-[10px] text-muted-foreground whitespace-nowrap">{r.plates} প্লেট × {r.blocks} হাজার</div></td>
                          <td className="p-1">{r.edited && <button onClick={reset} className="rounded border border-border px-1.5 py-0.5 hover:bg-muted whitespace-nowrap">আবার উপরের রং</button>}</td>
                        </tr>
                      );
                    })}
                    <tr className="border-t-2 border-border font-bold">
                      <td className="p-1">মোট</td>{showM ? <td></td> : null}<td></td><td></td><td className="p-1">{int(fin.plates)}</td><td className="p-1">{int(fin.impr)}</td><td className="p-1">{taka(fin.plateCost)}</td><td className="p-1">{taka(fin.printCost)}</td><td></td>
                    </tr>
                  </tbody>
                </table>
              </div>
              {fin.plates === 0 && <p className="text-xs text-destructive">রং লিখুন (1, 2, 4...) — তাহলে প্লেট গোনা হবে।</p>}
              {plan.lines.some((l) => !l.plateRate || !l.printRate) && <p className="text-xs text-destructive">"আমার মেশিন আর রেট"-এ এই মেশিনের প্লেট আর ছাপা রেট দিন, তাহলে পুরো দাম আসবে।</p>}
            </div>
          </StepBox>

          <StepBox n={5} title="সব কাজের জন্য খরচ" hint="কাটিং, ভাঁজ, বাইন্ডিং… — কাগজ, প্লেট আর ছাপার রেট ধাপ 2-এর মেশিন থেকে আসে" className="text-sm">
            <CostLinesEditor addLabel="খরচ যোগ (কাটিং, ভাঁজ, বাইন্ডিং...)"
              ctx={{ pieces: copies, sheets: plan?.fullSheets ?? 0, w: num(s.pageW), h: num(s.pageH) }}
              lines={extras.map((e) => ({ ...e, label: e.name }))}
              onChange={(ls) => upd({ extras: ls.map(({ label, ...r }) => ({ ...r, name: label })) })} />
          </StepBox>

          <StepBox n={6} tone="price" title="পুরো বইয়ের শিট, কাটিং ও ছাপার সারাংশ" hint="কোন মেশিনে কী, কত প্লেট, কত কাগজ — সব এক জায়গায়" className="text-sm">
            <DetailedSummary title="পুরো বইয়ের শিট, কাটিং ও ছাপার সারাংশ"
              steps={(() => {
                const press = plan.lines.reduce((a, l) => a + l.pressSheets, 0);
                const styles = Array.from(new Set(plan.lines.map((l) => l.style ? formaStyleLabel(l.style) : "সামনে-পিছনে আলাদা প্লেট")));
                return [
                  `কাগজ আনা: বড় শিট ${formatIn(num(s.sheetW), unit)}×${formatIn(num(s.sheetH), unit)} ${u} — মোট ${int(plan.fullSheets)}টা (${(plan.fullSheets / REAM).toFixed(2)} রিম)`,
                  `কাটিং ও মেশিন: ${machineCosts.map((g) => `${g.name}-এ ${plan.lines.filter((l) => (l.machineId ?? "manual") === g.id).reduce((a, l) => a + l.count, 0)} ফর্মা`).join(" + ")} — মেশিনে ছাপার কাগজ ${int(press)}`,
                  `ছাপার ধরন: ${styles.join(" / ")}`,
                ];
              })()}
              stats={(() => {
                const press = plan.lines.reduce((a, l) => a + l.pressSheets, 0);
                const sp = num(s.spare ?? "");
                const byM = Array.from(plan.lines.reduce((m, l) => { const k = l.machineName || "মেশিন"; const g = m.get(k) ?? { name: k, press: 0, impr: 0 }; g.press += l.pressSheets; g.impr += l.realImpressions; m.set(k, g); return m; }, new Map<string, { name: string; press: number; impr: number }>()).values());
                return [
                  { label: "মোট বড় শিট কিনতে হবে", value: int(plan.fullSheets), sub: `${(plan.fullSheets / REAM).toFixed(2)} রিম` },
                  { label: "অতিরিক্ত বড় শিট (ওয়েস্টেজ)", value: int(sp * plan.formas), sub: sp ? `প্রতি ফর্মা ${int(sp)} × ${int(plan.formas)}` : "মেকরেডি/নষ্ট" },
                  { label: "মেশিনে ছাপার কাগজ", value: byM.map((g) => `${int(g.press)} ${g.name}-এ`).join(" · ") || int(press), sub: byM.length > 1 ? `মোট ${int(press)}` : undefined },
                  { label: "মেশিনে মোট ছাপা", value: byM.map((g) => g.press > 0 && g.impr === g.press * 2 ? `${int(g.press)} + ${int(g.press)} ${g.name}-এ (সামনে + পিছনে)` : `${int(g.impr)} ${g.name}-এ`).join(" · ") || passText(press, fin.impr), sub: `মোট ${int(fin.impr)}` },
                  { label: "মোট প্লেট", value: machineCosts.filter((g) => g.plates > 0).map((g) => `${int(g.plates)}টা ${g.name} প্লেট`).join(" + ") || int(fin.plates), sub: machineCosts.length > 1 ? `মোট ${int(fin.plates)}টা` : undefined },
                  { label: "মোট ফর্মা", value: Array.from(plan.lines.reduce((m, l) => { const k = `${l.size}|${l.machineName || "মেশিন"}`; m.set(k, (m.get(k) ?? 0) + l.count); return m; }, new Map<string, number>())).map(([k, c]) => { const [sz, mn] = k.split("|"); return `${sz} পৃষ্ঠার ${int(c)}টা ফর্মা ${mn}-এ`; }).join(" এবং "), sub: `মোট ${int(plan.formas)}টা ফর্মা` },
                ];
              })()}
              prices={(() => {
                const ctx = { pieces: copies, sheets: plan?.fullSheets ?? 0, w: num(s.pageW), h: num(s.pageH) };
                const ex = extras.map((e) => ({ label: e.name || "অন্যান্য খরচ", amount: costLineAmount(e, ctx) }));
                const known = plan.paper + fin.plateCost + fin.printCost + ex.reduce((a, b) => a + b.amount, 0);
                const rest = Math.round((fin.total - known) * 100) / 100;
                return [{ label: num(s.spare ?? "") > 0 ? `কাগজ (মোট ওয়েস্টেজ ${int(num(s.spare ?? "") * plan.formas)} বড় শিট যুক্ত)` : "কাগজ", amount: plan.paper }, { label: "প্লেট", amount: fin.plateCost }, { label: "ছাপা", amount: fin.printCost }, ...ex,
                  ...(Math.abs(rest) > 0.01 ? [{ label: "অন্যান্য", amount: rest }] : [])];
              })()}
              total={fin.total}
              perPiece={copies > 0 ? Math.round((fin.total / copies) * 100) / 100 : undefined}
              machines={machineCosts.map((g) => {
                const ls = plan.lines.filter((l) => (l.machineId ?? "manual") === g.id);
                return { name: g.name, parts: ls.reduce((a, l) => a + l.count, 0), plates: g.plates, sheets: ls.reduce((a, l) => a + l.pressSheets, 0), plateCost: g.plateCost, printCost: g.printCost };
              })}
              parts={(() => { let start = 1; return plan.lines.map((l) => {
                const from = start, to = start + l.count - 1; start = to + 1;
                const rows = fin.rows.filter((r) => r.no >= from && r.no <= to);
                return {
                  title: `ফর্মা ${from}${to > from ? `–${to}` : ""} · ${l.size} পৃষ্ঠার ফর্মা × ${l.count} · ${l.machineName || "মেশিন"}${l.machineW ? ` (${l.machineW}×${l.machineH})` : ""}`,
                  lines: [
                    `বড় শিট ${formatIn(num(s.sheetW), unit)}×${formatIn(num(s.sheetH), unit)} ${u} → ${pieceCutText(l.piece, bn, unit)}`,
                    `প্রতিটা বড় শিট থেকে ${l.piece.parts}টা কাগজ কাটা যায় · মেশিনে যাওয়া কাগজের মাপ ${formatIn(l.piece.pieceW, unit)}×${formatIn(l.piece.pieceH, unit)} ${u}`,
                    `মোট বড় শিট কিনতে হবে ${int(l.fullSheets)} · মেশিনে ছাপার কাগজ ${int(l.pressSheets)}`,
                    `মেশিনে মোট ছাপা ${l.pressSheets > 0 && l.realImpressions === l.pressSheets * 2 ? `(${int(l.pressSheets)} + ${int(l.pressSheets)}) = ` : ""}${int(l.realImpressions)} (সামনে + পিছনে)`,
                    `প্লেট ${int(rows.reduce((a, r) => a + r.plates, 0))}টা · প্লেট ${taka(rows.reduce((a, r) => a + r.plateCost, 0))} · ছাপা ${taka(rows.reduce((a, r) => a + r.printCost, 0))}`,
                    `কাগজের দাম ${taka(l.paper)}`,
                    ...(l.style ? [`ছাপার ধরন: ${formaStyleLabel(l.style)}`] : []),
                  ],
                };
              }); })()}
              note={plan.lines.some((l) => l.piece.trimmed) ? trimPaperNote(bn) : undefined}
              totals={[
                { label: "মোট ফর্মা", value: int(plan.formas) },
                { label: "মোট প্লেট", value: int(fin.plates) },
                { label: "মেশিনে মোট ছাপা", value: int(fin.impr) },
                { label: "মোট বড় শিট কিনতে হবে", value: `${int(plan.fullSheets)} (${(plan.fullSheets / REAM).toFixed(2)} রিম)` },
                { label: "কাগজ", value: taka(plan.paper) },
                { label: "প্লেট", value: taka(fin.plateCost) },
                { label: "ছাপা", value: taka(fin.printCost) },
                ...(Math.abs(fin.total - plan.paper - fin.plateCost - fin.printCost) > 0.01 ? [{ label: "অন্যান্য খরচ (ধাপ 5)", value: taka(Math.round((fin.total - plan.paper - fin.plateCost - fin.printCost) * 100) / 100) }] : []),
                { label: "মোট", value: taka(fin.total), strong: true },
              ]} />

            <div className="flex flex-wrap items-end justify-between gap-2 rounded-lg bg-primary/10 p-3">
              <div><div className="text-xs">ভিতরের পৃষ্ঠার মোট</div><div className="text-2xl font-bold tabular-nums">{taka(fin.total)}{plan.lines.some((l) => !l.plateRate || !l.printRate) && <span className="ml-2 rounded bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive">রেট বাকি — দাম অসম্পূর্ণ</span>}</div></div>
            </div>
          </StepBox>
        </>
      )}
    </div>
  );
}

const Stat = ({ t, v, sub }: { t: string; v: string; sub?: string }) => (
  <div className="rounded-lg border border-border p-2">
    <div className="text-[11px] text-muted-foreground">{t}</div>
    <div className="font-bold tabular-nums">{v}</div>
    {sub && <div className="text-[11px] text-muted-foreground">{sub}</div>}
  </div>
);

export default function Magazine({ jobName, onJobNameChange, embedded = false }: { jobName?: string; onJobNameChange?: (v: string) => void; embedded?: boolean } = {}) {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const { unit } = useUnit();
  const ms = useMachines();
  const [st, setSt] = useState<{ name: string; copies: string; segs: Seg[]; profitPct?: string; extraPct?: string }>(() => {
    try {
      const p = JSON.parse(localStorage.getItem(KEY) || "null");
      if (p?.segs?.length) return p;
    } catch { /* ignore */ }
    return { name: "", copies: "", segs: [{ ...newInner(), name: "ভিতরের পৃষ্ঠা" }] };
  });
  const [active, setActive] = useState(st.segs[0]?.id ?? "");
  const rough = useRoughParts(localStorage.getItem("job-orders-v1") ? JSON.parse(localStorage.getItem("job-orders-v1") || "{}").activeId || "current" : "current", "magazine");
  const [saveId, setSaveId] = useState<string | undefined>();
  const [saves, setSaves] = useState<MagSave[] | null>(null);
  // opened from the "সেভ করা কাজ" page
  useEffect(() => {
    const raw = sessionStorage.getItem("pf-open-mag");
    if (!raw) return;
    sessionStorage.removeItem("pf-open-mag");
    try {
      const o = JSON.parse(raw) as { id: string; data: { name?: string; copies?: string; segs?: Seg[]; profitPct?: string; extraPct?: string } };
      const d = o.data;
      if (!d?.segs?.length) return;
      setSt({ name: d.name || "", copies: d.copies || "", segs: d.segs, profitPct: d.profitPct, extraPct: d.extraPct });
      onJobNameChange?.(d.name || "");
      setSaveId(o.id); setActive(d.segs[0].id);
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // opened from AI Smart Estimator
  useEffect(() => {
    const b = consumeAiMagazineBridge();
    if (!b) return;
    const inner: Inner = {
      ...newInner(),
      name: "ভিতরের পৃষ্ঠা",
      pages: b.pages,
      pageW: b.pageW,
      pageH: b.pageH,
      front: b.front,
      back: b.back,
    };
    setSt({ name: b.jobName, copies: b.copies, segs: [inner] });
    onJobNameChange?.(b.jobName);
    setSaveId(undefined);
    setActive(inner.id);
    toast.success("Magazine details filled from AI — pick paper & machine");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(st)); }, [st]);
  const copies = num(st.copies);
  const bookName = embedded ? (jobName ?? "") : st.name;
  const magName = usePdfName(joinName(bookName || "Magazine", st.copies ? `${st.copies} copy` : "", todayTag()));
  const setCopies = (v: string) => setSt((p) => {
    const clean = v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[^\d]/g, "");
    return { ...p, copies: clean, segs: p.segs.map((s) => s.type === "job" && (s.seg.qty === "" || s.seg.qty === p.copies) ? { ...s, seg: { ...s.seg, qty: clean } } : s) };
  });

  const costs = useMemo(() => st.segs.map((s) =>
    s.type === "inner" ? { cost: innerCost(s, copies), r: null } : (() => { const r = computeSegment(s.seg); return { cost: r.cost, r }; })()
  ), [st.segs, copies, ms]);
  const grand = costs.reduce((a, c) => a + (c.cost?.grandTotal ?? 0), 0);
  const { requireAccount } = useRequireAccount();

  const doSave = async (status: "draft" | "final") => {
    if (!(await requireAccount())) return;
    try {
      const id = await saveMag({ id: saveId, name: bookName, data: { ...st, name: bookName }, grandTotal: grand, status });
      setSaveId(id);
      toast.success(status === "final" ? "ফাইনাল সেভ হয়েছে" : "ড্রাফট সেভ হয়েছে");
      if (saves) setSaves(await listMag());
    } catch { toast.error("সেভ হয়নি — আবার চেষ্টা করুন"); }
  };
  const openList = async () => {
    if (!(await requireAccount())) return;
    try { setSaves(await listMag()); } catch { toast.error("তালিকা আনা যায়নি"); }
  };

  const idx = Math.max(0, st.segs.findIndex((s) => s.id === active));
  const cur = st.segs[idx];
  const setSegs = (f: (s: Seg[]) => Seg[]) => setSt((p) => ({ ...p, segs: f(p.segs) }));
  const updCur = (fn: (s: Seg) => Seg) => setSegs((ss) => ss.map((s) => (s.id === cur.id ? fn(s) : s)));

  const add = (kind: "inner" | "cover" | "material" | "cost") => {
    let s: Seg;
    if (kind === "inner") {
      const base = [...st.segs].reverse().find((x) => x.type === "inner") as Inner | undefined;
      s = newInner(base);
    } else {
      const seg = newSegment(kind === "cover" ? "কভার" : kind === "material" ? "প্রিন্টিং ছাড়া কাগজ/মাল কাটিং এর হিসাব (বক্স, কার্টন, ফোম ইত্যাদির জন্য)" : "বাড়তি খরচ", undefined, kind === "cover" ? "print" : kind, false);
      seg.qty = st.copies;
      s = { id: seg.id, type: "job", seg };
    }
    setSegs((ss) => [...ss, s]); setActive(s.id);
  };
  const dup = () => {
    const id = newId();
    const s: Seg = cur.type === "inner" ? { ...cur, id } : { id, type: "job", seg: { ...cur.seg, id } };
    setSegs((ss) => [...ss, s]); setActive(id);
  };
  const del = (id: string) => {
    if (st.segs.length <= 1) return toast.info("অন্তত একটি সেগমেন্ট থাকতে হবে");
    setSegs((ss) => ss.filter((s) => s.id !== id));
    if (id === active) setActive(st.segs.find((s) => s.id !== id)!.id);
  };
  const label = (s: Seg) => s.type === "inner" ? (s.name || "ভিতরের পৃষ্ঠা") : (s.seg.name || (s.seg.kind === "material" ? "প্রিন্টিং ছাড়া কাগজ/মাল কাটিং এর হিসাব (বক্স, কার্টন, ফোম ইত্যাদির জন্য)" : s.seg.kind === "cost" ? "বাড়তি খরচ" : "কভার"));

  async function buildDoc() {
    const u = UNIT_LABEL_SHORT[unit];
    const segs: JobPdfSegment[] = st.segs.map((s, k) => {
      const cost = costs[k].cost!;
      if (s.type === "inner") {
        const { plan, i: mi } = innerCalc(s, copies);
        const fin = innerFinal(s, copies);
        const piece = plan?.lines[0]?.piece;
        const texts: string[] = [];
        texts.push(bn
          ? `মোট পৃষ্ঠা: ${roundPages(num(s.pages))} · কপি: ${int(copies)} · পৃষ্ঠার মাপ: ${formatIn(num(s.pageW), unit)}×${formatIn(num(s.pageH), unit)} ${u} · ফুল শিট: ${formatIn(num(s.sheetW), unit)}×${formatIn(num(s.sheetH), unit)} ${u}`
          : `Total pages: ${roundPages(num(s.pages))} | Copies: ${int(copies)} | Page size: ${formatIn(num(s.pageW), unit)} x ${formatIn(num(s.pageH), unit)} ${u} | Full sheet: ${formatIn(num(s.sheetW), unit)} x ${formatIn(num(s.sheetH), unit)} ${u}`);
        if (plan) {
          texts.push(bn
            ? `বাছাই ফর্মা: ${plan.label} · মোট প্লেট: ${int(fin.plates)} · প্রেস শিট: ${int(plan.pressSheets)} · মোট ছাপ: ${int(fin.impr)} · ফুল শিট কিনতে হবে: ${int(plan.fullSheets)} (${plan.reams.toFixed(2)} রিম)`
            : `Selected signature plan: ${plan.label} | Plates: ${int(fin.plates)} | Press sheets: ${int(plan.pressSheets)} | Impressions: ${int(fin.impr)} | Full sheets: ${int(plan.fullSheets)} (${plan.reams.toFixed(2)} reams)`);
          plan.lines.forEach((l) => {
            const ls = l.style ?? s.formaStyle ?? "back-to-back";
            const mName = l.machineName ? `${l.machineName} (${formatIn(l.machineW, unit)}×${formatIn(l.machineH, unit)} ${u})` : `${formatIn(l.machineW, unit)}×${formatIn(l.machineH, unit)} ${u}`;
            const methodText = ls === "b2b-16"
              ? (bn ? "Work-and-Tumble (2-Gripper, একই প্লেট, উপর-নিচে উল্টে)" : "Work-and-Tumble (2-Gripper, same plate, top-to-bottom flip)")
              : ls === "b2b-8"
                ? (bn ? "Work-and-Turn (একই প্লেট, বাম-ডানে উল্টে, একই গ্রিপার)" : "Work-and-Turn (same plate, side-to-side flip, same gripper)")
                : (bn ? "Sheetwise (সামনে ও পিছনে আলাদা প্লেট)" : "Sheetwise (separate front & back plates)");
            texts.push(bn
              ? `• ${l.size} পৃষ্ঠার ফর্মা × ${l.count} · মেশিন: ${mName} · কাটিং: ${pieceCutText(l.piece, true, unit)} · ${methodText} · ফুল শিট ${int(l.fullSheets)}`
              : `• ${l.size}-page signature x ${l.count} | Press: ${mName} | Cut: ${pieceCutText(l.piece, false, unit)} | ${methodText} | Full sheets: ${int(l.fullSheets)}`);
          });
          if (plan.lines.some((l) => l.piece.trimmed)) texts.push(trimPaperNote(bn));
        }
        return {
          name: label(s), qty: copies, prodW: num(s.pageW), prodH: num(s.pageH), sheetW: num(s.sheetW), sheetH: num(s.sheetH),
          sheetPrice: num(s.sheetPrice), machineW: mi.machineW, machineH: mi.machineH,
          pieceW: piece?.pieceW ?? 0, pieceH: piece?.pieceH ?? 0, parts: piece?.parts ?? 1, cutsX: piece?.cutsX ?? 1, cutsY: piece?.cutsY ?? 1,
          upsPerPiece: plan ? plan.size / 2 : 0, upsPerSheet: 0, cost, kind: "print" as SegmentKind,
          draw: (doc, x, y, w) => {
            let yy = y + 12;
            texts.forEach((t) => { const ls = splitText(doc, txPdf(t), w, { size: 9 }); ls.forEach((ln, idx2) => drawText(doc, ln, x, yy + idx2 * 12, { size: 9, color: [24, 24, 34] })); yy += ls.length * 12 + 4; });
            return yy - y;
          },
          drawH: 20 + texts.length * 28,
        };
      }
      const r = costs[k].r!; const p = r.picked; const g = s.seg;
      return {
        name: label(s), qty: num(g.qty), prodW: num(g.prodW), prodH: num(g.prodH), sheetW: num(g.sheetW), sheetH: num(g.sheetH),
        sheetPrice: num(g.sheetPrice), machineW: num(g.machineW), machineH: num(g.machineH),
        pieceW: p?.pieceW ?? 0, pieceH: p?.pieceH ?? 0, parts: p?.parts ?? 1, cutsX: p?.cutsX ?? 1, cutsY: p?.cutsY ?? 1,
        upsPerPiece: p?.upsPerPiece ?? 0, upsPerSheet: p?.upsPerSheet ?? 0, cost, kind: (g.kind ?? "print") as SegmentKind,
      };
    }).filter((x) => x.cost);
    return buildJobPDF({ bn, jobName: bookName || (bn ? "ম্যাগাজিন / বই" : "Magazine / Book"), copies, segments: segs, profitPct: st.profitPct, extraPct: st.extraPct });
  }

  async function pdf() {
    try {
      const doc = await buildDoc();
      doc.save(magName.fileName);
    } catch { toast.error("PDF বানানো গেল না"); }
  }

  async function pdfPreview() {
    try {
      const doc = await buildDoc();
      const w = window.open(String(doc.output("bloburl")), "_blank");
      if (!w) { doc.save(magName.fileName); toast.info("নতুন ট্যাব খুলেনি, তাই PDF নেমে গেছে"); }
    } catch { toast.error("PDF বানানো গেল না"); }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
        <h1 className="text-2xl font-bold">ম্যাগাজিন / বই</h1>
        <p className="text-sm text-muted-foreground">পৃষ্ঠা দিন → মেশিন আর ফর্মা বাছুন → দাম পান</p>
        </div>
        <div className="flex items-center gap-2">
          <UnitToggle />
          {!embedded && <ResetButton keys={[KEY]} />}
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border-[3px] border-foreground/35 bg-card shadow-[0_2px_6px_hsl(var(--foreground)/0.08)]">
        <div className="border-b-2 border-foreground/20 bg-primary/10 px-4 py-3">
          <h2 className="text-lg font-bold">এই বইয়ের অংশগুলো</h2>
          <p className="text-sm text-muted-foreground">যে অংশ খুলতে চান তাতে চাপুন</p>
        </div>
        <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
          {st.segs.map((s, k) => {
            const on = s.id === cur.id && !rough.activeId;
            const name = label(s);
            return (
              <div key={s.id} className="relative min-w-0">
                <Button type="button" variant="ghost" onClick={() => { rough.close(); setActive(s.id); }} aria-current={on ? "true" : undefined}
                  className={`flex h-full min-h-24 w-full flex-col items-start justify-start gap-1 whitespace-normal rounded-xl border-[3px] px-3 py-3 pr-9 text-left ${on ? "border-primary bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground" : "border-foreground/30 bg-card text-foreground hover:border-primary hover:bg-primary/5"}`}>
                  <span className={`text-xs font-semibold ${on ? "text-primary-foreground/85" : "text-muted-foreground"}`}>অংশ {k + 1}</span>
                  <span className="w-full break-words text-base font-bold leading-snug">{name}</span>
                  <span className={`text-sm font-semibold tabular-nums ${on ? "text-primary-foreground" : "text-muted-foreground"}`}>{taka(costs[k].cost?.grandTotal ?? 0)}</span>
                  {on && <span className="mt-1 rounded-full bg-primary-foreground px-2 py-0.5 text-xs font-bold text-primary">খোলা আছে</span>}
                </Button>
                {st.segs.length > 1 && (
                  <Button type="button" size="icon" variant="ghost" onClick={() => del(s.id)} aria-label={`${name} মুছুন`} title="অংশ মুছুন"
                    className={`absolute right-2 top-2 h-7 w-7 rounded-full border-2 ${on ? "border-primary-foreground/40 text-primary-foreground hover:text-primary-foreground" : "border-foreground/20 bg-card text-muted-foreground hover:text-destructive"}`}><X className="h-4 w-4" /></Button>
                )}
              </div>
            );
          })}
          {rough.tabs}
        </div>
        <div className="border-t-2 border-dashed border-foreground/20 bg-muted/40 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold">নতুন অংশ যোগ করুন</h3>
            <Button type="button" variant="outline" onClick={dup} className="h-auto min-h-10 whitespace-normal border-2 border-foreground/30"><Copy className="h-4 w-4" /> খোলা অংশটা কপি করুন</Button>
          </div>
           <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {([
              ["inner", "ভিতরের পৃষ্ঠা", "বইয়ের ভেতরের পাতা"],
              ["cover", "কভার", "বইয়ের বাইরের মলাট"],
               ["material", "প্রিন্টিং ছাড়া কাগজ/মাল কাটিং এর হিসাব (বক্স, কার্টন, ফোম ইত্যাদির জন্য)", "শিটে কত পিস কাটবে ও কাগজ/মালের দাম"],
               ["cost", "বাড়তি খরচ", "বাঁধাই ও অন্য খরচ"],
            ] as const).map(([kind, name, hint]) => (
              <Button key={kind} type="button" variant="outline" onClick={() => add(kind)}
                className="flex h-auto min-h-20 items-center justify-start gap-3 whitespace-normal rounded-xl border-2 border-dashed border-foreground/40 bg-card px-3 py-3 text-left hover:border-primary hover:bg-primary/5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><Plus className="h-6 w-6" /></span>
                <span className="min-w-0"><span className="block font-bold text-foreground">{name}</span><span className="block text-xs text-muted-foreground">{hint}</span></span>
              </Button>
            ))}
            {rough.addButton}
          </div>
        </div>
      </section>

      {rough.editor}
      {!rough.activeId && (cur.type === "inner" ? (
        <InnerSegment s={cur} copies={copies} onCopies={setCopies} upd={(p) => updCur((s) => ({ ...(s as Inner), ...p }))} />
      ) : (cur.seg.kind ?? "print") === "print" ? (
        <JobSegment s={cur.seg} r={costs[idx].r!} bn upd={(p) => updCur((s) => ({ ...s, seg: { ...(s as { seg: SegmentState }).seg, ...p } }) as Seg)} />
      ) : (
        <SimpleSegment s={cur.seg} r={costs[idx].r!} bn upd={(p) => updCur((s) => ({ ...s, seg: { ...(s as { seg: SegmentState }).seg, ...p } }) as Seg)} />
      ))}

      <section className="overflow-hidden rounded-2xl border-2 border-primary/50 bg-card shadow-[0_1px_3px_hsl(var(--foreground)/0.05)]">
        <div className="border-b-2 border-primary/30 bg-primary/10 px-4 py-3"><h2 className="text-lg font-bold">সব মিলিয়ে</h2></div>
        <div className="space-y-2 p-4">
        {st.segs.map((s, k) => (
          <div key={s.id} className="flex justify-between text-sm"><span>{label(s)}</span><span className="tabular-nums">{taka(costs[k].cost?.grandTotal ?? 0)}</span></div>
        ))}
        <div className="flex justify-between border-t-2 border-border pt-2 text-lg font-extrabold"><span>মোট</span><span className="tabular-nums text-primary">{taka(grand)}</span></div>
        <PriceRow label="লাভ" unit="% (খরচের উপর)" value={st.profitPct ?? ""} onChange={(v) => setSt((p) => ({ ...p, profitPct: v }))} />
        <PriceRow label="ভ্যাট / বাড়তি %" unit="লাভের পরের দামের উপর" value={st.extraPct ?? ""} onChange={(v) => setSt((p) => ({ ...p, extraPct: v }))} />
        {(num(st.profitPct ?? "") !== 0 || num(st.extraPct ?? "") !== 0) && <div className="flex justify-between border-t border-border pt-2 font-bold"><span>বিক্রি দাম</span><span>{taka(sellingPrice(grand, st.profitPct, st.extraPct))}</span></div>}
        <PerPieceAsk total={sellingPrice(grand, st.profitPct, st.extraPct)} label="প্রতি কপি" />
        <QtyCompare baseQty={copies} profit={st.profitPct} extra={st.extraPct} costAt={(q) => st.segs.reduce((a, s) => {
          const r = s.type === "inner" ? innerCost(s, q)
            : computeSegment(s.seg.qty === st.copies || !copies ? { ...s.seg, qty: String(q) } : { ...s.seg, qty: String(Math.round(num(s.seg.qty) * q / copies)) }).cost;
          return { total: a.total + (r?.grandTotal ?? 0), extras: a.extras + (r?.extrasTotal ?? 0) + (r?.chargesTotal ?? 0) };
        }, { total: 0, extras: 0 })} />
        <div className="mt-2 flex flex-wrap gap-2">
          <button onClick={() => doSave("draft")} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:bg-muted">
            <Save className="h-4 w-4" /> ড্রাফট সেভ
          </button>
          <button onClick={() => doSave("final")} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:bg-muted">
            <Save className="h-4 w-4" /> ফাইনাল সেভ
          </button>
          {magName.field}
          <button onClick={pdf} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">
            <Download className="h-4 w-4" /> PDF ডাউনলোড
          </button>
        </div>
        </div>
      </section>

      {saves && (
        <section className="rounded-xl border-2 border-border p-4">
          <div className="flex justify-between mb-2"><h2 className="font-semibold">সেভ করা হিসাব</h2><button className="text-sm text-muted-foreground" onClick={() => setSaves(null)}>বন্ধ</button></div>
          {saves.length === 0 ? <p className="text-sm text-muted-foreground">এখনো কিছু সেভ হয়নি</p> : (
            <div className="divide-y divide-border">
              {saves.map((sv) => (
                <div key={sv.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <div>
                    <b>{sv.name || "নামহীন"}</b>
                    <div className="text-xs text-muted-foreground">{new Date(sv.updatedAt).toLocaleString("en-GB")} · {sv.createdByEmail} · <span className={sv.status === "final" ? "text-primary font-semibold" : ""}>{sv.status === "final" ? "ফাইনাল" : "ড্রাফট"}</span></div>
                  </div>
                  <div className="flex items-center gap-2">
                    <b className="tabular-nums">{taka(sv.grandTotal)}</b>
                    <button className="rounded-md border border-border px-2 py-1 text-xs hover:bg-muted" onClick={() => {
                      const d = sv.data as { name?: string; copies?: string; segs?: Seg[]; profitPct?: string; extraPct?: string } | null;
                      if (!d?.segs?.length) return toast.error("এই সেভে হিসাব পাওয়া যায়নি");
                      setSt({ name: d.name || "", copies: d.copies || "", segs: d.segs, profitPct: d.profitPct, extraPct: d.extraPct });
                      if (embedded) onJobNameChange?.(d.name || "");
                      setSaveId(sv.id); setActive(d.segs[0].id); window.scrollTo({ top: 0 });
                    }}>খুলুন</button>
                    <button className="text-muted-foreground hover:text-destructive" onClick={async () => {
                      if (!confirm("মুছে ফেলবেন?")) return;
                      try { await deleteMag(sv.id); setSaves(saves.filter((x) => x.id !== sv.id)); } catch { toast.error("মুছা যায়নি"); }
                    }}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
