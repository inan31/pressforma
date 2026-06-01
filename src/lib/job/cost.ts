// Stage 6 — simple unified cost engine for /job page.
// Allocates shared combo costs (paper, plate, impression) fairly across jobs,
// then applies a flat markup. No finishing/packaging (Stage 8 territory).

import type { ComboResult } from "@/lib/combo";
import { getPaperPrice, type Rates, type PaperKey } from "@/lib/brain/rates";

export type JobCostInput = {
  result: ComboResult;
  paperKey: PaperKey;
  rates: Rates;
  markupPct: number;          // 0..200
  platesPerJob?: number;      // default 4 (CMYK)
};

export type PerJobCost = {
  jobId: string;
  name: string;
  color: string;
  qty: number;
  upsPerSheet: number;
  paperShare: number;
  plateShare: number;
  impressionShare: number;
  subtotal: number;
  withMarkup: number;
  perPiece: number;
};

export type JobCostResult = {
  perJob: PerJobCost[];
  totals: {
    paper: number;
    plate: number;
    impression: number;
    subtotal: number;
    markupAmount: number;
    grandTotal: number;
  };
};

export function calcJobCost(input: JobCostInput): JobCostResult {
  const { result, paperKey, rates, markupPct } = input;
  const plates = input.platesPerJob ?? 4;
  const sheetW = result.chosenStock.w;
  const sheetH = result.chosenStock.h;
  const totalSheets = Math.max(0, result.totalSheets);

  // ── Total costs (combo-level, shared)
  const paperPrice = getPaperPrice(rates, paperKey, sheetW, sheetH);
  const totalPaper = totalSheets * paperPrice;

  // One set of plates for the whole combo (shared); fallback to small if large missing
  const platePrice = rates.plate?.large ?? rates.plate?.medium ?? rates.plate?.small ?? 0;
  const totalPlate = plates * platePrice;

  const impressionPer1000 = rates.impression?.big ?? rates.impression?.small ?? 0;
  const totalImpression = (totalSheets / 1000) * impressionPer1000;

  // ── Per-job allocation
  const jobs = result.perJob;
  const sumUps = jobs.reduce((s, j) => s + j.upsPerSheet, 0) || 1;

  // area weights (piece area × ups) — bleed excluded so jobs aren't penalised for trim
  const areaW = jobs.map((j) => j.job.pieceW * j.job.pieceH * j.upsPerSheet);
  const sumArea = areaW.reduce((a, b) => a + b, 0) || 1;

  const perJob: PerJobCost[] = jobs.map((j, i) => {
    const areaPct = areaW[i] / sumArea;
    const upsPct = j.upsPerSheet / sumUps;
    const platePct = 1 / jobs.length; // equal split of shared plate set

    const paperShare = totalPaper * areaPct;
    const plateShare = totalPlate * platePct;
    const impressionShare = totalImpression * upsPct;
    const subtotal = paperShare + plateShare + impressionShare;
    const withMarkup = subtotal * (1 + markupPct / 100);
    const perPiece = j.job.qty > 0 ? withMarkup / j.job.qty : 0;

    return {
      jobId: j.job.id,
      name: j.job.name,
      color: j.job.color,
      qty: j.job.qty,
      upsPerSheet: j.upsPerSheet,
      paperShare,
      plateShare,
      impressionShare,
      subtotal,
      withMarkup,
      perPiece,
    };
  });

  const subtotal = totalPaper + totalPlate + totalImpression;
  const grandTotal = subtotal * (1 + markupPct / 100);
  const markupAmount = grandTotal - subtotal;

  return {
    perJob,
    totals: {
      paper: totalPaper,
      plate: totalPlate,
      impression: totalImpression,
      subtotal,
      markupAmount,
      grandTotal,
    },
  };
}

export const formatBDT = (n: number) =>
  `৳${Math.round(n).toLocaleString("en-US")}`;

export const formatBDTPrecise = (n: number) =>
  `৳${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
