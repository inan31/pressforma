// Combo Calculator — guillotine strip nesting engine.
// All layouts produced are cuttable on a real guillotine.

import { nestJobsGuillotine, type Strip } from "./guillotine";
import type { NestJob, Stock, Grain, Placement, SheetResult, NestResult } from "./nesting";
import { buildCutSequence, type CutSequence } from "./cutSequence";

export type { Stock, Grain, Placement, SheetResult, NestResult } from "./nesting";
export type { CutLine, CutSequence } from "./cutSequence";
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
};

export function calcCombo(input: ComboInput): ComboResult {
  const stocks: Stock[] =
    input.stocks && input.stocks.length > 0
      ? input.stocks
      : [{ id: "default", w: input.sheetW, h: input.sheetH }];
  const kerf = input.kerf ?? 0;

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
    return {
      job,
      upsPerSheet: pj?.upsPerSheet ?? 0,
      rotated: pj?.rotated ?? false,
      sheetsNeeded: pj?.sheetsUsed ?? 0,
      surplus: pj?.surplus ?? 0,
      rects,
      bandY: minY,
      bandH: Math.max(0, maxY - minY),
    };
  });

  const warnings: string[] = [];
  for (const u of r.unfitted) warnings.push(`${u.jobName}: ${u.reason}`);

  const cutSeq = buildCutSequence(r.strips, r.chosenStock.w, r.chosenStock.h, input.gripper);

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
