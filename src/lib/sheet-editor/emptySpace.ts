// Phase 2 — Empty space extraction & per-product fit hints.
// Uses a grid bitmap at SNAP_IN resolution to find the largest empty
// rectangle, repeatedly. For each free rect we suggest the product
// preset that yields the most ups (rotation considered).

import { SNAP_IN } from "./geometry";
import { placementSize, type ProductDef, type SheetState, type Rotation } from "./types";

export type FreeRect = { x: number; y: number; w: number; h: number };
export type FitHint = {
  rect: FreeRect;
  productId: string;
  rotation: Rotation;
  count: number;        // total pieces that fit (cols * rows)
  cols: number;
  rows: number;
  pieceW: number;       // rendered piece size in this rotation
  pieceH: number;
};

const EPS = 1e-4;

function buildOccupancy(state: SheetState, sheetW: number, sheetH: number, gripper: number, bleed = 0) {
  const cols = Math.max(1, Math.round(sheetW / SNAP_IN));
  const rows = Math.max(1, Math.round(sheetH / SNAP_IN));
  const grid: Uint8Array = new Uint8Array(cols * rows);
  // mark gripper
  const gRows = Math.min(rows, Math.round(gripper / SNAP_IN));
  for (let r = 0; r < gRows; r++) for (let c = 0; c < cols; c++) grid[r * cols + c] = 1;
  // mark placements
  for (const pl of state.placements) {
    const prod = state.products.find((p) => p.id === pl.productId);
    if (!prod) continue;
    const sz = placementSize(prod, pl.rotation, bleed);
    const x0 = Math.max(0, Math.floor((pl.x + EPS) / SNAP_IN));
    const y0 = Math.max(0, Math.floor((pl.y + EPS) / SNAP_IN));
    const x1 = Math.min(cols, Math.ceil((pl.x + sz.w - EPS) / SNAP_IN));
    const y1 = Math.min(rows, Math.ceil((pl.y + sz.h - EPS) / SNAP_IN));
    for (let r = y0; r < y1; r++) for (let c = x0; c < x1; c++) grid[r * cols + c] = 1;
  }
  return { grid, cols, rows };
}

/** Maximal rectangle of 0-cells via histogram method. */
function largestEmptyRect(grid: Uint8Array, cols: number, rows: number): { x: number; y: number; w: number; h: number; area: number } | null {
  const heights = new Int32Array(cols);
  let best = { x: 0, y: 0, w: 0, h: 0, area: 0 };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) heights[c] = grid[r * cols + c] === 0 ? heights[c] + 1 : 0;
    // largest rect in histogram
    const stack: number[] = [];
    for (let c = 0; c <= cols; c++) {
      const h = c === cols ? 0 : heights[c];
      while (stack.length && heights[stack[stack.length - 1]] > h) {
        const top = stack.pop()!;
        const height = heights[top];
        const width = stack.length === 0 ? c : c - stack[stack.length - 1] - 1;
        const area = height * width;
        if (area > best.area) {
          const left = stack.length === 0 ? 0 : stack[stack.length - 1] + 1;
          best = { x: left, y: r - height + 1, w: width, h: height, area };
        }
      }
      stack.push(c);
    }
  }
  if (best.area === 0) return null;
  return best;
}

/** Extract up to maxHints non-overlapping free rectangles, largest first. */
export function extractFreeRects(state: SheetState, sheetW: number, sheetH: number, gripper: number, maxHints = 6, minCellArea = 4): FreeRect[] {
  const { grid, cols, rows } = buildOccupancy(state, sheetW, sheetH, gripper);
  const out: FreeRect[] = [];
  for (let i = 0; i < maxHints; i++) {
    const r = largestEmptyRect(grid, cols, rows);
    if (!r || r.area < minCellArea) break;
    out.push({ x: r.x * SNAP_IN, y: r.y * SNAP_IN, w: r.w * SNAP_IN, h: r.h * SNAP_IN });
    // mark consumed so next iteration finds the next biggest
    for (let rr = r.y; rr < r.y + r.h; rr++) for (let cc = r.x; cc < r.x + r.w; cc++) grid[rr * cols + cc] = 1;
  }
  return out;
}

/** For each free rect, return best-fit hint among products (max count). */
export function buildFitHints(state: SheetState, sheetW: number, sheetH: number, gripper: number, maxHints = 6): FitHint[] {
  if (state.products.length === 0) return [];
  const rects = extractFreeRects(state, sheetW, sheetH, gripper, maxHints);
  const hints: FitHint[] = [];
  for (const rect of rects) {
    let best: FitHint | null = null;
    for (const prod of state.products) {
      for (const rot of [0, 90] as Rotation[]) {
        const sz = placementSize(prod, rot, 0);
        if (sz.w > rect.w + EPS || sz.h > rect.h + EPS) continue;
        const cs = Math.floor((rect.w + EPS) / sz.w);
        const rs = Math.floor((rect.h + EPS) / sz.h);
        const count = cs * rs;
        if (count <= 0) continue;
        if (!best || count > best.count || (count === best.count && sz.w * sz.h > best.pieceW * best.pieceH)) {
          best = { rect, productId: prod.id, rotation: rot, count, cols: cs, rows: rs, pieceW: sz.w, pieceH: sz.h };
        }
      }
    }
    if (best) hints.push(best);
  }
  return hints;
}
