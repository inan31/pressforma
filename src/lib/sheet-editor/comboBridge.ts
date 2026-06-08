// Convert manual SheetState → synthetic ComboResult so the existing cost
// engine (costFromV2) keeps working unchanged. The "result" describes ONE
// master sheet layout repeated N times.

import type { ComboResult, ComboJob, ComboJobResult, PlacedRect } from "@/lib/combo";
import type { SheetState, Placement, ProductDef } from "./types";
import { placementSize } from "./types";
import type { CJob } from "@/components/combo/JobInputList";

const DEFAULT_BLEED = 0.125;

/** ProductDef[] + placements → CJob[] (for cost panel / quotation). */
export function productsToCJobs(products: ProductDef[]): CJob[] {
  return products.map((p) => ({
    id: p.id,
    name: p.name,
    pieceW: p.pieceW,
    pieceH: p.pieceH,
    qty: p.qtyNeeded,
    bleed: DEFAULT_BLEED,
    rotate: true,
    grain: "free",
    color: p.color,
    meta: p.meta,
    finishings: p.finishings,
  }));
}

/** Build a synthetic ComboResult from the manual sheet state. */
export function sheetStateToComboResult(args: {
  state: SheetState;
  sheet: { w: number; h: number; id: string; label: string };
  gripper: number;
  bleed?: number;
}): ComboResult | null {
  const { state, sheet, gripper, bleed = DEFAULT_BLEED } = args;
  if (state.products.length === 0) return null;

  // upsPerSheet by product
  const upsBy = new Map<string, number>();
  for (const pl of state.placements) {
    upsBy.set(pl.productId, (upsBy.get(pl.productId) ?? 0) + 1);
  }

  // Sheets needed per product (only counts those with qty>0 and ups>0)
  let totalSheets = 0;
  for (const p of state.products) {
    const ups = upsBy.get(p.id) ?? 0;
    if (ups <= 0 || p.qtyNeeded <= 0) continue;
    totalSheets = Math.max(totalSheets, Math.ceil(p.qtyNeeded / ups));
  }
  if (totalSheets === 0 && state.placements.length > 0) totalSheets = 1;
  if (totalSheets === 0) return null;

  // Rects (for diagram) — one master sheet layout
  const rectsFor = (prodId: string): PlacedRect[] => {
    return state.placements
      .filter((p) => p.productId === prodId)
      .map((p) => {
        const prod = state.products.find((d) => d.id === p.productId)!;
        const sz = placementSize(prod, p.rotation, bleed);
        return {
          jobId: prod.id,
          x: p.x,
          y: p.y,
          w: sz.w,
          h: sz.h,
          rotated: p.rotation === 90,
        };
      });
  };

  // Used area for utilization
  const usedArea = state.placements.reduce((acc, p) => {
    const prod = state.products.find((d) => d.id === p.productId);
    if (!prod) return acc;
    const sz = placementSize(prod, p.rotation, bleed);
    return acc + sz.w * sz.h;
  }, 0);
  const sheetArea = sheet.w * sheet.h;
  const utilizationPct = sheetArea > 0 ? (usedArea / sheetArea) * 100 : 0;

  const perJob: ComboJobResult[] = state.products.map((p) => {
    const ups = upsBy.get(p.id) ?? 0;
    const rects = rectsFor(p.id);
    const job: ComboJob = {
      id: p.id,
      name: p.name,
      pieceW: p.pieceW,
      pieceH: p.pieceH,
      qty: p.qtyNeeded,
      bleed,
      rotate: true,
      grain: "free",
      color: p.color,
    };
    const produced = ups * totalSheets;
    const minY = rects.length ? Math.min(...rects.map((r) => r.y)) : gripper;
    const maxY = rects.length ? Math.max(...rects.map((r) => r.y + r.h)) : gripper;
    return {
      job,
      upsPerSheet: ups,
      rotated: rects.length > 0 && rects[0].rotated,
      sheetsNeeded: ups > 0 ? totalSheets : 0,
      surplus: Math.max(0, produced - p.qtyNeeded),
      rects,
      bandY: minY,
      bandH: Math.max(0, maxY - minY),
      areaPct: 0,
      allocatedCost: 0,
      unitCost: 0,
    };
  });

  const stock = { id: sheet.id, w: sheet.w, h: sheet.h, label: sheet.label };
  const placementsFlat = perJob.flatMap((p) => p.rects);

  return {
    perJob,
    totalSheets,
    utilizationPct,
    wastePct: Math.max(0, 100 - utilizationPct),
    usableW: sheet.w,
    usableH: Math.max(0, sheet.h - gripper),
    usableY: gripper,
    fitsAll: true,
    unusedBandH: 0,
    warnings: [],
    chosenStock: stock,
    sheets: Array.from({ length: totalSheets }, () => ({
      stockId: stock.id,
      stockW: stock.w,
      stockH: stock.h,
      gripper,
      placements: placementsFlat.map((r) => ({
        jobId: r.jobId, x: r.x, y: r.y, w: r.w, h: r.h, rotated: r.rotated,
      })),
      utilizationPct,
    })),
    cutSequence: { lines: [] },
    strips: [],
    unfitted: [],
  };
}
