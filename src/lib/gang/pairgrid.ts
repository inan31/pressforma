// Paired grid for two-sided gang work (back-to-back / work-and-turn), shared by auto and manual gang.
import type { Layout } from "./compute";

export type GridJob = { id: string; w: number; h: number };

/**
 * Fixed grid for two-sided work (like a magazine forma): every cell of a job faces the same way,
 * jobs sit in rows top to bottom in order, and the same input always gives the same layout.
 * Each job's orientation is chosen once (prefer upright, then fewest turned jobs, then least height).
 */
export function gridImpose(W: number, H: number, jobs: GridJob[], cells: Record<string, number>, alignRight = false): Layout | null {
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
      y += rowH; x = 0; rowH = 0; rowStart = placed.length;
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
        x += w; rowH = Math.max(rowH, h);
      }
    });
    if (!ok) continue;
    closeRow();
    if (H - y > 0.05) free.push({ x: 0, y, w: W, h: H - y });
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

