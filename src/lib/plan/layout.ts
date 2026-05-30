// Resolve a Brain scenario into actual placement rects by reusing the combo engine
// with a single job. Returns rects in mm relative to sheet origin.

import { calcCombo, JOB_COLORS, type PlacedRect } from "@/lib/combo";
import type { Scenario } from "@/lib/brain/scenarios";
import type { PlanJob } from "./types";

export type SingleJobLayout = {
  sheetW: number;
  sheetH: number;
  gripper: number;
  rects: PlacedRect[];
  ups: number;
  color: string;
};

export function layoutSingleJob(scenario: Scenario, job: PlanJob): SingleJobLayout | null {
  const sheetW = scenario.sheet.wMm;
  const sheetH = scenario.sheet.hMm;
  const gripper = 10;

  // If scenario rotated, swap piece dims so combo nests in the same orientation
  const pw = scenario.rotated ? job.pieceH : job.pieceW;
  const ph = scenario.rotated ? job.pieceW : job.pieceH;
  const color = JOB_COLORS[0];

  try {
    const combo = calcCombo({
      sheetW,
      sheetH,
      gripper,
      kerf: 0,
      jobs: [{
        id: job.id,
        name: job.name,
        pieceW: pw,
        pieceH: ph,
        qty: Math.max(1, job.qty),
        bleed: job.bleed,
        rotate: false, // already pre-oriented
        grain: "free",
        color,
      }],
    });
    const pj = combo.perJob[0];
    if (!pj || pj.rects.length === 0) return null;
    return {
      sheetW,
      sheetH,
      gripper,
      rects: pj.rects,
      ups: pj.upsPerSheet,
      color,
    };
  } catch {
    return null;
  }
}
