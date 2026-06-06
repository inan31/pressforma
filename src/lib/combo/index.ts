// Combo Calculator — guillotine strip nesting engine.
// All layouts produced are cuttable on a real guillotine.

import { nestJobsGuillotine, type Strip } from "./guillotine";
import type { NestJob, Stock, Grain, Placement, SheetResult, NestResult } from "./nesting";
import { getPaperPrice } from "@/lib/brain/rates";

// Stage 4: cutSequence module removed. Stub kept so legacy ComboResult shape
// (cutSequence: { lines: [] }) still resolves for any old consumers.
export type CutLine = { x1: number; y1: number; x2: number; y2: number; kind?: string };
export type CutSequence = { lines: CutLine[] };
export type { Stock, Grain, Placement, SheetResult, NestResult } from "./nesting";
export type { Strip, StripCol } from "./guillotine";

export type ComboJob = {
  id: string;
  name: string;
  pieceW: number;
  pieceH: number;
  qty: number;
  bleed: number;
  rotate: boolean;
  grain?: Grain;
  color: string;
};

export type ComboInput = {
  sheetW: number;
  sheetH: number;
  gripper: number;
  stocks?: Stock[];
  kerf?: number;
  jobs: ComboJob[];
};

export type PlacedRect = {
  jobId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotated: boolean;
};

export type ComboJobResult = {
  job: ComboJob;
  upsPerSheet: number;
  rotated: boolean;
  sheetsNeeded: number;
  surplus: number;
  rects: PlacedRect[];
  bandY: number;
  bandH: number;
  // Cost allocation fields
  areaPct: number;
  allocatedCost: number;
  unitCost: number;
};

export type ComboResult = {
  perJob: ComboJobResult[];
  totalSheets: number;
  utilizationPct: number;
  wastePct: number;
  usableW: number;
  usableH: number;
  usableY: number;
  fitsAll: boolean;
  unusedBandH: number;
  warnings: string[];
  chosenStock: Stock;
  sheets: SheetResult[];
  cutSequence: CutSequence;
  strips: Strip[];
  unfitted: { jobId: string; jobName: string; reason: string }[];
  // Total cost for the entire run
  totalRunCost?: number;
};

export function calcCombo(input: ComboInput, rates?: any, paperKey?: string): ComboResult {
  const stocks: Stock[] =
    input.stocks && input.stocks.length > 0
      ? input.stocks
      : [{ id: "default", w: input.sheetW, h: input.sheetH }];
  const kerf = input.kerf ?? 0;
  const gripper = input.gripper;

  const r = nestJobsGuillotine({
    stocks,
    gripper: input.gripper,
    kerf,
    jobs: input.jobs.map<NestJob>((j) => ({
      id: j.id,
      name: j.name,
      pieceW: j.pieceW,
      pieceH: j.pieceH,
      qty: j.qty,
      bleed: j.bleed,
      grain: j.grain ?? "free",
      rotate: j.rotate,
      color: j.color,
    })),
  });

  const firstSheet = r.sheets[0];
  const placements = firstSheet?.placements ?? [];

  let totalRunCost = 0;
  if (rates && paperKey) {
    const paperPrice = getPaperPrice(rates, paperKey as any, r.chosenStock.w / 25.4, r.chosenStock.h / 25.4);
    const paperCost = r.totalSheets * paperPrice;
    const plateCost = 4 * rates.plate.large; // Assume 4 plates
    const impressionCost = (r.totalSheets / 1000) * rates.impression.big;
    totalRunCost = paperCost + plateCost + impressionCost;
  }

  const totalUsedArea = r.perJob.reduce((acc, p) => {
    const j = input.jobs.find(x => x.id === p.jobId);
    if (!j) return acc;
    const w = j.pieceW + j.bleed * 2 + kerf;
    const h = j.pieceH + j.bleed * 2 + kerf;
    return acc + p.upsPerSheet * w * h;
  }, 0);

  const perJob: ComboJobResult[] = input.jobs.map((job) => {
    const pj = r.perJob.find((p) => p.jobId === job.id);
    const rects = placements
      .filter((p) => p.jobId === job.id)
      .map<PlacedRect>((p) => ({
        jobId: p.jobId,
        x: p.x,
        y: p.y,
        w: p.w,
        h: p.h,
        rotated: p.rotated,
      }));
    const minY = rects.length ? Math.min(...rects.map((rr) => rr.y)) : input.gripper;
    const maxY = rects.length ? Math.max(...rects.map((rr) => rr.y + rr.h)) : input.gripper;
    
    const jobW = job.pieceW + job.bleed * 2 + kerf;
    const jobH = job.pieceH + job.bleed * 2 + kerf;
    const jobArea = (pj?.upsPerSheet ?? 0) * jobW * jobH;
    const areaPct = totalUsedArea > 0 ? (jobArea / totalUsedArea) * 100 : 0;
    const allocatedCost = (areaPct / 100) * totalRunCost;
    const produced = (pj?.upsPerSheet ?? 0) * r.totalSheets;
    const unitCost = produced > 0 ? allocatedCost / produced : 0;

    return {
      job,
      upsPerSheet: pj?.upsPerSheet ?? 0,
      rotated: pj?.rotated ?? false,
      sheetsNeeded: pj?.sheetsUsed ?? 0,
      surplus: pj?.surplus ?? 0,
      rects,
      bandY: minY,
      bandH: Math.max(0, maxY - minY),
      areaPct,
      allocatedCost,
      unitCost,
    };
  });

  const warnings: string[] = [];
  for (const u of r.unfitted) warnings.push(`${u.jobName}: ${u.reason}`);

  const cutSeq: CutSequence = { lines: [] };

  return {
    perJob,
    totalSheets: r.totalSheets,
    utilizationPct: r.utilizationPct,
    wastePct: r.wastePct,
    usableW: r.chosenStock.w,
    usableH: Math.max(0, r.chosenStock.h - input.gripper),
    usableY: input.gripper,
    fitsAll: r.unfitted.length === 0,
    unusedBandH: 0,
    warnings,
    chosenStock: r.chosenStock,
    sheets: r.sheets,
    cutSequence: cutSeq,
    strips: r.strips,
    unfitted: r.unfitted,
    totalRunCost,
  };
}

export const JOB_COLORS = [
  "#7c3aed",
  "#f59e0b",
  "#06b6d4",
  "#ec4899",
  "#10b981",
  "#ef4444",
  "#8b5cf6",
  "#3b82f6",
];
