// True 2D bin-packing (MAXRECTS-BSSF) for combo printing.
// Strategy: pack ONE base sheet layout proportional to job quantities,
// then repeat that layout N times to fulfill demand (real press workflow).

export type Stock = {
  id: string;
  w: number; // mm
  h: number; // mm
  label?: string;
};

export type Grain = "free" | "long" | "short";

export type NestJob = {
  id: string;
  name: string;
  pieceW: number;
  pieceH: number;
  qty: number;
  bleed: number;
  grain: Grain;
  rotate: boolean;
  color: string;
};

export type NestInput = {
  stocks: Stock[];
  gripper: number;
  kerf: number;
  jobs: NestJob[];
};

export type Placement = {
  jobId: string;
  x: number;
  y: number;
  w: number; // outer (with bleed + kerf)
  h: number;
  rotated: boolean;
};

export type SheetResult = {
  stockId: string;
  stockW: number;
  stockH: number;
  gripper: number;
  placements: Placement[];
  utilizationPct: number;
};

export type PerJobResult = {
  jobId: string;
  upsPerSheet: number;
  sheetsUsed: number;
  produced: number;
  surplus: number;
  rotated: boolean;
};

export type NestResult = {
  chosenStock: Stock;
  sheets: SheetResult[];
  totalSheets: number;
  perJob: PerJobResult[];
  unfitted: { jobId: string; jobName: string; reason: string }[];
  utilizationPct: number;
  wastePct: number;
};

// ------- MaxRects bin -------

type FreeRect = { x: number; y: number; w: number; h: number };

class MaxRectsBin {
  free: FreeRect[] = [];
  placements: Placement[] = [];

  constructor(public w: number, public h: number, gripper: number) {
    const usableH = Math.max(0, h - gripper);
    if (usableH > 0 && w > 0) this.free.push({ x: 0, y: gripper, w, h: usableH });
  }

  insert(pW: number, pH: number, allowRotate: boolean):
    { x: number; y: number; w: number; h: number; rotated: boolean } | null {
    let best: { x: number; y: number; w: number; h: number; rotated: boolean; score: number } | null = null;
    const EPS = 1e-6;
    for (const r of this.free) {
      if (r.w + EPS >= pW && r.h + EPS >= pH) {
        const score = Math.min(r.w - pW, r.h - pH);
        if (!best || score < best.score)
          best = { x: r.x, y: r.y, w: pW, h: pH, rotated: false, score };
      }
      if (allowRotate && r.w + EPS >= pH && r.h + EPS >= pW) {
        const score = Math.min(r.w - pH, r.h - pW);
        if (!best || score < best.score)
          best = { x: r.x, y: r.y, w: pH, h: pW, rotated: true, score };
      }
    }
    if (!best) return null;
    this.splitFree({ x: best.x, y: best.y, w: best.w, h: best.h });
    return best;
  }

  private splitFree(used: { x: number; y: number; w: number; h: number }) {
    const next: FreeRect[] = [];
    for (const r of this.free) {
      if (!intersects(r, used)) {
        next.push(r);
        continue;
      }
      if (used.x > r.x) next.push({ x: r.x, y: r.y, w: used.x - r.x, h: r.h });
      if (used.x + used.w < r.x + r.w)
        next.push({
          x: used.x + used.w,
          y: r.y,
          w: r.x + r.w - (used.x + used.w),
          h: r.h,
        });
      if (used.y > r.y) next.push({ x: r.x, y: r.y, w: r.w, h: used.y - r.y });
      if (used.y + used.h < r.y + r.h)
        next.push({
          x: r.x,
          y: used.y + used.h,
          w: r.w,
          h: r.y + r.h - (used.y + used.h),
        });
    }
    this.free = pruneFree(next);
  }
}

