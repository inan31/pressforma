// Back-to-Back (Work & Turn) printing brain.
// Press-floor reality:
//   • Sheetwise (normal):
//       - 2 plates per color (front plate + back plate)
//       - finished pieces / sheet = pagesPerSide (e.g. 4 half-A4 on GTO)
//       - 2 print passes (one with each plate)
//   • Work & Turn (same plate, flip along long edge):
//       - 1 plate per color (front + back imposition combined on one plate)
//       - finished pieces / sheet = pagesPerSide / 2  (sheet is cut in two halves)
//       - 2 print passes (flip and run same plate again)
//   • Work & Tumble (same plate, flip along short edge):
//       - identical math to W&T, different mirror axis (grip edge changes — risky)
//
// Result: W&T saves plates, costs 2× the paper. It wins when plate cost > extra paper cost
// (small-to-mid runs of leaflet/flyer type work). The function returns both modes so the UI
// can show savings and recommend.

import type { Machine } from "@/lib/settings/v2/types";
import { IMPRESSION_MIN_SHEETS } from "@/lib/forma/pressLogic";

export type B2BMode = "sheetwise" | "work-and-turn" | "work-and-tumble";

export type B2BInput = {
  pieceWIn: number;
  pieceHIn: number;
  qty: number;
  colors: 1 | 2 | 4;       // colors per side (1=K, 4=CMYK)
  machine: Machine;
  paperPricePerSheet: number;
  mode: B2BMode;
  runWastagePct: number;
  makereadyPerPlate: number;
  cuttingPerCut: number;
  carrying: number;
  profitPct: number;
  vatPct: number;
  impressionMinSheets?: number;
  /** Optional override of finished pieces per sheet (gang layout override). */
  upOverride?: number;
};

export type B2BBreakdown = {
  mode: B2BMode;
  piecesPerSide: number;       // raw imposition fit
  finishedPerSheet: number;    // after considering W&T half-sheet rule
  plates: number;
  printPasses: number;
  realSheets: number;
  wastageSheets: number;
  makereadySheets: number;
  totalSheets: number;
  billedImpressions: number;
  paper: number;
  plate: number;
  impression: number;
  cutting: number;
  carrying: number;
  subtotal: number;
  profit: number;
  vat: number;
  grandTotal: number;
  perPiece: number;
  warnings: string[];
};

/** How many pieces fit on one side of the sheet (best of two orientations). */
export function piecesPerSide(machine: Pick<Machine, "maxWIn" | "maxHIn">, wIn: number, hIn: number): number {
  if (wIn <= 0 || hIn <= 0) return 0;
  const a = Math.floor(machine.maxWIn / wIn) * Math.floor(machine.maxHIn / hIn);
  const b = Math.floor(machine.maxWIn / hIn) * Math.floor(machine.maxHIn / wIn);
  return Math.max(a, b, 0);
}

export function calcB2BJob(input: B2BInput): B2BBreakdown {
  const warnings: string[] = [];
  const ppside = piecesPerSide(input.machine, input.pieceWIn, input.pieceHIn);
  if (ppside <= 0) warnings.push("পিস সাইজ এই মেশিনে fit হচ্ছে না।");

  const isWT = input.mode !== "sheetwise";
  // Sheetwise: pagesPerSide pieces per sheet.
  // W&T / Tumble: half the plate is front imposition + half is back; one sheet = ppside/2 finished pieces.
  const finishedPerSheet = input.upOverride && input.upOverride > 0
    ? input.upOverride
    : isWT
      ? Math.floor(ppside / 2)
      : ppside;

  if (isWT && ppside < 2) {
    warnings.push("Work & Turn এর জন্য কমপক্ষে ২ পিস per side দরকার (front + back same plate)।");
  }

  const platesPerColor = isWT ? 1 : 2;
  const plates = platesPerColor * input.colors;
  const printPasses = 2; // both modes pass twice

  const realSheets = finishedPerSheet > 0 ? Math.ceil(input.qty / finishedPerSheet) : 0;
  const wastageSheets = Math.ceil(realSheets * input.runWastagePct);
  const makereadySheets = plates * input.makereadyPerPlate;
  const totalSheets = realSheets + wastageSheets + makereadySheets;

  const minSheets = input.impressionMinSheets ?? IMPRESSION_MIN_SHEETS;
  const billedSheets = Math.max(realSheets, minSheets);
  // Each sheet gets `printPasses` impressions.
  const billedImpressions = billedSheets * printPasses;

  if (realSheets > 0 && realSheets < minSheets) {
    warnings.push(`শিট ${realSheets} < ${minSheets} — ইম্প্রেশন ${minSheets} শিটের রেটে চার্জ হবে।`);
  }

  const paper = totalSheets * input.paperPricePerSheet;
  const plate = plates * input.machine.platePrice;
  const impressionRaw = (billedImpressions / 1000) * input.machine.per1000Impression;
  const impression = Math.max(impressionRaw, printPasses * input.machine.minRunCharge);

  const cuts = Math.max(2, Math.ceil(totalSheets / 200) + 2);
  const cutting = cuts * input.cuttingPerCut;

  const subtotal = paper + plate + impression + cutting + input.carrying;
  const profit = subtotal * (input.profitPct / 100);
  const vat = (subtotal + profit) * (input.vatPct / 100);
  const grandTotal = subtotal + profit + vat;
  const perPiece = input.qty > 0 ? grandTotal / input.qty : 0;

  return {
    mode: input.mode,
    piecesPerSide: ppside,
    finishedPerSheet,
    plates,
    printPasses,
    realSheets,
    wastageSheets,
    makereadySheets,
    totalSheets,
    billedImpressions,
    paper,
    plate,
    impression,
    cutting,
    carrying: input.carrying,
    subtotal,
    profit,
    vat,
    grandTotal,
    perPiece,
    warnings,
  };
}

/** Recommend the cheapest machine for a back-to-back job in W&T mode. */
export function recommendMachineForB2B(
  machines: Machine[],
  baseInput: Omit<B2BInput, "machine" | "paperPricePerSheet"> & {
    paperPriceFn: (machine: Machine) => number;
  },
): { machine: Machine; result: B2BBreakdown } | null {
  const results = machines
    .map((m) => {
      const r = calcB2BJob({
        ...baseInput,
        machine: m,
        paperPricePerSheet: baseInput.paperPriceFn(m),
      });
      return { machine: m, result: r };
    })
    .filter((r) => r.result.finishedPerSheet > 0);
  if (results.length === 0) return null;
  return results.sort((a, b) => a.result.grandTotal - b.result.grandTotal)[0];
}
