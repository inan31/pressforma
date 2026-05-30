// Empty-slot geometry + fit counting for the Press Tray.
// Shared between the SVG preview and the "fill empty space" suggestions
// so both speak the exact same coordinate language.

import type { ComboResult } from "./index";

export type EmptySlot = {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: "strip" | "band";
};

/** Visible empty rectangles on one printed sheet, in inches. */
export function computeEmptySlots(result: ComboResult, gripper: number): EmptySlot[] {
  const slots: EmptySlot[] = [];
  const W = result.chosenStock.w;
  const H = result.chosenStock.h;

  for (const strip of result.strips) {
    const usedRight = strip.cols.length
      ? Math.max(...strip.cols.map((c) => c.x + c.w))
      : 0;
    const w = Math.max(0, strip.remainW);
    if (w > 0.05 && strip.h > 0.05) {
      slots.push({
        x: Math.max(0, usedRight),
        y: strip.y,
        w,
        h: strip.h,
        kind: "strip",
      });
    }
  }

  const lastFilledY = result.strips.length
    ? Math.max(gripper, ...result.strips.map((s) => s.y + s.h))
    : gripper;
  const bandH = Math.max(0, H - lastFilledY);
  if (bandH > 0.05) {
    slots.push({ x: 0, y: lastFilledY, w: W, h: bandH, kind: "band" });
  }
  return slots;
}

/** Count how many copies of pieceW×pieceH (inches, before bleed) fit
 *  inside every slot, summed. Tries both orientations per slot. */
export function countFitInSlots(
  slots: { w: number; h: number }[],
  pieceW: number,
  pieceH: number,
  bleed = 0.125,
  kerf = 0
): number {
  const pw = pieceW + bleed * 2 + kerf;
  const ph = pieceH + bleed * 2 + kerf;
  if (pw <= 0 || ph <= 0) return 0;
  let n = 0;
  for (const s of slots) {
    const a = Math.floor(s.w / pw) * Math.floor(s.h / ph);
    const b = Math.floor(s.w / ph) * Math.floor(s.h / pw);
    n += Math.max(0, a, b);
  }
  return n;
}
