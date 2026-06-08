// Manual sheet editor — geometry helpers.
// Overlap, bounds, snap, and auto-place-on-first-free-slot.

import type { Placement, ProductDef, Rotation, SheetState } from "./types";
import { placementSize } from "./types";

export const SNAP_IN = 0.125;          // 1/8"
export const EPS = 1e-4;

export function snap(v: number, step = SNAP_IN): number {
  return Math.round(v / step) * step;
}

export type Rect = { x: number; y: number; w: number; h: number };

export function rectOf(p: Placement, prods: ProductDef[], bleed = 0): Rect | null {
  const prod = prods.find((d) => d.id === p.productId);
  if (!prod) return null;
  const { w, h } = placementSize(prod, p.rotation, bleed);
  return { x: p.x, y: p.y, w, h };
}

export function overlaps(a: Rect, b: Rect): boolean {
  return (
    a.x + a.w > b.x + EPS &&
    b.x + b.w > a.x + EPS &&
    a.y + a.h > b.y + EPS &&
    b.y + b.h > a.y + EPS
  );
}

export function withinSheet(r: Rect, sheetW: number, sheetH: number, gripper: number): boolean {
  return r.x >= -EPS && r.y >= gripper - EPS && r.x + r.w <= sheetW + EPS && r.y + r.h <= sheetH + EPS;
}

export type PlacementCheck = {
  ok: boolean;
  reason?: "outside" | "gripper" | "overlap";
  collidesWith?: string;
};

export function checkPlacement(
  candidate: Rect,
  ignoreId: string | null,
  others: Placement[],
  prods: ProductDef[],
  sheetW: number,
  sheetH: number,
  gripper: number,
  bleed = 0,
): PlacementCheck {
  if (candidate.x < -EPS || candidate.x + candidate.w > sheetW + EPS) return { ok: false, reason: "outside" };
  if (candidate.y + candidate.h > sheetH + EPS) return { ok: false, reason: "outside" };
  if (candidate.y < gripper - EPS) return { ok: false, reason: "gripper" };
  for (const p of others) {
    if (p.id === ignoreId) continue;
    const r = rectOf(p, prods, bleed);
    if (!r) continue;
    if (overlaps(candidate, r)) return { ok: false, reason: "overlap", collidesWith: p.id };
  }
  return { ok: true };
}

/** Scan top-left to bottom-right on snap grid for the first valid free spot.
 *  Tries the given rotation first, then the alternate. */
export function findFreeSlot(
  prod: ProductDef,
  state: SheetState,
  sheetW: number,
  sheetH: number,
  gripper: number,
  bleed = 0,
  preferRotation: Rotation = 0,
): { x: number; y: number; rotation: Rotation } | null {
  const rotations: Rotation[] = preferRotation === 90 ? [90, 0] : [0, 90];
  for (const rot of rotations) {
    const { w, h } = placementSize(prod, rot, bleed);
    if (w > sheetW + EPS || h > sheetH - gripper + EPS) continue;
    // Walk grid
    for (let y = gripper; y + h <= sheetH + EPS; y += SNAP_IN) {
      for (let x = 0; x + w <= sheetW + EPS; x += SNAP_IN) {
        const candidate: Rect = { x: snap(x), y: snap(y), w, h };
        const ok = checkPlacement(candidate, null, state.placements, state.products, sheetW, sheetH, gripper, bleed);
        if (ok.ok) return { x: candidate.x, y: candidate.y, rotation: rot };
      }
    }
  }
  return null;
}
