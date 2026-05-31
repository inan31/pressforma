// Press Tray — per-product cost allocation engine.
// Splits shared combo costs (paper / plate / impression / cutting) into a
// fair per-product share so a press owner can quote each customer separately.
//
// Allocation rules:
//   • Paper      → area-share (piece area × ups) / total used area
//   • Plate      → plate-count share — plates[job] / sum(plates[*])
//                  (combo press uses max plates across jobs; each job pays for
//                  the plates it actually contributes)
//   • Impression → ups-share (ups[job] / sum(ups)); doubled for 2-side jobs
//   • Cutting    → area-share (proportional to sheet real-estate)
//   • Finishing  → product-specific, not shared (own finishing only)
//   • Packaging  → product-specific (per 100 produced pcs)
//
// Make-ready wastage is absorbed inside sheet count (already in ComboResult).

import type { ComboResult } from "@/lib/combo";
import { getPaperPrice, type Rates, type PaperKey } from "@/lib/brain/rates";
import type { Colors, Sides } from "@/lib/brain/scenarios";
import type { Finishing } from "@/lib/plan/types";
import { calcFinishingCost } from "@/lib/plan/finishing";

export type AllocJobMeta = {
  jobId: string;
  colors: Colors;            // e.g. "4/4", "2/0", "1/0"
  sides: Sides;              // "single" | "both"
  finishing?: Finishing;
  /** Optional per-job profit override (%), else uses rates.margins.defaultProfitPct */
  profitPct?: number;
};

export type ProductCostBreakdown = {
  jobId: string;
  name: string;
  color: string;

  qtyRequested: number;
  qtyProduced: number;
  upsPerSheet: number;
  pieceAreaSqIn: number;

  // Allocation percentages (0..1) for "why?" explainer
  areaSharePct: number;
  upsSharePct: number;
  platesShareNum: number;     // numerator (plates this job uses)
  platesShareDen: number;     // denominator (sum of plates across jobs)

  // Cost components (BDT)
  paperShare: number;
  plateShare: number;
  impressionShare: number;
  cuttingShare: number;
  finishingCost: number;      // own only (lamination/UV/binding etc)
  packagingCost: number;      // own only

  subtotal: number;           // sum of above
  profitPct: number;
  profit: number;
  total: number;              // subtotal + profit (selling price)
  perPiece: number;           // total / qtyProduced
};

export type AllocationResult = {
  perProduct: ProductCostBreakdown[];

  // Shared totals (sum to grandTotalSharedOnly)
  sharedTotals: {
    paper: number;
    plate: number;
    impression: number;
    cutting: number;
  };
  sharedSubtotal: number;

  // Grand totals
  ownFinishingTotal: number;
  ownPackagingTotal: number;
  costSubtotal: number;       // shared + finishing + packaging
  profitTotal: number;
  grandTotal: number;         // costSubtotal + profitTotal
  totalSheets: number;
  totalPlates: number;
};

function colorsToPlates(c: Colors, sides: Sides): number {
  const fb = c.split("/").map((x) => parseInt(x, 10) || 0);
  const front = fb[0] || 0;
  const back = sides === "both" ? (fb[1] ?? 0) : 0;
  return Math.max(1, front + back);
}

