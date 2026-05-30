// Combo Calculator — strip-based packing for multi-job combo printing.
// Each job gets a horizontal band on the sheet, sized to its piece height.
// Within a band, pieces are tiled in a grid (best orientation chosen).

export type ComboJob = {
  id: string;
  name: string;
  pieceW: number; // mm
  pieceH: number; // mm
  qty: number;
  bleed: number; // mm
  rotate: boolean; // rotation allowed
  color: string; // hex for swatch
};

export type ComboInput = {
  sheetW: number;
  sheetH: number;
  gripper: number;
  jobs: ComboJob[];
};

export type PlacedRect = {
  jobId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotated: boolean;
};

export type ComboJobResult = {
  job: ComboJob;
  upsPerSheet: number;
  rotated: boolean; // whether tiles are rotated
  sheetsNeeded: number;
  surplus: number; // extra pieces produced
  rects: PlacedRect[]; // tile rects in mm coords on sheet
  bandY: number;
  bandH: number;
};

export type ComboResult = {
  perJob: ComboJobResult[];
  totalSheets: number;
  utilizationPct: number;
  wastePct: number;
  usableW: number;
  usableH: number;
  usableY: number; // top of usable area (after gripper)
  fitsAll: boolean;
  unusedBandH: number;
  warnings: string[];
};

function tileBand(bandW: number, bandH: number, w: number, h: number) {
  if (w <= 0 || h <= 0) return { cols: 0, rows: 0 };
  const cols = Math.floor(bandW / w);
  const rows = Math.floor(bandH / h);
  return { cols, rows };
}

// best orientation for a strip of given width and free height; returns max
// rows-of-1 (per-strip height = pieceH) ups within a single band.
function bestFitInWidth(
  pieceW: number,
  pieceH: number,
  bleed: number,
  bandW: number,
  rotate: boolean
) {
  const w = pieceW + bleed * 2;
  const h = pieceH + bleed * 2;
  // normal: band height = h, cols across width
  const normalCols = Math.floor(bandW / w);
  const rotCols = rotate ? Math.floor(bandW / h) : 0;
  const normalUps = normalCols; // 1 row in its own band
  const rotUps = rotCols;
  if (rotate && rotUps > normalUps) {
    return { rotated: true, bandH: w, cols: rotCols, tileW: h, tileH: w };
  }
  return { rotated: false, bandH: h, cols: normalCols, tileW: w, tileH: h };
}

export function calcCombo(input: ComboInput): ComboResult {
  const warnings: string[] = [];
  const usableW = input.sheetW;
  const usableY = input.gripper;
  const usableH = input.sheetH - input.gripper;
  const totalArea = input.sheetW * input.sheetH;
  const usableArea = usableW * usableH;

  // Sort jobs by height descending to fit big strips first (better packing)
  const ordered = [...input.jobs].sort((a, b) => {
    const ah = Math.max(a.pieceH, a.rotate ? a.pieceW : 0);
    const bh = Math.max(b.pieceH, b.rotate ? b.pieceW : 0);
    return bh - ah;
  });

  const perJob: ComboJobResult[] = [];
  let cursorY = usableY;
  let usedArea = 0;
  let fitsAll = true;

  for (const job of ordered) {
    if (job.qty <= 0 || job.pieceW <= 0 || job.pieceH <= 0) {
      warnings.push(`${job.name}: invalid dimensions or quantity`);
      continue;
    }
    const remainingH = input.sheetH - cursorY;
    // pick best orientation that fits remaining height
    const optA = bestFitInWidth(job.pieceW, job.pieceH, job.bleed, usableW, job.rotate);
    let chosen = optA;
    // also consider opposite if rotation allowed and fits better in remaining height
    if (job.rotate) {
      const optB = {
        rotated: !optA.rotated,
        bandH: optA.rotated ? job.pieceH + job.bleed * 2 : job.pieceW + job.bleed * 2,
        cols: 0,
        tileW: 0,
        tileH: 0,
      };
      const w2 = optA.rotated ? job.pieceW + job.bleed * 2 : job.pieceH + job.bleed * 2;
      const h2 = optA.rotated ? job.pieceH + job.bleed * 2 : job.pieceW + job.bleed * 2;
      optB.cols = Math.floor(usableW / w2);
      optB.tileW = w2;
      optB.tileH = h2;
      // pick whichever fits remaining height and yields more ups
      const aFits = optA.bandH <= remainingH;
      const bFits = optB.bandH <= remainingH;
      if (!aFits && bFits) chosen = optB;
      else if (aFits && bFits && optB.cols > optA.cols) chosen = optB;
    }

    if (chosen.bandH > remainingH || chosen.cols <= 0) {
      // doesn't fit on this sheet — mark and skip
      warnings.push(`${job.name}: doesn't fit remaining sheet area`);
      fitsAll = false;
      perJob.push({
        job,
        upsPerSheet: 0,
        rotated: chosen.rotated,
        sheetsNeeded: 0,
        surplus: 0,
        rects: [],
        bandY: cursorY,
        bandH: 0,
      });
      continue;
    }

    const rects: PlacedRect[] = [];
    for (let c = 0; c < chosen.cols; c++) {
      rects.push({
        jobId: job.id,
        x: c * chosen.tileW,
        y: cursorY,
        w: chosen.tileW,
        h: chosen.tileH,
        rotated: chosen.rotated,
      });
    }
    const ups = chosen.cols;
    const sheets = Math.max(1, Math.ceil(job.qty / ups));
    perJob.push({
      job,
      upsPerSheet: ups,
      rotated: chosen.rotated,
      sheetsNeeded: sheets,
      surplus: 0, // will be computed after total
      rects,
      bandY: cursorY,
      bandH: chosen.bandH,
    });
    cursorY += chosen.bandH;
    usedArea += chosen.cols * chosen.tileW * chosen.tileH;
  }

  // Reorder result back to original job order for display
  perJob.sort(
    (a, b) =>
      input.jobs.findIndex((j) => j.id === a.job.id) -
      input.jobs.findIndex((j) => j.id === b.job.id)
  );

  const totalSheets = perJob.reduce((m, r) => Math.max(m, r.sheetsNeeded), 0);
  // surplus = ups*totalSheets - required qty
  for (const r of perJob) {
    if (r.upsPerSheet > 0) r.surplus = Math.max(0, r.upsPerSheet * totalSheets - r.job.qty);
  }

  const utilizationPct = totalArea > 0 ? (usedArea / totalArea) * 100 : 0;
  const wastePct = Math.max(0, 100 - utilizationPct);

  return {
    perJob,
    totalSheets,
    utilizationPct,
    wastePct,
    usableW,
    usableH,
    usableY,
    fitsAll,
    unusedBandH: Math.max(0, input.sheetH - cursorY),
    warnings,
  };
}

export const JOB_COLORS = [
  "#7c3aed",
  "#f59e0b",
  "#06b6d4",
  "#ec4899",
  "#10b981",
  "#ef4444",
  "#8b5cf6",
  "#3b82f6",
];
