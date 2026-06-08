// Phase 4 — Auto-arrange suggestion.
// Takes the current SheetState, runs the existing guillotine packer
// (calcCombo) over each product's pieceW×pieceH using qtyNeeded as demand,
// then converts the resulting first-sheet placements back into our editor's
// Placement[] format. Returns a suggested SheetState plus stats.

import { calcCombo, type ComboJob } from "@/lib/combo";
import type { Placement, ProductDef, SheetState } from "./types";
import { placementSize } from "./types";

export type ArrangeSuggestion = {
  placements: Placement[];
  utilizationPct: number;
  totalSheets: number;
  upsBy: Record<string, number>;
};

export function suggestArrangement(args: {
  state: SheetState;
  sheetW: number;
  sheetH: number;
  gripper: number;
}): ArrangeSuggestion | null {
  const { state, sheetW, sheetH, gripper } = args;
  const eligible = state.products.filter((p) => p.qtyNeeded > 0);
  if (eligible.length === 0) return null;

  const jobs: ComboJob[] = eligible.map((p) => ({
    id: p.id,
    name: p.name,
    pieceW: p.pieceW,
    pieceH: p.pieceH,
    qty: p.qtyNeeded,
    bleed: 0,
    rotate: true,
    grain: "free",
    color: p.color,
  }));

  let result;
  try {
    result = calcCombo({ sheetW, sheetH, gripper, jobs });
  } catch {
    return null;
  }

  const firstSheet = result.sheets?.[0];
  if (!firstSheet || firstSheet.placements.length === 0) return null;

  const placements: Placement[] = firstSheet.placements.map((pl, i) => {
    const prod = state.products.find((p) => p.id === pl.jobId);
    if (!prod) {
      return {
        id: `pl-sug-${Date.now()}-${i}`,
        productId: pl.jobId,
        x: pl.x,
        y: pl.y,
        rotation: pl.rotated ? 90 : 0,
      };
    }
    return {
      id: `pl-sug-${Date.now()}-${i}`,
      productId: prod.id,
      x: pl.x,
      y: pl.y,
      rotation: pl.rotated ? 90 : 0,
    };
  });

  const upsBy: Record<string, number> = {};
  for (const pl of placements) upsBy[pl.productId] = (upsBy[pl.productId] ?? 0) + 1;

  return {
    placements,
    utilizationPct: Math.round(result.utilizationPct),
    totalSheets: result.totalSheets,
    upsBy,
  };
}

export function utilizationOf(
  state: SheetState,
  sheetW: number,
  sheetH: number,
): number {
  const sheetArea = sheetW * sheetH;
  if (sheetArea <= 0) return 0;
  const used = state.placements.reduce((acc, pl) => {
    const prod = state.products.find((p) => p.id === pl.productId);
    if (!prod) return acc;
    const sz = placementSize(prod, pl.rotation, 0);
    return acc + sz.w * sz.h;
  }, 0);
  return Math.round((used / sheetArea) * 100);
}

export function currentSheetsNeeded(state: SheetState): number {
  const upsBy = new Map<string, number>();
  for (const pl of state.placements) upsBy.set(pl.productId, (upsBy.get(pl.productId) ?? 0) + 1);
  let total = 0;
  for (const p of state.products) {
    const ups = upsBy.get(p.id) ?? 0;
    if (ups <= 0 || p.qtyNeeded <= 0) continue;
    total = Math.max(total, Math.ceil(p.qtyNeeded / ups));
  }
  return total;
}
