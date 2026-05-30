// Guillotine strip packer — press-friendly multi-job nesting.
//
// 3-level layout:
//   1) Horizontal cuts split the usable sheet into STRIPS.
//   2) Vertical cuts inside each strip split it into COLUMNS.
//   3) Horizontal cuts inside each column split it into CELLS (same job stacked).
//
// Every layout this produces can be cut on a real guillotine cutter — no
// freeform jigsaw placements. That is the whole point.

import type { NestInput, NestResult, Placement, SheetResult, PerJobResult, Stock, NestJob } from "./nesting";

type StripCol = {
  x: number;
  w: number;
  jobId: string;
  pieceW: number;
  pieceH: number; // outer (with bleed+kerf)
  rotated: boolean;
  rows: number; // how many pieces stacked vertically in this column
};

type Strip = {
  y: number;
  h: number; // strip height (= tallest piece in strip)
  cols: StripCol[];
  remainW: number; // unused width on the right
};

function outer(j: NestJob, kerf: number, rot: boolean) {
  const baseW = j.pieceW + j.bleed * 2 + kerf;
  const baseH = j.pieceH + j.bleed * 2 + kerf;
  return rot ? { w: baseH, h: baseW } : { w: baseW, h: baseH };
}

function canRotate(j: NestJob) {
  return j.rotate && j.grain === "free";
}

/** Choose orientation that fits in maxW × maxH and gives the SMALLER side
 *  for stacking efficiency. Returns null if neither fits. */
function fitOrientation(j: NestJob, kerf: number, maxW: number, maxH: number) {
  const orientations: { rot: boolean; w: number; h: number }[] = [];
  const n = outer(j, kerf, false);
  if (n.w <= maxW && n.h <= maxH) orientations.push({ rot: false, ...n });
  if (canRotate(j)) {
    const r = outer(j, kerf, true);
    if (r.w <= maxW && r.h <= maxH) orientations.push({ rot: true, ...r });
  }
  if (orientations.length === 0) return null;
  // Prefer orientation that wastes less in this band.
  orientations.sort((a, b) => a.h - b.h);
  return orientations[0];
}

function packGuillotineSheet(
  stock: Stock,
  jobs: NestJob[],
  gripper: number,
  kerf: number
): { placements: Placement[]; ups: Map<string, number>; rotatedFirst: Map<string, boolean>; unfittedJobs: string[]; strips: Strip[] } {
  const usableX = 0;
  const usableY = gripper;
  const usableW = stock.w;
  const usableH = Math.max(0, stock.h - gripper);

  const ups = new Map<string, number>(jobs.map((j) => [j.id, 0]));
  const rotatedFirst = new Map<string, boolean>(jobs.map((j) => [j.id, false]));
  const active = jobs.filter((j) => j.qty > 0 && j.pieceW > 0 && j.pieceH > 0);
  const failed = new Set<string>();

  // Pre-flight: jobs that can never fit on this stock
  for (const j of active) {
    if (!fitOrientation(j, kerf, usableW, usableH)) failed.add(j.id);
  }

  const strips: Strip[] = [];
  let cursorY = usableY;
  let remainH = usableH;

  // Score for "most underserved": higher qty per current ups → pick it.
  function pickJob(maxW: number, maxH: number): { job: NestJob; fit: { rot: boolean; w: number; h: number } } | null {
    let best: { job: NestJob; fit: { rot: boolean; w: number; h: number }; score: number } | null = null;
    for (const j of active) {
      if (failed.has(j.id)) continue;
      const fit = fitOrientation(j, kerf, maxW, maxH);
      if (!fit) continue;
      const have = ups.get(j.id)!;
      const score = j.qty / Math.max(1, have);
      if (!best || score > best.score) best = { job: j, fit, score };
    }
    return best ? { job: best.job, fit: best.fit } : null;
  }

  // Build strips top-to-bottom
  while (remainH > 0) {
    const picked = pickJob(usableW, remainH);
    if (!picked) break;
    const stripH = picked.fit.h;
    const strip: Strip = { y: cursorY, h: stripH, cols: [], remainW: usableW };

    // First column = picked job, packed full-width as many pieces as fit
    const firstCols = Math.max(1, Math.floor(usableW / picked.fit.w));
    const firstColW = picked.fit.w; // each column is 1 piece wide
    // Actually we treat each "column" as one piece-wide so different jobs can share the strip.
    // Place picked job into N consecutive columns.
    for (let k = 0; k < firstCols; k++) {
      const colX = usableX + strip.cols.reduce((s, c) => s + c.w, 0);
      if (colX + picked.fit.w > usableX + usableW + 1e-6) break;
      const rows = Math.max(1, Math.floor(stripH / picked.fit.h));
      strip.cols.push({
        x: colX,
        w: picked.fit.w,
        jobId: picked.job.id,
        pieceW: picked.fit.w,
        pieceH: picked.fit.h,
        rotated: picked.fit.rot,
        rows,
      });
      if (ups.get(picked.job.id)! === 0) rotatedFirst.set(picked.job.id, picked.fit.rot);
      ups.set(picked.job.id, ups.get(picked.job.id)! + rows);
    }
    strip.remainW = usableW - strip.cols.reduce((s, c) => s + c.w, 0);

    // Fill remaining strip width with OTHER jobs whose chosen orientation fits height ≤ stripH
    while (strip.remainW > 0) {
      const filler = pickJob(strip.remainW, stripH);
      if (!filler) break;
      // Only allow fillers different from the dominant or that legitimately fit
      const colX = usableX + (usableW - strip.remainW);
      const colW = filler.fit.w;
      if (colW > strip.remainW + 1e-6) break;
      const rows = Math.max(1, Math.floor(stripH / filler.fit.h));
      strip.cols.push({
        x: colX,
        w: colW,
        jobId: filler.job.id,
        pieceW: colW,
        pieceH: filler.fit.h,
        rotated: filler.fit.rot,
        rows,
      });
      if (ups.get(filler.job.id)! === 0) rotatedFirst.set(filler.job.id, filler.fit.rot);
      ups.set(filler.job.id, ups.get(filler.job.id)! + rows);
      strip.remainW -= colW;
    }

    strips.push(strip);
    cursorY += stripH;
    remainH -= stripH;
  }

  // Emit placements from strips
  const placements: Placement[] = [];
  for (const s of strips) {
    for (const c of s.cols) {
      for (let r = 0; r < c.rows; r++) {
        placements.push({
          jobId: c.jobId,
          x: c.x,
          y: s.y + r * c.pieceH,
          w: c.pieceW,
          h: c.pieceH,
          rotated: c.rotated,
        });
      }
    }
  }

  // Final fail list = jobs that ended with 0 ups
  for (const j of active) {
    if ((ups.get(j.id) ?? 0) === 0) failed.add(j.id);
  }

  return { placements, ups, rotatedFirst, unfittedJobs: [...failed], strips };
}

