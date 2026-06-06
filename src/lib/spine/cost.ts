// Stage 4 — Spine costing from v2 settings.
import type { AppSettingsV2, Machine, PaperRow } from "@/lib/settings/v2/types";
import { paperPricePerSheet, findPaper } from "@/lib/settings/v2/lookup";
import { pickMachineForSheet } from "@/lib/job/v2Adapter";

export type Binding = "perfect" | "saddle" | "hardcover";

export type SpineCostInput = {
  pages: number;            // inner page count
  qty: number;              // number of books
  trimWIn: number;          // single cover width (inches)
  trimHIn: number;          // cover height (inches)
  innerPaperId: string;     // PaperRow.id
  innerSheetWIn: number;
  innerSheetHIn: number;
  coverPaperId: string;     // PaperRow.id for cover
  innerColors: 1 | 2 | 4;
  innerSides: 1 | 2;
  coverColors: 1 | 2 | 4;
  coverSides: 1 | 2;
  binding: Binding;
  lamination?: "none" | "matte" | "gloss";
  machineOverrideId?: string;
  profitPct?: number;
  vatPct?: number;
};

export type SpineCostBreakdown = {
  innerSheets: number;
  coverSheets: number;
  paperInner: number;
  paperCover: number;
  plate: number;
  impression: number;
  binding: number;
  lamination: number;
  cutting: number;
  carrying: number;
  subtotal: number;
  profit: number;
  vat: number;
  grandTotal: number;
  perCopy: number;
  machine: Machine | null;
  innerPaper: PaperRow | null;
  coverPaper: PaperRow | null;
  warnings: string[];
};

const BINDING_RATE_PER_COPY: Record<Binding, number> = {
  perfect: 8,
  saddle: 2,
  hardcover: 45,
};

export function calcSpineCost(s: AppSettingsV2, input: SpineCostInput): SpineCostBreakdown {
  const warnings: string[] = [];
  const innerPaper = findPaper(s.papers, input.innerPaperId) ?? null;
  const coverPaper = findPaper(s.papers, input.coverPaperId) ?? null;
  if (!innerPaper) warnings.push("Inner paper not found in settings.");
  if (!coverPaper) warnings.push("Cover paper not found in settings.");

  // 4 inner pages per sheet (front+back, 2-up)
  const sheetsPerCopy = Math.max(1, Math.ceil(input.pages / 4));
  const wastageMul = 1 + (s.misc.runWastagePct || 0);
  const innerSheets =
    Math.ceil(sheetsPerCopy * input.qty * wastageMul) + s.misc.makereadyWastage;
  const coverSheets = Math.ceil(input.qty * wastageMul) + s.misc.makereadyWastage;

  const paperInner = innerPaper
    ? innerSheets * paperPricePerSheet(innerPaper, input.innerSheetWIn, input.innerSheetHIn)
    : 0;
  // Cover folded sheet = 2*trimW + spine ≈ 2*trimW (ignore spine width here, cosmetic)
  const coverSheetW = 2 * input.trimWIn + 0.5;
  const coverSheetH = input.trimHIn + 0.5;
  const paperCover = coverPaper
    ? coverSheets * paperPricePerSheet(coverPaper, coverSheetW, coverSheetH)
    : 0;

  // Machine pick — base on inner sheet by default (bigger of the two)
  const sheetWForMachine = Math.max(input.innerSheetWIn, coverSheetW);
  const sheetHForMachine = Math.max(input.innerSheetHIn, coverSheetH);
  const machinePick = pickMachineForSheet(s.machines, sheetWForMachine, sheetHForMachine);
  const override = input.machineOverrideId
    ? s.machines.find((m) => m.id === input.machineOverrideId)
    : undefined;
  const machine = override ?? machinePick.picked ?? s.machines[0];

  const innerPlates = input.innerColors * input.innerSides;
  const coverPlates = input.coverColors * input.coverSides;
  const plate = (innerPlates + coverPlates) * machine.platePrice;

  const innerImpressions = innerSheets * input.innerSides;
  const coverImpressions = coverSheets * input.coverSides;
  const impressionRaw = ((innerImpressions + coverImpressions) / 1000) * machine.per1000Impression;
  const impression = Math.max(impressionRaw, machine.minRunCharge);

  const binding = input.qty * BINDING_RATE_PER_COPY[input.binding];

  // Cover lamination: cover area sqft × qty × rate
  const coverSqftPerCopy = (coverSheetW * coverSheetH) / 144;
  let lamination = 0;
  if (input.lamination === "matte") lamination = coverSqftPerCopy * input.qty * s.misc.laminationMattePerSqft;
  else if (input.lamination === "gloss") lamination = coverSqftPerCopy * input.qty * s.misc.laminationGlossPerSqft;

  const cuts = Math.max(2, Math.ceil(innerSheets / 100) + 2);
  const cutting = cuts * s.misc.cuttingPerCut;
  const carrying = s.misc.carrying || 0;

  const subtotal = paperInner + paperCover + plate + impression + binding + lamination + cutting + carrying;
  const profitPct = input.profitPct ?? s.misc.defaultProfitPct;
  const vatPct = input.vatPct ?? s.misc.defaultVatPct;
  const profit = subtotal * (profitPct / 100);
  const vat = (subtotal + profit) * (vatPct / 100);
  const grandTotal = subtotal + profit + vat;
  const perCopy = input.qty > 0 ? grandTotal / input.qty : 0;

  return {
    innerSheets, coverSheets,
    paperInner, paperCover, plate, impression, binding, lamination, cutting, carrying,
    subtotal, profit, vat, grandTotal, perCopy,
    machine, innerPaper, coverPaper, warnings,
  };
}
