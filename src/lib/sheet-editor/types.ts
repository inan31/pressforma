// Manual sheet editor — types.
// User places product pieces on a single "master" sheet. Engine derives
// per-product ups and sheets-needed from the placement count.

import type { PerProductMeta } from "@/components/tray/PerProductColorPicker";
import type { FinishingType } from "@/lib/job/finishing";

export type ProductDef = {
  id: string;
  name: string;
  pieceW: number;      // inches, intrinsic
  pieceH: number;
  color: string;
  qtyNeeded: number;
  meta: PerProductMeta;
  finishings?: FinishingType[];
  /** Optional preset id (for icon lookup, dup detection). */
  presetId?: string;
};

export type Rotation = 0 | 90;

export type Placement = {
  id: string;
  productId: string;
  x: number;           // inches, top-left on the sheet
  y: number;
  rotation: Rotation;
  /** Phase 3: locked placements can't be dragged or deleted. */
  locked?: boolean;
};

export type SheetState = {
  products: ProductDef[];
  placements: Placement[];
};

export const emptySheetState = (): SheetState => ({ products: [], placements: [] });

/** Returns the rendered W×H for a placement given its rotation. */
export function placementSize(prod: ProductDef, rot: Rotation, bleed = 0): { w: number; h: number } {
  const w = prod.pieceW + bleed * 2;
  const h = prod.pieceH + bleed * 2;
  return rot === 90 ? { w: h, h: w } : { w, h };
}

/** Phase 3: persisted layout template. */
export type SheetTemplate = {
  id: string;
  name: string;
  sheetW: number;
  sheetH: number;
  gripper: number;
  products: ProductDef[];
  placements: Placement[];
  createdAt: number;
};
