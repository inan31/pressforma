// Strip-aware cut sequence — emits cuts in the exact order a guillotine
// operator should make them: strip cuts (horizontal) first, then per-strip
// column cuts (vertical), then per-column stack cuts (horizontal).

import type { Strip } from "./guillotine";

export type CutLine = {
  axis: "vertical" | "horizontal";
  position: number; // mm from origin (sheet top-left)
  length: number; // mm
  step: number; // 1-indexed
  label?: string;
};

export type CutSequence = {
  cuts: CutLine[];
  verticalCount: number;
  horizontalCount: number;
};

export function buildCutSequence(
  strips: Strip[],
  sheetW: number,
  sheetH: number,
  gripper: number
): CutSequence {
  const cuts: CutLine[] = [];
  let step = 1;

  // 1) Horizontal cuts to separate strips (skip top edge if it equals gripper end)
  for (let i = 0; i < strips.length; i++) {
    const s = strips[i];
    const bottomY = s.y + s.h;
    // Only cut if there's something below (next strip OR usable area continues)
    if (i < strips.length - 1 || bottomY < sheetH - 0.5) {
      cuts.push({
        axis: "horizontal",
        position: bottomY,
        length: sheetW,
        step: step++,
        label: `Strip ${i + 1} ↓`,
      });
    }
  }
  // Also cut the gripper edge off the top if gripper > 0
  if (gripper > 0.5) {
    cuts.unshift({
      axis: "horizontal",
      position: gripper,
      length: sheetW,
      step: 0, // re-numbered below
      label: "Gripper edge",
    });
  }

  // 2) Per-strip vertical column cuts
  for (let i = 0; i < strips.length; i++) {
    const s = strips[i];
    // running cumulative x after each column (skip first start and final right edge)
    let cumX = 0;
    for (let c = 0; c < s.cols.length; c++) {
      cumX += s.cols[c].w;
      if (c < s.cols.length - 1 || cumX < sheetW - 0.5) {
        cuts.push({
          axis: "vertical",
          position: cumX,
          length: s.h,
          step: step++,
          label: `Strip ${i + 1} col ${c + 1} ↓`,
        });
      }
    }
  }

  // 3) Per-column intra-stack horizontal cuts (only where rows > 1)
  for (let i = 0; i < strips.length; i++) {
    const s = strips[i];
    for (let c = 0; c < s.cols.length; c++) {
      const col = s.cols[c];
      if (col.rows > 1) {
        for (let r = 1; r < col.rows; r++) {
          cuts.push({
            axis: "horizontal",
            position: s.y + r * col.pieceH,
            length: col.w,
            step: step++,
            label: `Strip ${i + 1} col ${c + 1} row ${r}`,
          });
        }
      }
    }
  }

  // Re-number steps cleanly
  cuts.forEach((c, idx) => (c.step = idx + 1));

  return {
    cuts,
    verticalCount: cuts.filter((c) => c.axis === "vertical").length,
    horizontalCount: cuts.filter((c) => c.axis === "horizontal").length,
  };
}
