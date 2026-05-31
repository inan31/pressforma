// Leftover-fill suggestion + simple cost compare (combo vs separate).
// Area-based approximation — designed to be readable for non-technical users.

import type { ComboJob, ComboResult } from "./index";
import { getPaperPrice, type Rates, type PaperKey } from "@/lib/brain/rates";

export type FillSuggestion = {
  job: ComboJob;
  fitsPerSheet: number; // approx ups in leftover area on one sheet
  totalFits: number; // × totalSheets
  coverageOfQty: number; // 0..1, how much of candidate qty leftover covers
};

/** Approximate how many of `candidate` could fit in the leftover area
 *  of each printed sheet, assuming current jobs stay as-is. */
export function suggestLeftoverFills(
  result: ComboResult,
  candidates: ComboJob[],
  gripper: number,
  kerf: number
): FillSuggestion[] {
  if (result.totalSheets <= 0 || !result.chosenStock) return [];
  const sheetW = result.chosenStock.w;
  const sheetH = result.chosenStock.h;
  const usableArea = sheetW * Math.max(0, sheetH - gripper);

  const usedAreaPerSheet = result.perJob.reduce((s, r) => {
    const w = r.job.pieceW + r.job.bleed * 2 + kerf;
    const h = r.job.pieceH + r.job.bleed * 2 + kerf;
    return s + r.upsPerSheet * w * h;
  }, 0);
  const freePerSheet = Math.max(0, usableArea - usedAreaPerSheet);

  return candidates
    .map((c) => {
      const cw = c.pieceW + c.bleed * 2 + kerf;
      const ch = c.pieceH + c.bleed * 2 + kerf;
      const pieceArea = cw * ch;
      if (pieceArea <= 0) return null;
      // 70% packing efficiency factor — real nesting won't reach raw area ratio.
      const fitsPerSheet = Math.floor((freePerSheet * 0.7) / pieceArea);
      if (fitsPerSheet <= 0) return null;
      const totalFits = fitsPerSheet * result.totalSheets;
      const coverage = c.qty > 0 ? Math.min(1, totalFits / c.qty) : 0;
      return { job: c, fitsPerSheet, totalFits, coverageOfQty: coverage };
    })
    .filter((x): x is FillSuggestion => x !== null)
    .sort((a, b) => b.totalFits - a.totalFits);
}

// ---------- Cost compare ----------

export type CompareInput = {
  jobs: ComboJob[];
  comboResult: ComboResult;
  rates: Rates;
  paper: PaperKey;
  platesPerJob: number; // assumed plates per job (e.g. 4 for CMYK)
  gripper: number;
};

export type CompareResult = {
  separate: {
    totalPlates: number;
    plateCost: number;
    totalSheets: number;
    paperCost: number;
    impressionCost: number;
    total: number;
    perJob: { name: string; sheets: number; cost: number }[];
  };
  combo: {
    plates: number;
    plateCost: number;
    sheets: number;
    paperCost: number;
    impressionCost: number;
    total: number;
  };
  savings: number;
  savingsPct: number;
};

function upsAlone(sheetW: number, sheetH: number, gripper: number, job: ComboJob, kerf: number) {
  const w = job.pieceW + job.bleed * 2 + kerf;
  const h = job.pieceH + job.bleed * 2 + kerf;
  const usableH = Math.max(0, sheetH - gripper);
  const a = Math.floor(sheetW / w) * Math.floor(usableH / h);
  const b = job.rotate
    ? Math.floor(sheetW / h) * Math.floor(usableH / w)
    : 0;
  return Math.max(a, b);
}

export function compareCost(input: CompareInput): CompareResult {
  const { jobs, comboResult, rates, paper, platesPerJob, gripper } = input;
  const sheetW = comboResult.chosenStock.w;
  const sheetH = comboResult.chosenStock.h;
  const paperPrice = getPaperPrice(rates, paper, 23, 36);
  const platePrice = rates.plate.large; // simple flat assumption
  const impressionPer1000 = rates.impression.big;
  const kerf = 0; // ignore kerf for alone comparison parity

  // Separate
  let sepPlates = 0;
  let sepSheets = 0;
  const perJob: { name: string; sheets: number; cost: number }[] = [];
  for (const j of jobs) {
    const ups = Math.max(1, upsAlone(sheetW, sheetH, gripper, j, kerf));
    const sheets = Math.ceil(j.qty / ups);
    const plates = platesPerJob;
    const cost =
      plates * platePrice +
      sheets * paperPrice +
      (sheets / 1000) * impressionPer1000;
    perJob.push({ name: j.name, sheets, cost });
    sepPlates += plates;
    sepSheets += sheets;
  }
  const sepPlateCost = sepPlates * platePrice;
  const sepPaperCost = sepSheets * paperPrice;
  const sepImpressionCost = (sepSheets / 1000) * impressionPer1000;
  const sepTotal = sepPlateCost + sepPaperCost + sepImpressionCost;

  // Combo
  const comboPlates = platesPerJob;
  const comboSheets = comboResult.totalSheets;
  const comboPlateCost = comboPlates * platePrice;
  const comboPaperCost = comboSheets * paperPrice;
  const comboImpressionCost = (comboSheets / 1000) * impressionPer1000;
  const comboTotal = comboPlateCost + comboPaperCost + comboImpressionCost;

  const savings = sepTotal - comboTotal;
  const savingsPct = sepTotal > 0 ? (savings / sepTotal) * 100 : 0;

  return {
    separate: {
      totalPlates: sepPlates,
      plateCost: sepPlateCost,
      totalSheets: sepSheets,
      paperCost: sepPaperCost,
      impressionCost: sepImpressionCost,
      total: sepTotal,
      perJob,
    },
    combo: {
      plates: comboPlates,
      plateCost: comboPlateCost,
      sheets: comboSheets,
      paperCost: comboPaperCost,
      impressionCost: comboImpressionCost,
      total: comboTotal,
    },
    savings,
    savingsPct,
  };
}
