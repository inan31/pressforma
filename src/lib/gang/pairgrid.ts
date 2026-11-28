// Paired grid for two-sided gang work (back-to-back / work-and-turn), shared by auto and manual gang.
import type { Layout } from "./compute";

export type GridJob = { id: string; w: number; h: number };

/**
 * Fixed grid for two-sided work (like a magazine forma): every cell of a job faces the same way,
 * jobs sit in rows top to bottom in order, and the same input always gives the same layout.
 * Each job's orientation is chosen once (prefer upright, then fewest turned jobs, then least height).
 */
export function gridImpose(W: number, H: number, jobs: GridJob[], cells: Record<string, number>, alignRight = false, gap = 0): Layout | null {
  const n = jobs.length;
  const combos: boolean[][] = [];
  if (n <= 6) for (let mask = 0; mask < 1 << n; mask++) combos.push(jobs.map((_, i) => !!(mask & (1 << i))));
  else { combos.push(jobs.map(() => false)); combos.push(jobs.map(() => true)); }
  let best: { L: Layout; turned: number; height: number } | null = null;
  for (const turn of combos) {
    const placed: Layout["placed"] = [];
    const free: Layout["free"] = [];
    let y = 0, x = 0, rowH = 0, prevKey = "", ok = true, rowStart = 0;
    const closeRow = () => {
      const left = W - x;
      if (rowH > 0 && left > 0.05) {
        // work-and-turn: push the row against the centre line so each A sits right next to its B
        if (alignRight) { for (let q = rowStart; q < placed.length; q++) placed[q].x += left; free.push({ x: 0, y, w: left, h: rowH }); }
        else free.push({ x, y, w: left, h: rowH });
      }
      y += rowH + (rowH > 0 ? gap : 0); x = 0; rowH = 0; rowStart = placed.length;
    };
    jobs.forEach((j, i) => {
      if (!ok) return;
      const w = turn[i] ? j.h : j.w, h = turn[i] ? j.w : j.h;
      if (w > W + 1e-6) { ok = false; return; }
      const key = `${w}x${h}`;
      if (key !== prevKey) closeRow(); // a new size always starts a fresh row → clean straight cuts
      prevKey = key;
      for (let k = 0; k < cells[j.id]; k++) {
        if (x + w > W + 1e-6) closeRow();
        if (y + h > H + 1e-6) { ok = false; return; }
        placed.push({ x, y, w, h, itemId: j.id, rotated: turn[i] });
        x += w + gap; rowH = Math.max(rowH, h);
      }
    });
    if (!ok) continue;
    closeRow();
    if (H - y + gap > 0.05) free.push({ x: 0, y: y - gap, w: W, h: H - y + gap });
    const turned = turn.filter(Boolean).length;
    const usedArea = placed.reduce((a, p) => a + p.w * p.h, 0);
    const L: Layout = { placed, free, usedArea, areaW: W, areaH: H, util: (usedArea / (W * H)) * 100, missing: 0 };
    if (!best || turned < best.turned || (turned === best.turned && y < best.height - 1e-6)) best = { L, turned, height: y };
  }
  if (!best) return null;
  // pair numbers in reading order
  best.L.placed.forEach((p, i) => { p.pair = i + 1; });
  return best.L;
}

/** Mirror left↔right (what the sheet looks like after it is turned side-to-side). */
export function mirror(L: Layout, W: number, side?: (s?: "A" | "B") => "A" | "B" | undefined): Layout {
  return {
    ...L,
    placed: L.placed.map((p) => ({ ...p, x: W - p.x - p.w, side: side ? side(p.side) : p.side, mirrored: !p.mirrored })),
    free: L.free.map((f) => ({ ...f, x: W - f.x - f.w })),
  };
}

/** Mirror top↔bottom (what the sheet looks like after head-to-foot tumble / 2-Gripper). */
export function mirrorVertical(L: Layout, H: number, side?: (s?: "A" | "B") => "A" | "B" | undefined): Layout {
  return {
    ...L,
    placed: L.placed.map((p) => ({ ...p, y: H - p.y - p.h, side: side ? side(p.side) : p.side, tumbled: !p.tumbled })),
    free: L.free.map((f) => ({ ...f, y: H - f.y - f.h })),
  };
}

/**
 * Front + back layouts for a two-sided sheet:
 * - b2b (Sheetwise): full sheet front (A), mirrored full sheet back (B) on separate plates.
 * - wt (Work-and-Turn): A in left half against centre, B mirrored right on one plate; flip side-to-side.
 * - wtumble (Work-and-Tumble / 2-Gripper): A in top half, B mirrored 180° in bottom half on one plate; flip top-to-bottom.
 */
export function twoSidedLayouts(W: number, H: number, jobs: GridJob[], ups: Record<string, number>, mode: "b2b" | "wt" | "wtumble", gap = 0, sharedBack = false): { front: Layout; back: Layout } | null {
  if (mode === "wt") {
    // Normally cells split A|A mirrored around the fold (ups must be even). With one
    // shared back design the right half is the common back, so odd counts work too.
    const halfCells: Record<string, number> = {};
    for (const j of jobs) halfCells[j.id] = sharedBack ? ups[j.id] : ups[j.id] / 2;
    if (jobs.some((j) => !sharedBack && (ups[j.id] / 2) % 1 !== 0)) return null;
    const half = gridImpose((W - gap) / 2, H, jobs, halfCells, true, gap);
    if (!half) return null;
    const A = half.placed.map((p) => ({ ...p, side: "A" as const }));
    const B = A.map((p) => ({ ...p, x: W - p.x - p.w, side: "B" as const, mirrored: true }));
    const free = [...half.free, ...half.free.map((f) => ({ ...f, x: W - f.x - f.w }))];
    const usedArea = half.usedArea * 2;
    const front: Layout = { placed: [...A, ...B], free, usedArea, areaW: W, areaH: H, util: (usedArea / (W * H)) * 100, missing: 0 };
    // after turning, the cell under A carries B on its back → same plate image
    return { front, back: mirror(front, W, (s) => (s === "A" ? "B" : "A")) };
  }
  if (mode === "wtumble") {
    const halfCells: Record<string, number> = {};
    for (const j of jobs) halfCells[j.id] = sharedBack ? ups[j.id] : ups[j.id] / 2;
    if (jobs.some((j) => !sharedBack && (ups[j.id] / 2) % 1 !== 0)) return null;
    const half = gridImpose(W, (H - gap) / 2, jobs, halfCells, false, gap);
    if (!half) return null;
    const A = half.placed.map((p) => ({ ...p, side: "A" as const }));
    const B = A.map((p) => ({ ...p, y: H - p.y - p.h, side: "B" as const, tumbled: true }));
    const free = [...half.free, ...half.free.map((f) => ({ ...f, y: H - f.y - f.h }))];
    const usedArea = half.usedArea * 2;
    const front: Layout = { placed: [...A, ...B], free, usedArea, areaW: W, areaH: H, util: (usedArea / (W * H)) * 100, missing: 0 };
    // after head-to-foot tumble, the cell under A carries B on its back → same plate image
    return { front, back: mirrorVertical(front, H, (s) => (s === "A" ? "B" : "A")) };
  }
  const L = gridImpose(W, H, jobs, ups, false, gap);
  if (!L) return null;
  const front: Layout = { ...L, placed: L.placed.map((p) => ({ ...p, side: "A" as const })) };
  return { front, back: mirror(front, W, () => "B") };
}
