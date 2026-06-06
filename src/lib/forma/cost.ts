// Stage 4 — Forma costing from v2 settings.
import type { AppSettingsV2, Machine, PaperRow } from "@/lib/settings/v2/types";
import { paperPricePerSheet, findPaper } from "@/lib/settings/v2/lookup";
import { pickMachineForSheet } from "@/lib/job/v2Adapter";

export type FormaCostInput = {
  qty: number;             // total copies (books)
  signatures: number;      // sheets per copy (from forma calc)
  paperId: string;         // PaperRow.id
  sheetWIn: number;        // press sheet inches
  sheetHIn: number;
  colorsFront: 1 | 2 | 4;
  colorsBack: 1 | 2 | 4;
  bothSides: boolean;      // true = print front + back
  lamination?: "none" | "matte" | "gloss";
  machineOverrideId?: string;
  profitPct?: number;
  vatPct?: number;
};

export type FormaCostBreakdown = {
  sheetsNeeded: number;
  paper: number;
  plate: number;
  impression: number;
  cutting: number;
  lamination: number;
  carrying: number;
  subtotal: number;
  profit: number;
  vat: number;
  grandTotal: number;
  perCopy: number;
  machine: Machine | null;
  paperRow: PaperRow | null;
  warnings: string[];
};

export function calcFormaCost(s: AppSettingsV2, input: FormaCostInput): FormaCostBreakdown {
  const warnings: string[] = [];
  const paperRow = findPaper(s.papers, input.paperId) ?? null;
  if (!paperRow) warnings.push("Paper not found in settings.");

  const wastageMul = 1 + (s.misc.runWastagePct || 0);
  const sheetsNeeded =
    Math.ceil(input.qty * input.signatures * wastageMul) + s.misc.makereadyWastage;

  const paper = paperRow ? sheetsNeeded * paperPricePerSheet(paperRow, input.sheetWIn, input.sheetHIn) : 0;

  const machinePick = pickMachineForSheet(s.machines, input.sheetWIn, input.sheetHIn);
  const override = input.machineOverrideId
    ? s.machines.find((m) => m.id === input.machineOverrideId)
    : undefined;
  const machine = override ?? machinePick.picked ?? s.machines[s.machines.length - 1];
  if (!machinePick.picked) warnings.push("Sheet larger than every machine — overflow shown.");

  const sides = input.bothSides ? 2 : 1;
  const plates = input.colorsFront + (input.bothSides ? input.colorsBack : 0);
  const plate = plates * machine.platePrice;

  const impressions = sheetsNeeded * sides;
  const impressionRaw = (impressions / 1000) * machine.per1000Impression;
  const impression = Math.max(impressionRaw, machine.minRunCharge);

  const cuts = Math.max(2, Math.ceil(sheetsNeeded / 100) + 2);
  const cutting = cuts * s.misc.cuttingPerCut;

  const sheetSqft = (input.sheetWIn * input.sheetHIn) / 144;
  let lamination = 0;
  if (input.lamination === "matte") lamination = sheetSqft * sheetsNeeded * s.misc.laminationMattePerSqft;
  else if (input.lamination === "gloss") lamination = sheetSqft * sheetsNeeded * s.misc.laminationGlossPerSqft;

  const carrying = s.misc.carrying || 0;

  const subtotal = paper + plate + impression + cutting + lamination + carrying;
  const profitPct = input.profitPct ?? s.misc.defaultProfitPct;
  const vatPct = input.vatPct ?? s.misc.defaultVatPct;
  const profit = subtotal * (profitPct / 100);
  const vat = (subtotal + profit) * (vatPct / 100);
  const grandTotal = subtotal + profit + vat;
  const perCopy = input.qty > 0 ? grandTotal / input.qty : 0;

  return {
    sheetsNeeded, paper, plate, impression, cutting, lamination, carrying,
    subtotal, profit, vat, grandTotal, perCopy,
    machine, paperRow, warnings,
  };
}