function intersects(a: FreeRect, b: { x: number; y: number; w: number; h: number }) {
  return !(
    a.x + a.w <= b.x ||
    b.x + b.w <= a.x ||
    a.y + a.h <= b.y ||
    b.y + b.h <= a.y
  );
}
function contains(outer: FreeRect, inner: FreeRect) {
  return (
    outer.x <= inner.x &&
    outer.y <= inner.y &&
    outer.x + outer.w >= inner.x + inner.w &&
    outer.y + outer.h >= inner.y + inner.h
  );
}
function pruneFree(arr: FreeRect[]): FreeRect[] {
  const out: FreeRect[] = [];
  for (let i = 0; i < arr.length; i++) {
    if (arr[i].w <= 0 || arr[i].h <= 0) continue;
    let cont = false;
    for (let j = 0; j < arr.length; j++) {
      if (i !== j && contains(arr[j], arr[i])) { cont = true; break; }
    }
    if (!cont) out.push(arr[i]);
  }
  return out;
}

// ------- packing -------

function allowRotateFor(job: NestJob): boolean {
  if (!job.rotate) return false;
  return job.grain === "free";
}

function pieceOuter(job: NestJob, kerf: number) {
  return {
    w: job.pieceW + job.bleed * 2 + kerf,
    h: job.pieceH + job.bleed * 2 + kerf,
  };
}

/** Pack one sheet maximally — proportional to job quantities. */
function packBaseSheet(stock: Stock, jobs: NestJob[], gripper: number, kerf: number) {
  const bin = new MaxRectsBin(stock.w, stock.h, gripper);
  const ups = new Map<string, number>(jobs.map((j) => [j.id, 0]));
  const rotatedFirst = new Map<string, boolean>(jobs.map((j) => [j.id, false]));
  const failed = new Set<string>();

  // Filter active jobs (positive qty/dims)
  const active = jobs.filter((j) => j.qty > 0 && j.pieceW > 0 && j.pieceH > 0);
  for (const j of active) {
    const { w, h } = pieceOuter(j, kerf);
    const allowR = allowRotateFor(j);
    // initial trial — if neither orientation fits, mark unfitted upfront
    const fitsN = w <= stock.w && h <= stock.h - gripper;
    const fitsR = allowR && h <= stock.w && w <= stock.h - gripper;
    if (!fitsN && !fitsR) failed.add(j.id);
  }

  // greedy proportional placement
  const MAX_ITERS = 2000;
  let iters = 0;
  while (iters++ < MAX_ITERS) {
    if (active.every((j) => failed.has(j.id))) break;
    // pick job with highest demand-to-supply ratio that isn't failed
    let target: NestJob | null = null;
    let best = -Infinity;
    for (const j of active) {
      if (failed.has(j.id)) continue;
      const have = ups.get(j.id)!;
      const ratio = j.qty / Math.max(1, have); // higher = more underserved
      if (ratio > best) {
        best = ratio;
        target = j;
      }
    }
    if (!target) break;
    const { w, h } = pieceOuter(target, kerf);
    const r = bin.insert(w, h, allowRotateFor(target));
    if (!r) {
      failed.add(target.id);
      continue;
    }
    bin.placements.push({
      jobId: target.id,
      x: r.x,
      y: r.y,
      w: r.w,
      h: r.h,
      rotated: r.rotated,
    });
    const cur = ups.get(target.id)!;
    ups.set(target.id, cur + 1);
    if (cur === 0) rotatedFirst.set(target.id, r.rotated);
  }

  return {
    placements: bin.placements,
    ups,
    rotatedFirst,
    unfittedJobs: [...failed],
  };
}

function sheetUtilization(placements: Placement[], stockW: number, stockH: number, gripper: number) {
  if (stockW <= 0 || stockH <= 0) return 0;
  const totalArea = stockW * stockH;
  const used = placements.reduce((s, p) => s + p.w * p.h, 0);
  // gripper counted as waste (part of totalArea), which is realistic
  return totalArea > 0 ? (used / totalArea) * 100 : 0;
}

