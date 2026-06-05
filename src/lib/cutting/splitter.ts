// Paper Cutting Algorithm
// ------------------------
// Given a sheet (w × h in inches), enumerate practical cut plans:
//   • Halving chain    — repeatedly cut the longer side in half (BD A-series rule)
//   • N-way grids      — split into cols × rows for a given piece count
//   • Auto             — combine both into a curated list
//
// Each plan returns rows × cols of identical pieces (no nesting / mixed sizes).
// Pure functions, no React, fully unit-testable.

import { matchAseries } from "./aseries";

export type CutAxis = "vertical" | "horizontal"; // vertical = cut along width (produces narrower pieces side-by-side)

export type CutPlan = {
  /** Source sheet size (inches) */
  sheetW: number;
  sheetH: number;
  /** Grid */
  cols: number;
  rows: number;
  /** Resulting piece size (inches) */
  pieceW: number;
  pieceH: number;
  /** cols * rows */
  pieces: number;
  /** "halving" if obtained by repeatedly halving, else "grid" */
  kind: "halving" | "grid" | "custom";
  /** For halving: list of axes used in order. Empty for grid. */
  halvingPath?: CutAxis[];
  /** A-series label if piece matches one */
  aseries: string | null;
  /** Stable id for React keys / dedup */
  key: string;
};

const round = (n: number) => Math.round(n * 1000) / 1000;

function buildPlan(opts: {
  sheetW: number;
  sheetH: number;
  cols: number;
  rows: number;
  kind: CutPlan["kind"];
  halvingPath?: CutAxis[];
}): CutPlan {
  const { sheetW, sheetH, cols, rows, kind, halvingPath } = opts;
  const pieceW = round(sheetW / cols);
  const pieceH = round(sheetH / rows);
  return {
    sheetW,
    sheetH,
    cols,
    rows,
    pieceW,
    pieceH,
    pieces: cols * rows,
    kind,
    halvingPath,
    aseries: matchAseries(pieceW, pieceH),
    key: `${kind}-${cols}x${rows}-${pieceW}x${pieceH}`,
  };
}

// -----------------------------------------------------------------------------
// B1. Recursive halving
// -----------------------------------------------------------------------------

/**
 * Generate all halving plans up to `maxDepth` halvings (default 4 → up to 16 pcs).
 * Two strategies are tried at each depth:
 *   • halve the longer side   (canonical BD A-series chain)
 *   • halve the shorter side  (alternate orientation, e.g. 18×23 → 9×23)
 * Returns one entry per distinct (cols × rows) shape, sorted by piece count asc.
 */
export function enumerateHalvings(
  sheetW: number,
  sheetH: number,
  maxDepth = 4,
): CutPlan[] {
  const seen = new Map<string, CutPlan>();

  // BFS over (cols, rows) starting at (1,1)
  type Node = { cols: number; rows: number; path: CutAxis[] };
  const queue: Node[] = [{ cols: 1, rows: 1, path: [] }];

  while (queue.length) {
    const { cols, rows, path } = queue.shift()!;
    if (path.length > 0) {
      const plan = buildPlan({
        sheetW,
        sheetH,
        cols,
        rows,
        kind: "halving",
        halvingPath: path,
      });
      const dedupKey = `${plan.cols}x${plan.rows}`;
      if (!seen.has(dedupKey)) seen.set(dedupKey, plan);
    }
    if (path.length >= maxDepth) continue;

    const pieceW = sheetW / cols;
    const pieceH = sheetH / rows;

    // Option A: cut piece along its width (vertical cut → doubles cols)
    queue.push({ cols: cols * 2, rows, path: [...path, "vertical"] });
    // Option B: cut piece along its height (horizontal cut → doubles rows)
    queue.push({ cols, rows: rows * 2, path: [...path, "horizontal"] });

    // (We let the dedup map collapse equivalent shapes regardless of path.)
    void pieceW; void pieceH;
  }

  return [...seen.values()].sort((a, b) => a.pieces - b.pieces);
}

// -----------------------------------------------------------------------------
// B2. N-way grid enumeration
// -----------------------------------------------------------------------------

/** All (cols, rows) pairs whose product equals n. */
function factorPairs(n: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let c = 1; c <= n; c++) {
    if (n % c === 0) out.push([c, n / c]);
  }
  return out;
}

/**
 * Enumerate all grids that split sheet into exactly `n` pieces.
 * Returns each (cols × rows) combination — visualizer will draw all of them.
 */
export function enumerateGrids(sheetW: number, sheetH: number, n: number): CutPlan[] {
  if (n < 1) return [];
  return factorPairs(n).map(([cols, rows]) =>
    buildPlan({ sheetW, sheetH, cols, rows, kind: "grid" }),
  );
}

// -----------------------------------------------------------------------------
// B3. Auto mode — curated list
// -----------------------------------------------------------------------------

const MIN_PIECE_IN = 3; // anything smaller is considered not useful

/**
 * Auto mode: halving chain + popular grids (3, 5, 6, 9, 12) that produce
 * pieces ≥ MIN_PIECE_IN on both axes. Sorted by piece count ascending.
 */
export function enumerateAuto(sheetW: number, sheetH: number): CutPlan[] {
  const halvings = enumerateHalvings(sheetW, sheetH, 5);
  const gridCounts = [3, 5, 6, 9, 12, 16, 20, 24, 32];
  const grids = gridCounts.flatMap((n) => enumerateGrids(sheetW, sheetH, n));

  const all = [...halvings, ...grids].filter(
    (p) => p.pieceW >= MIN_PIECE_IN && p.pieceH >= MIN_PIECE_IN,
  );

  // dedup by (cols, rows)
  const seen = new Map<string, CutPlan>();
  for (const p of all) {
    const k = `${p.cols}x${p.rows}`;
    if (!seen.has(k)) seen.set(k, p);
  }
  return [...seen.values()].sort(
    (a, b) => a.pieces - b.pieces || b.pieceW * b.pieceH - a.pieceW * a.pieceH,
  );
}

// -----------------------------------------------------------------------------
// B4. Custom grid
// -----------------------------------------------------------------------------

export function customGrid(sheetW: number, sheetH: number, cols: number, rows: number): CutPlan {
  return buildPlan({ sheetW, sheetH, cols, rows, kind: "custom" });
}
