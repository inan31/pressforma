// Roll layout drawing data: each item's pieces laid row by row down the roll.
// Presentation-only; mirrors computeDigital's across/rows/turned/panels/segs.
import type { DigitalResult, DigitalWaste } from "./compute";

export type LayoutRect = { x: number; y: number; w: number; h: number; item: number; joint?: boolean };
export type RollLayout = { widthIn: number; lengthIn: number; rects: LayoutRect[]; startIn: number; truncated: boolean; rollEnds: number[] };

const MAX_RECTS = 1500;

export function rollLayout(r: DigitalResult, widthFt: number, waste: DigitalWaste, rollFt = 0): RollLayout {
  const W = widthFt * 12;
  const rects: LayoutRect[] = [];
  let y = waste.startFt * 12;
  let truncated = false;
  const push = (q: LayoutRect) => { if (rects.length < MAX_RECTS) rects.push(q); else truncated = true; };
  r.items.forEach((it, idx) => {
    if (!it.fits) return;
    const pw = it.turned ? it.hIn : it.wIn; // across
    const ph = it.turned ? it.wIn : it.hIn; // down
    const segs = Math.max(1, it.segs || 1);
    // Lengthwise pieces: every piece except the last uses the full printable length.
    const segStep = it.maxDownIn - waste.overlapIn;
    const segH = (s: number) => (segs === 1 ? ph : s < segs - 1 ? it.maxDownIn : ph - (segs - 1) * segStep);
    if (it.panels > 1) {
      const step = W - 2 * waste.sideIn;
      for (let q = 0; q < it.qty; q++) for (let p = 0; p < it.panels; p++) for (let s = 0; s < segs; s++) {
        const left = pw - p * (step - waste.overlapIn);
        const h = segH(s);
        push({ x: waste.sideIn, y, w: Math.min(step, left), h, item: idx, joint: true });
        y += h + waste.gapIn;
      }
      return;
    }
    let left = it.qty;
    for (let row = 0; row < Math.ceil(it.qty / Math.max(1, it.across)); row++) {
      const n = Math.min(it.across, left);
      for (let s = 0; s < segs; s++) {
        const h = segH(s);
        for (let c = 0; c < n; c++) push({ x: waste.sideIn + c * (pw + waste.gapIn), y, w: pw, h, item: idx, joint: segs > 1 });
        y += h + waste.gapIn;
      }
      left -= n;
    }
  });
  const lengthIn = Math.max(y, r.usedLengthIn);
  const rollIn = rollFt * 12;
  const rollEnds: number[] = [];
  if (rollIn > 0) for (let e = rollIn; e < lengthIn - 1e-9 && rollEnds.length < 50; e += rollIn) rollEnds.push(e);
  return { widthIn: W, lengthIn, rects, startIn: waste.startFt * 12, truncated, rollEnds };
}
