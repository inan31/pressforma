// Phase 2 — Magnetic snap to neighbor edges & sheet edges.

import { rectOf, snap, SNAP_IN, type Rect } from "./geometry";
import type { Placement, ProductDef } from "./types";

export const MAGNET_TOL_IN = 0.12; // ~3mm

export type SnapLine = { orientation: "h" | "v"; pos: number; from: number; to: number };

export type SnapResult = {
  x: number;
  y: number;
  lines: SnapLine[];
};

/** Snap candidate (already in inches, grid-snapped) to nearby edges. */
export function magneticSnap(
  candidate: Rect,
  ignoreId: string | null,
  others: Placement[],
  prods: ProductDef[],
  sheetW: number,
  sheetH: number,
  gripper: number,
): SnapResult {
  // Collect candidate target X and Y lines
  const xLines: number[] = [0, sheetW];
  const yLines: number[] = [gripper, sheetH];
  for (const p of others) {
    if (p.id === ignoreId) continue;
    const r = rectOf(p, prods, 0);
    if (!r) continue;
    xLines.push(r.x, r.x + r.w);
    yLines.push(r.y, r.y + r.h);
  }

  // Candidate edges
  const myLeft = candidate.x;
  const myRight = candidate.x + candidate.w;
  const myTop = candidate.y;
  const myBot = candidate.y + candidate.h;

  let bestDx = 0, bestAbsDx = MAGNET_TOL_IN + 1, snapX: number | null = null;
  for (const xl of xLines) {
    for (const myEdge of [myLeft, myRight]) {
      const d = xl - myEdge;
      const ad = Math.abs(d);
      if (ad < bestAbsDx) { bestAbsDx = ad; bestDx = d; snapX = xl; }
    }
  }
  let bestDy = 0, bestAbsDy = MAGNET_TOL_IN + 1, snapY: number | null = null;
  for (const yl of yLines) {
    for (const myEdge of [myTop, myBot]) {
      const d = yl - myEdge;
      const ad = Math.abs(d);
      if (ad < bestAbsDy) { bestAbsDy = ad; bestDy = d; snapY = yl; }
    }
  }

  const lines: SnapLine[] = [];
  let nx = candidate.x;
  let ny = candidate.y;
  if (bestAbsDx <= MAGNET_TOL_IN && snapX !== null) {
    nx = snap(candidate.x + bestDx);
    lines.push({ orientation: "v", pos: snapX, from: Math.min(candidate.y, gripper), to: sheetH });
  }
  if (bestAbsDy <= MAGNET_TOL_IN && snapY !== null) {
    ny = snap(candidate.y + bestDy);
    lines.push({ orientation: "h", pos: snapY, from: 0, to: sheetW });
  }
  return { x: nx, y: ny, lines };
}