export function nestJobs(input: NestInput): NestResult {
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
    };
  }

  // try each stock orientation as-is + rotated (90°)
  const candidates: Stock[] = [];
  for (const s of stocks) {
    candidates.push(s);
    if (s.w !== s.h)
      candidates.push({ id: s.id + "-rot", w: s.h, h: s.w, label: (s.label ?? "") + " (90°)" });
  }

  let bestRun: {
    stock: Stock;
    placements: Placement[];
    ups: Map<string, number>;
    rotatedFirst: Map<string, boolean>;
    unfittedJobs: string[];
    sheetsNeeded: number;
    util: number;
    wastedPaper: number; // sheetsNeeded * stockArea - totalProducedArea (lower = better)
  } | null = null;

  for (const stock of candidates) {
    const packed = packBaseSheet(stock, input.jobs, input.gripper, input.kerf);
    // compute sheets needed = max over jobs of ceil(qty / ups), counting only jobs with ups>0
    let sheets = 0;
    for (const j of input.jobs) {
      const u = packed.ups.get(j.id) ?? 0;
      if (u > 0) sheets = Math.max(sheets, Math.ceil(j.qty / u));
    }
    if (sheets === 0 && packed.placements.length > 0) sheets = 1;
    const util = sheetUtilization(packed.placements, stock.w, stock.h, input.gripper);
    const stockArea = stock.w * stock.h;
    // wasted paper score: total sheet area used minus useful pieces area (without bleed/kerf)
    const usefulArea = input.jobs.reduce((s, j) => {
      const u = packed.ups.get(j.id) ?? 0;
      return s + u * j.pieceW * j.pieceH;
    }, 0);
    const wastedPaper = sheets * stockArea - sheets * usefulArea;

    if (
      !bestRun ||
      packed.unfittedJobs.length < bestRun.unfittedJobs.length ||
      (packed.unfittedJobs.length === bestRun.unfittedJobs.length && wastedPaper < bestRun.wastedPaper)
    ) {
      bestRun = { stock, ...packed, sheetsNeeded: sheets, util, wastedPaper };
    }
  }

  if (!bestRun) {
    return {
      chosenStock: stocks[0],
      sheets: [],
      totalSheets: 0,
      perJob: [],
      unfitted: input.jobs.map((j) => ({ jobId: j.id, jobName: j.name, reason: "No fit" })),
      utilizationPct: 0,
      wastePct: 100,
    };
  }

  const { stock, placements, ups, rotatedFirst, unfittedJobs, sheetsNeeded, util } = bestRun;

  const perJob: PerJobResult[] = input.jobs.map((j) => {
    const u = ups.get(j.id) ?? 0;
    const produced = u * sheetsNeeded;
    return {
      jobId: j.id,
      upsPerSheet: u,
      sheetsUsed: u > 0 ? sheetsNeeded : 0,
      produced,
      surplus: Math.max(0, produced - j.qty),
      rotated: rotatedFirst.get(j.id) ?? false,
    };
  });

  const unfitted = unfittedJobs.map((id) => {
    const j = input.jobs.find((x) => x.id === id)!;
    const { w, h } = pieceOuter(j, input.kerf);
    const fitN = w <= stock.w && h <= stock.h - input.gripper;
    const fitR = allowRotateFor(j) && h <= stock.w && w <= stock.h - input.gripper;
    const reason = !fitN && !fitR
      ? "Piece bigger than sheet (try larger stock or rotate)"
      : "No room left on sheet after other jobs";
    return { jobId: j.id, jobName: j.name, reason };
  });

  // sheets: same layout repeated sheetsNeeded times (same plate)
  const sheets: SheetResult[] = [];
  for (let i = 0; i < sheetsNeeded; i++) {
    sheets.push({
      stockId: stock.id,
      stockW: stock.w,
      stockH: stock.h,
      gripper: input.gripper,
      placements: placements,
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
  };
}
