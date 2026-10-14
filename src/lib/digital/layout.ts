// Roll layout drawing data: each item's pieces laid row by row down the roll.
// Presentation-only; mirrors computeDigital's across/rows/turned/panels.
import type { DigitalResult, DigitalWaste } from "./compute";

export type LayoutRect = { x: number; y: number; w: number; h: number; item: number; joint?: boolean };
export type RollLayout = { widthIn: number; lengthIn: number; rects: LayoutRect[]; startIn: number; truncated: boolean };

const MAX_RECTS = 1500;

export function rollLayout(r: DigitalResult, widthFt: number, waste: DigitalWaste): RollLayout {
  const W = widthFt * 12;
  const rects: LayoutRect[] = [];
  let y = waste.startFt * 12;
  let truncated = false;
  r.items.forEach((it, idx) => {
    if (!it.fits) return;
    const pw = it.turned ? it.hIn : it.wIn; // across
    const ph = it.turned ? it.wIn : it.hIn; // down
    if (it.panels > 1) {
      const step = W - 2 * waste.sideIn;
      for (let q = 0; q < it.qty; q++) for (let p = 0; p < it.panels; p++) {
        const left = pw - p * (step - waste.overlapIn);
        if (rects.length < MAX_RECTS) rects.push({ x: waste.sideIn, y, w: Math.min(step, left), h: ph, item: idx, joint: true });
        else truncated = true;
        y += ph + waste.gapIn;
      }
      return;
    }
    let left = it.qty;
    for (let row = 0; row < it.rows; row++) {
      const n = Math.min(it.across, left);
      for (let c = 0; c < n; c++) {
        if (rects.length < MAX_RECTS) rects.push({ x: waste.sideIn + c * (pw + waste.gapIn), y, w: pw, h: ph, item: idx });
        else truncated = true;
      }
      left -= n;
      y += ph + waste.gapIn;
    }
  });
  return { widthIn: W, lengthIn: Math.max(y, r.usedLengthIn), rects, startIn: waste.startFt * 12, truncated };
}