function sheetUtilization(placements: Placement[], W: number, H: number) {
  if (W <= 0 || H <= 0) return 0;
  const used = placements.reduce((s, p) => s + p.w * p.h, 0);
  return (used / (W * H)) * 100;
}

export type GuillotineExtras = {
  strips: Strip[];
};

export function nestJobsGuillotine(input: NestInput): NestResult & GuillotineExtras {
  const stocks = input.stocks.filter((s) => s.w > 0 && s.h > 0);
  if (stocks.length === 0) {
    return {
      chosenStock: { id: "none", w: 0, h: 0 },
      sheets: [],
      totalSheets: 0,
      perJob: [],
      unfitted: input.jobs.map((j) => ({ jobId: j.id, jobName: j.name, reason: "No stock defined" })),
      utilizationPct: 0,
      wastePct: 100,
      strips: [],
    };
  }

  // Try each stock as-is and 90° rotated
  const candidates: Stock[] = [];
  for (const s of stocks) {
    candidates.push(s);
    if (s.w !== s.h) candidates.push({ id: s.id + "-rot", w: s.h, h: s.w, label: (s.label ?? "") + " (90°)" });
  }

  let best: {
    stock: Stock;
    packed: ReturnType<typeof packGuillotineSheet>;
    sheetsNeeded: number;
    util: number;
    waste: number;
  } | null = null;

  for (const stock of candidates) {
    const packed = packGuillotineSheet(stock, input.jobs, input.gripper, input.kerf);
    let sheets = 0;
    for (const j of input.jobs) {
      const u = packed.ups.get(j.id) ?? 0;
      if (u > 0) sheets = Math.max(sheets, Math.ceil(j.qty / u));
    }
    if (sheets === 0 && packed.placements.length > 0) sheets = 1;
    const util = sheetUtilization(packed.placements, stock.w, stock.h);
    const usefulArea = input.jobs.reduce((s, j) => {
      const u = packed.ups.get(j.id) ?? 0;
      return s + u * j.pieceW * j.pieceH;
    }, 0);
    const waste = sheets * stock.w * stock.h - sheets * usefulArea;

    if (
      !best ||
      packed.unfittedJobs.length < best.packed.unfittedJobs.length ||
      (packed.unfittedJobs.length === best.packed.unfittedJobs.length && waste < best.waste)
    ) {
      best = { stock, packed, sheetsNeeded: sheets, util, waste };
    }
  }

  if (!best) {
    return {
      chosenStock: stocks[0],
      sheets: [],
      totalSheets: 0,
      perJob: [],
      unfitted: input.jobs.map((j) => ({ jobId: j.id, jobName: j.name, reason: "No fit" })),
      utilizationPct: 0,
      wastePct: 100,
      strips: [],
    };
  }

  const { stock, packed, sheetsNeeded, util } = best;

  const perJob: PerJobResult[] = input.jobs.map((j) => {
    const u = packed.ups.get(j.id) ?? 0;
    const produced = u * sheetsNeeded;
    return {
      jobId: j.id,
      upsPerSheet: u,
      sheetsUsed: u > 0 ? sheetsNeeded : 0,
      produced,
      surplus: Math.max(0, produced - j.qty),
      rotated: packed.rotatedFirst.get(j.id) ?? false,
    };
  });

  const unfitted = packed.unfittedJobs.map((id) => {
    const j = input.jobs.find((x) => x.id === id)!;
    return { jobId: j.id, jobName: j.name, reason: "Did not fit in any strip" };
  });

  const sheets: SheetResult[] = [];
  for (let i = 0; i < sheetsNeeded; i++) {
    sheets.push({
      stockId: stock.id,
      stockW: stock.w,
      stockH: stock.h,
      gripper: input.gripper,
      placements: packed.placements,
      utilizationPct: util,
    });
  }

  return {
    chosenStock: stock,
    sheets,
    totalSheets: sheetsNeeded,
    perJob,
    unfitted,
    utilizationPct: util,
    wastePct: Math.max(0, 100 - util),
    strips: packed.strips,
  };
}

export type { Strip, StripCol };
