// Extract a guillotine cut list from a packed sheet.
// Approach: collect all unique X and Y edges (plus sheet borders),
// then output them as horizontal/vertical cuts.

import type { Placement } from "./nesting";

export type CutLine = {
  axis: "vertical" | "horizontal";
  position: number; // mm from origin
  length: number; // mm
  step: number; // 1-indexed sequence
};

export type CutSequence = {
  cuts: CutLine[];
  verticalCount: number;
  horizontalCount: number;
};

const EPS = 0.5; // mm — merge cuts within 0.5mm

function dedupe(values: number[]): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  const out: number[] = [];
  for (const v of sorted) {
    if (out.length === 0 || Math.abs(v - out[out.length - 1]) > EPS) out.push(v);
  }
  return out;
}

export function extractCutSequence(
  placements: Placement[],
  sheetW: number,
  sheetH: number,
  gripper: number
): CutSequence {
  if (placements.length === 0)
    return { cuts: [], verticalCount: 0, horizontalCount: 0 };

  const xEdges: number[] = [0, sheetW];
  const yEdges: number[] = [gripper, sheetH];
  for (const p of placements) {
    xEdges.push(p.x, p.x + p.w);
    yEdges.push(p.y, p.y + p.h);
  }
  const xs = dedupe(xEdges);
  const ys = dedupe(yEdges);

  const cuts: CutLine[] = [];
  let step = 1;
  // First: horizontal cuts (typically done first on a guillotine — head cuts to strips)
  // Skip the very top (gripper edge if = 0) and very bottom (sheetH)
  for (const y of ys) {
    if (Math.abs(y - 0) < EPS || Math.abs(y - sheetH) < EPS) continue;
    cuts.push({ axis: "horizontal", position: y, length: sheetW, step: step++ });
  }
  // Then vertical cuts on the resulting strips
  for (const x of xs) {
    if (Math.abs(x - 0) < EPS || Math.abs(x - sheetW) < EPS) continue;
    cuts.push({ axis: "vertical", position: x, length: sheetH, step: step++ });
  }

  return {
    cuts,
    horizontalCount: cuts.filter((c) => c.axis === "horizontal").length,
    verticalCount: cuts.filter((c) => c.axis === "vertical").length,
  };
}
