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

/** Visible empty rectangles on one printed sheet, in inches.
 *  Captures three kinds of leftovers:
 *   1) strip right remainder (after the last column)
 *   2) per-column bottom leftover inside a strip (column underfilled vs strip height)
 *   3) bottom band below all strips
 */
export function computeEmptySlots(result: ComboResult, gripper: number): EmptySlot[] {
  const slots: EmptySlot[] = [];
  const W = result.chosenStock.w;
  const H = result.chosenStock.h;

  for (const strip of result.strips) {
    // (2) per-column bottom leftover — filler columns where rows*pieceH < strip.h
    for (const c of strip.cols) {
      const usedH = c.rows * c.pieceH;
      const leftH = strip.h - usedH;
      if (leftH > 0.05 && c.w > 0.05) {
        slots.push({
          x: c.x,
          y: strip.y + usedH,
          w: c.w,
          h: leftH,
          kind: "strip",
        });
      }
    }

    // (1) right remainder of the strip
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

  // (3) bottom band below all strips
  const lastFilledY = result.strips.length
    ? Math.max(gripper, ...result.strips.map((s) => s.y + s.h))
    : gripper;
  const bandH = Math.max(0, H - lastFilledY);
  if (bandH > 0.05) {
    slots.push({ x: 0, y: lastFilledY, w: W, h: bandH, kind: "band" });
  }
  return slots;
}

/** Merge empty rectangles that are perfectly adjacent (same x+w stacked
 *  vertically, or same y+h side-by-side) into bigger usable rectangles.
 *  Capacity / fit logic uses the merged result so two stacked 5.5×5.75
 *  slots are treated as one 5.5×11.5 area. The original (un-merged) list
 *  is what the preview draws. */
export function mergeAdjacentSlots(slots: EmptySlot[]): EmptySlot[] {
  if (slots.length <= 1) return slots.map((s) => ({ ...s }));
  const EPS = 0.05;
  let cur = slots.map((s) => ({ ...s }));

  const pass = (vertical: boolean) => {
    let changed = true;
    while (changed) {
      changed = false;
      outer: for (let i = 0; i < cur.length; i++) {
        for (let j = i + 1; j < cur.length; j++) {
          const a = cur[i];
          const b = cur[j];
          if (vertical) {
            if (Math.abs(a.x - b.x) < EPS && Math.abs(a.w - b.w) < EPS) {
              const top = a.y <= b.y ? a : b;
              const bot = a.y <= b.y ? b : a;
              if (Math.abs(top.y + top.h - bot.y) < EPS) {
                cur.splice(j, 1);
                cur.splice(i, 1, { ...top, h: top.h + bot.h });
                changed = true;
                break outer;
              }
            }
          } else {
            if (Math.abs(a.y - b.y) < EPS && Math.abs(a.h - b.h) < EPS) {
              const left = a.x <= b.x ? a : b;
              const right = a.x <= b.x ? b : a;
              if (Math.abs(left.x + left.w - right.x) < EPS) {
                cur.splice(j, 1);
                cur.splice(i, 1, { ...left, w: left.w + right.w });
                changed = true;
                break outer;
              }
            }
          }
        }
      }
    }
  };

  pass(true);
  pass(false);
  pass(true);
  return cur;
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