export function allocateCombo(args: {
  result: ComboResult;
  rates: Rates;
  paper: PaperKey;
  gripper: number;
  jobsMeta: Record<string, AllocJobMeta>;  // by jobId
}): AllocationResult {
  const { result, rates, paper, gripper, jobsMeta } = args;
  const paperPrice = getPaperPrice(rates, paper, 23, 36);
  const cuttingPer100 = rates.cutting;
  const impressionPer1000 = rates.impression.big;
  const platePrice = rates.plate.large;
  const defaultProfit = rates.margins?.defaultProfitPct ?? 20;

  // ---- Shared totals across combo ----
  const totalSheets = result.totalSheets;
  const wastage = rates.makereadyWastage + Math.ceil(totalSheets * rates.runWastagePct);
  const sheetsWithWastage = totalSheets + wastage;

  // Pages printed: impression count = sheets × (1 if any single-side, but combo
  // press always runs same number of impressions across all jobs).
  // Determine if any job is double-sided.
  const anyBothSides = result.perJob.some(
    (p) => (jobsMeta[p.job.id]?.sides ?? "single") === "both"
  );
  const impressions = sheetsWithWastage * (anyBothSides ? 2 : 1);

  // Plate count = max plates across jobs (press setup = max)
  const platesPerJob = result.perJob.map((p) => {
    const meta = jobsMeta[p.job.id];
    return {
      jobId: p.job.id,
      plates: colorsToPlates(meta?.colors ?? "4/4", meta?.sides ?? "single"),
    };
  });
  const platesUsedOnPress = platesPerJob.reduce((m, x) => Math.max(m, x.plates), 1);
  const sharedPlateCost = platesUsedOnPress * platePrice;

  const sharedPaperCost = sheetsWithWastage * paperPrice;
  const sharedImpressionCost = (impressions / 1000) * impressionPer1000;
  const sharedCuttingCost = Math.ceil(sheetsWithWastage / 100) * cuttingPer100;

  // ---- Per-product allocation ----
  // Used-area sum per sheet (for area share)
  const usedAreaPerJob = result.perJob.map((p) => {
    const w = p.job.pieceW + p.job.bleed * 2;
    const h = p.job.pieceH + p.job.bleed * 2;
    return { jobId: p.job.id, area: p.upsPerSheet * w * h };
  });
  const totalUsedArea = usedAreaPerJob.reduce((s, x) => s + x.area, 0) || 1;

  const totalUps = result.perJob.reduce((s, p) => s + p.upsPerSheet, 0) || 1;
  const totalPlatesContrib = platesPerJob.reduce((s, x) => s + x.plates, 0) || 1;

  const perProduct: ProductCostBreakdown[] = result.perJob.map((pj) => {
    const meta = jobsMeta[pj.job.id];
    const job = pj.job;
    const upsPerSheet = pj.upsPerSheet;
    const qtyProduced = upsPerSheet * totalSheets;

    const pieceArea = (job.pieceW + job.bleed * 2) * (job.pieceH + job.bleed * 2);
    const myArea = upsPerSheet * pieceArea;
    const areaPct = myArea / totalUsedArea;
    const upsPct = upsPerSheet / totalUps;
    const myPlates = platesPerJob.find((x) => x.jobId === job.id)?.plates ?? 1;
    const platesPctDen = totalPlatesContrib;

    const paperShare = sharedPaperCost * areaPct;
    const plateShare = sharedPlateCost * (myPlates / platesPctDen);
    const impressionShare = sharedImpressionCost * upsPct;
    const cuttingShare = sharedCuttingCost * areaPct;

    // Own finishing — pass per-product sheets (= totalSheets, since all share press)
    const fin = calcFinishingCost({
      finishing: meta?.finishing,
      qty: qtyProduced,
      sheetsToRun: sheetsWithWastage,
      rates,
      skipOperational: true, // we add packaging separately below
    });

    // Packaging per product (carrying is shared across whole job, not per-product)
    const packs = Math.ceil(qtyProduced / 100);
    const packagingCost = packs * rates.finishing.packagingPer100;

    const subtotal =
      paperShare + plateShare + impressionShare + cuttingShare + fin.total + packagingCost;

    const profitPct = meta?.profitPct ?? defaultProfit;
    const profit = subtotal * (profitPct / 100);
    const total = subtotal + profit;
    const perPiece = qtyProduced > 0 ? total / qtyProduced : 0;

    return {
      jobId: job.id,
      name: job.name,
      color: job.color,
      qtyRequested: job.qty,
      qtyProduced,
      upsPerSheet,
      pieceAreaSqIn: pieceArea,
      areaSharePct: areaPct,
      upsSharePct: upsPct,
      platesShareNum: myPlates,
      platesShareDen: platesPctDen,
      paperShare,
      plateShare,
      impressionShare,
      cuttingShare,
      finishingCost: fin.total,
      packagingCost,
      subtotal,
      profitPct,
      profit,
      total,
      perPiece,
    };
  });

  const ownFinishingTotal = perProduct.reduce((s, p) => s + p.finishingCost, 0);
  const ownPackagingTotal = perProduct.reduce((s, p) => s + p.packagingCost, 0);

  // Carrying (job-level, not per-product) — added once
  const carrying = rates.finishing.carrying;

  const sharedSubtotal =
    sharedPaperCost + sharedPlateCost + sharedImpressionCost + sharedCuttingCost;
  const costSubtotal =
    sharedSubtotal + ownFinishingTotal + ownPackagingTotal + carrying;
  const profitTotal = perProduct.reduce((s, p) => s + p.profit, 0);
  const grandTotal = costSubtotal + profitTotal;

  return {
    perProduct,
    sharedTotals: {
      paper: sharedPaperCost,
      plate: sharedPlateCost,
      impression: sharedImpressionCost,
      cutting: sharedCuttingCost,
    },
    sharedSubtotal,
    ownFinishingTotal,
    ownPackagingTotal,
    costSubtotal,
    profitTotal,
    grandTotal,
    totalSheets: sheetsWithWastage,
    totalPlates: platesUsedOnPress,
  };
}
