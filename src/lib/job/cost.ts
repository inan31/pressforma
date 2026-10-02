// Stage 6 + 8 — unified cost engine for /job page.
// Allocates shared combo costs (paper, plate, impression) fairly across jobs,
// adds per-job finishing costs, then applies a flat markup.

import type { ComboResult } from "@/lib/combo";
import { getPaperPrice, type Rates, type PaperKey } from "@/lib/brain/rates";
import { printBlocks, printCharge } from "@/lib/press/sides";
import {
  calcFinishingCost,
  type FinishingRate,
  type FinishingType,
} from "@/lib/job/finishing";

export type JobFinishingMap = Record<string, FinishingType[]>;

export type JobCostInput = {
  result: ComboResult;
  paperKey: PaperKey;
  rates: Rates;
  markupPct: number;          // 0..200
  platesPerJob?: number;      // default 4 (CMYK)
  // Stage 8 — finishing
  finishings?: JobFinishingMap;          // jobId -> selected finishings
  finishingRates?: FinishingRate[];      // catalog of rates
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
  finishingTotal: number;
  finishingBreakdown: Partial<Record<FinishingType, number>>;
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
    finishing: number;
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
  const finishings = input.finishings ?? {};
  const finishingRates = input.finishingRates ?? [];

  // ── Total costs (combo-level, shared)
  const paperPrice = getPaperPrice(rates, paperKey, sheetW, sheetH);
  const totalPaper = totalSheets * paperPrice;

  const platePrice = rates.plate?.large ?? rates.plate?.medium ?? rates.plate?.small ?? 0;
  const totalPlate = plates * platePrice;

  const impressionPer1000 = rates.impression?.big ?? rates.impression?.small ?? 0;
  // Shop rule: per plate per 1000, below 1000 = full 1000.
  const totalImpression = printCharge(plates, printBlocks(totalSheets), impressionPer1000);

  // ── Per-job allocation
  const jobs = result.perJob;
  const sumUps = jobs.reduce((s, j) => s + j.upsPerSheet, 0) || 1;
  const areaW = jobs.map((j) => j.job.pieceW * j.job.pieceH * j.upsPerSheet);
  const sumArea = areaW.reduce((a, b) => a + b, 0) || 1;

  const perJob: PerJobCost[] = jobs.map((j, i) => {
    const areaPct = areaW[i] / sumArea;
    const upsPct = j.upsPerSheet / sumUps;
    const platePct = 1 / jobs.length;

    const paperShare = totalPaper * areaPct;
    const plateShare = totalPlate * platePct;
    const impressionShare = totalImpression * upsPct;

    const selected = finishings[j.job.id] ?? [];
    const fin = calcFinishingCost({
      selected,
      rates: finishingRates,
      qty: j.job.qty,
      sheetShare: totalSheets * upsPct,
    });

    const subtotal = paperShare + plateShare + impressionShare + fin.total;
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
      finishingTotal: fin.total,
      finishingBreakdown: fin.breakdown,
      subtotal,
      withMarkup,
      perPiece,
    };
  });

  const totalFinishing = perJob.reduce((s, p) => s + p.finishingTotal, 0);
  const subtotal = totalPaper + totalPlate + totalImpression + totalFinishing;
  const grandTotal = subtotal * (1 + markupPct / 100);
  const markupAmount = grandTotal - subtotal;

  return {
    perJob,
    totals: {
      paper: totalPaper,
      plate: totalPlate,
      impression: totalImpression,
      finishing: totalFinishing,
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
