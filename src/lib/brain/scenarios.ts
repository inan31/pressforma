import { printBlocks, printCharge } from "@/lib/press/sides";
// Press Brain — scenario generator.
// Given one job, generates 6-8 alternative ways to print it and costs each.
// All sizes in mm. Sheet sizes are presets (full 23×36, half 18×11.5, quarter 9×11.5).

import { DEFAULT_RATES, getPaperPrice, type PaperKey, type Rates } from "./rates";

export type Colors = "1/0" | "2/0" | "4/0" | "4/4" | "1/1" | "2/2";
export type Sides = "single" | "both";

export type BrainJob = {
  id: string;
  name: string;
  pieceW: number; // mm
  pieceH: number; // mm
  qty: number;
  bleed: number; // mm, default 3
  paper: PaperKey;
  colors: Colors;
  sides: Sides;
  rotate: boolean;
};

export type SheetPreset = {
  key: string;
  label: string;
  wIn: number;
  hIn: number;
  wMm: number;
  hMm: number;
  press: "small" | "big";
  plate: "small" | "medium" | "large";
};

// Bangladesh standard sheet sizes
export const SHEETS: SheetPreset[] = [
  { key: "23x36", label: "23×36 (full)", wIn: 23, hIn: 36, wMm: 584.2, hMm: 914.4, press: "big", plate: "large" },
  { key: "18x23", label: "18×23 (half cross)", wIn: 18, hIn: 23, wMm: 457.2, hMm: 584.2, press: "big", plate: "medium" },
  { key: "18x11.5", label: "18×11.5 (half)", wIn: 18, hIn: 11.5, wMm: 457.2, hMm: 292.1, press: "small", plate: "small" },
  { key: "11.5x18", label: "11.5×18 (rotated half)", wIn: 11.5, hIn: 18, wMm: 292.1, hMm: 457.2, press: "small", plate: "small" },
  { key: "9x11.5", label: "9×11.5 (quarter)", wIn: 9, hIn: 11.5, wMm: 228.6, hMm: 292.1, press: "small", plate: "small" },
];

export type CostBreakdown = {
  plates: number;
  plateCost: number;
  fullSheetsNeeded: number; // 23×36 sheets bought before cutting
  paperCost: number;
  totalImpressions: number;
  impressionCost: number;
  cuttingCost: number;
  total: number;
  perPiece: number;
};

export type Scenario = {
  id: string;
  rank: "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H";
  title: string;
  strategy: string; // explanation
  sheet: SheetPreset;
  ups: number;
  rotated: boolean;
  sheetsToRun: number; // sheets going through this press
  fullSheetsConsumed: number; // 23×36 sheets cut from
  workAndTurn: boolean;
  notes: string[];
  warnings: string[];
  cost: CostBreakdown;
  feasible: boolean;
};

function colorsToPlates(c: Colors, sides: Sides): { front: number; back: number; total: number } {
  const fb = c.split("/").map((x) => parseInt(x, 10));
  const front = fb[0] || 0;
  const back = sides === "both" ? (fb[1] ?? 0) : 0;
  return { front, back, total: front + back };
}

function upsOnSheet(sheet: SheetPreset, pW: number, pH: number, bleed: number, rotate: boolean) {
  const w = pW + bleed * 2;
  const h = pH + bleed * 2;
  // Use gripper of 10mm on long edge
  const usableW = sheet.wMm;
  const usableH = sheet.hMm - 10;
  const a = Math.floor(usableW / w) * Math.floor(usableH / h);
  const b = rotate ? Math.floor(usableW / h) * Math.floor(usableH / w) : 0;
  if (b > a) return { ups: b, rotated: true };
  return { ups: a, rotated: false };
}

function priceCost(args: {
  rates: Rates;
  sheet: SheetPreset;
  paper: PaperKey;
  plates: number;
  ups: number;
  qty: number;
  sides: Sides;
  workAndTurn: boolean;
  cutFromFull: boolean;
}): CostBreakdown {
  const { rates, sheet, paper, plates, ups, qty, sides, workAndTurn, cutFromFull } = args;
  const safeUps = Math.max(1, ups);
  // sheets to run through the press
  let sheetsToRun = Math.ceil(qty / safeUps);
  // work-and-turn: same plate prints both sides via turning, so sheets unchanged
  // both-sides without W&T: needs 2 passes
  let impressions = sheetsToRun;
  if (sides === "both" && !workAndTurn) impressions = sheetsToRun * 2;

  const wastageSheets = rates.makereadyWastage + Math.ceil(sheetsToRun * rates.runWastagePct);
  const totalSheetsToRun = sheetsToRun + wastageSheets;

  // full sheets consumed: if cut from 23×36, divide by how many of this size come per full sheet
  let fullSheetsConsumed = totalSheetsToRun;
  if (cutFromFull) {
    const fullArea = 23 * 36;
    const cutArea = sheet.wIn * sheet.hIn;
    const cutsPerFull = Math.max(1, Math.floor(fullArea / cutArea));
    fullSheetsConsumed = Math.ceil(totalSheetsToRun / cutsPerFull);
  }

  const paperCost = fullSheetsConsumed * getPaperPrice(rates, paper, 23, 36);
  const plateCost = plates * rates.plate[sheet.plate];
  // Shop rule: per plate per 1000, below 1000 = full 1000.
  const perPlate = sides === "both" && workAndTurn ? sheetsToRun * 2 : sheetsToRun;
  const impressionCost = printCharge(Math.max(1, plates), printBlocks(perPlate), rates.impression[sheet.press]);
  // cutting only if we pre-cut
  const cuttingCost = cutFromFull ? Math.ceil(fullSheetsConsumed / 100) * rates.cutting : 0;

  const total = paperCost + plateCost + impressionCost + cuttingCost;
  const perPiece = qty > 0 ? total / qty : 0;
  return {
    plates,
    plateCost,
    fullSheetsNeeded: fullSheetsConsumed,
    paperCost,
    totalImpressions: impressions,
    impressionCost,
    cuttingCost,
    total,
    perPiece,
  };
}

export function generateScenarios(job: BrainJob, rates: Rates = DEFAULT_RATES): Scenario[] {
  const out: Scenario[] = [];
  const plates = colorsToPlates(job.colors, job.sides);

  const fullSheet = SHEETS[0];
  const halfCross = SHEETS[1];
  const halfH = SHEETS[2];
  const halfR = SHEETS[3];
  const quarter = SHEETS[4];

  // A. Full sheet — no rotation
  {
    const w = job.pieceW + job.bleed * 2;
    const h = job.pieceH + job.bleed * 2;
    const ups = Math.floor(fullSheet.wMm / w) * Math.floor((fullSheet.hMm - 10) / h);
    out.push({
      id: "A", rank: "A",
      title: "Full sheet 23×36 — natural",
      strategy: "Big press, no rotation, no cutting. Simple baseline.",
      sheet: fullSheet, ups, rotated: false, workAndTurn: false,
      sheetsToRun: ups > 0 ? Math.ceil(job.qty / ups) : 0,
      fullSheetsConsumed: 0, notes: [], warnings: ups <= 0 ? ["Piece doesn't fit"] : [],
      feasible: ups > 0,
      cost: priceCost({ rates, sheet: fullSheet, paper: job.paper, plates: plates.total, ups, qty: job.qty, sides: job.sides, workAndTurn: false, cutFromFull: false }),
    });
  }

  // B. Full sheet — rotated, if allowed
  if (job.rotate) {
    const w = job.pieceH + job.bleed * 2;
    const h = job.pieceW + job.bleed * 2;
    const ups = Math.floor(fullSheet.wMm / w) * Math.floor((fullSheet.hMm - 10) / h);
    out.push({
      id: "B", rank: "B",
      title: "Full sheet 23×36 — rotated",
      strategy: "Turn the job 90°. This often fits more pieces along the long side.",
      sheet: fullSheet, ups, rotated: true, workAndTurn: false,
      sheetsToRun: ups > 0 ? Math.ceil(job.qty / ups) : 0,
      fullSheetsConsumed: 0, notes: [], warnings: ups <= 0 ? ["Doesn't fit rotated"] : [],
      feasible: ups > 0,
      cost: priceCost({ rates, sheet: fullSheet, paper: job.paper, plates: plates.total, ups, qty: job.qty, sides: job.sides, workAndTurn: false, cutFromFull: false }),
    });
  }

  // C. Full sheet — max ups (auto best orientation)
  {
    const a = upsOnSheet(fullSheet, job.pieceW, job.pieceH, job.bleed, true);
    out.push({
      id: "C", rank: "C",
      title: "Full sheet 23×36 — most pieces per sheet",
      strategy: "Best of normal vs rotated, maximum tiling.",
      sheet: fullSheet, ups: a.ups, rotated: a.rotated, workAndTurn: false,
      sheetsToRun: a.ups > 0 ? Math.ceil(job.qty / a.ups) : 0,
      fullSheetsConsumed: 0, notes: ["Auto-selected best orientation"], warnings: [],
      feasible: a.ups > 0,
      cost: priceCost({ rates, sheet: fullSheet, paper: job.paper, plates: plates.total, ups: a.ups, qty: job.qty, sides: job.sides, workAndTurn: false, cutFromFull: false }),
    });
  }

  // D. Pre-cut half 18×11.5 → small press
  {
    const a = upsOnSheet(halfH, job.pieceW, job.pieceH, job.bleed, job.rotate);
    out.push({
      id: "D", rank: "D",
      title: "Pre-cut 18×11.5 → small press",
      strategy: "Cut full sheet in half, run on small press. Cheap plate + cheap impression.",
      sheet: halfH, ups: a.ups, rotated: a.rotated, workAndTurn: false,
      sheetsToRun: a.ups > 0 ? Math.ceil(job.qty / a.ups) : 0,
      fullSheetsConsumed: 0,
      notes: ["Small plate, small press"], warnings: a.ups <= 0 ? ["Doesn't fit"] : [],
      feasible: a.ups > 0,
      cost: priceCost({ rates, sheet: halfH, paper: job.paper, plates: plates.total, ups: a.ups, qty: job.qty, sides: job.sides, workAndTurn: false, cutFromFull: true }),
    });
  }

  // E. Pre-cut half 11.5×18 → small press (rotated half)
  {
    const a = upsOnSheet(halfR, job.pieceW, job.pieceH, job.bleed, job.rotate);
    out.push({
      id: "E", rank: "E",
      title: "Pre-cut 11.5×18 → small press",
      strategy: "Alternative half-cut direction.",
      sheet: halfR, ups: a.ups, rotated: a.rotated, workAndTurn: false,
      sheetsToRun: a.ups > 0 ? Math.ceil(job.qty / a.ups) : 0,
      fullSheetsConsumed: 0, notes: [], warnings: a.ups <= 0 ? ["Doesn't fit"] : [],
      feasible: a.ups > 0,
      cost: priceCost({ rates, sheet: halfR, paper: job.paper, plates: plates.total, ups: a.ups, qty: job.qty, sides: job.sides, workAndTurn: false, cutFromFull: true }),
    });
  }

  // F. Quarter cut 9×11.5
  {
    const a = upsOnSheet(quarter, job.pieceW, job.pieceH, job.bleed, job.rotate);
    out.push({
      id: "F", rank: "F",
      title: "Quarter cut 9×11.5",
      strategy: "Even smaller press. Best when piece is small & qty is low.",
      sheet: quarter, ups: a.ups, rotated: a.rotated, workAndTurn: false,
      sheetsToRun: a.ups > 0 ? Math.ceil(job.qty / a.ups) : 0,
      fullSheetsConsumed: 0, notes: [], warnings: a.ups <= 0 ? ["Doesn't fit"] : [],
      feasible: a.ups > 0,
      cost: priceCost({ rates, sheet: quarter, paper: job.paper, plates: plates.total, ups: a.ups, qty: job.qty, sides: job.sides, workAndTurn: false, cutFromFull: true }),
    });
  }

  // G. Half cross-cut 18×23 → big press still
  {
    const a = upsOnSheet(halfCross, job.pieceW, job.pieceH, job.bleed, job.rotate);
    out.push({
      id: "G", rank: "G",
      title: "Pre-cut 18×23 → big press",
      strategy: "Half cross-cut, still on big press. Good for medium qty.",
      sheet: halfCross, ups: a.ups, rotated: a.rotated, workAndTurn: false,
      sheetsToRun: a.ups > 0 ? Math.ceil(job.qty / a.ups) : 0,
      fullSheetsConsumed: 0, notes: [], warnings: a.ups <= 0 ? ["Doesn't fit"] : [],
      feasible: a.ups > 0,
      cost: priceCost({ rates, sheet: halfCross, paper: job.paper, plates: plates.total, ups: a.ups, qty: job.qty, sides: job.sides, workAndTurn: false, cutFromFull: true }),
    });
  }

  // H. Work-and-turn (only if 2-sided)
  if (job.sides === "both") {
    const a = upsOnSheet(fullSheet, job.pieceW, job.pieceH, job.bleed, job.rotate);
    // W&T uses ONE plate for front+back, so ups effectively halves
    const ups = Math.floor(a.ups / 2);
    out.push({
      id: "H", rank: "H",
      title: "Back-to-back (same plate set, sheet turned)",
      strategy: "Print front+back on same plate, turn sheet. Plates ÷ 2.",
      sheet: fullSheet, ups, rotated: a.rotated, workAndTurn: true,
      sheetsToRun: ups > 0 ? Math.ceil(job.qty / ups) : 0,
      fullSheetsConsumed: 0,
      notes: ["Plates halved", "Same paper goes through twice"],
      warnings: ups <= 0 ? ["Not enough pieces on the sheet for work-and-turn"] : ["Needs same colors front+back"],
      feasible: ups > 0,
      cost: priceCost({ rates, sheet: fullSheet, paper: job.paper, plates: plates.front, ups, qty: job.qty, sides: job.sides, workAndTurn: true, cutFromFull: false }),
    });
  }

  // Backfill fullSheetsConsumed from cost
  for (const s of out) s.fullSheetsConsumed = s.cost.fullSheetsNeeded;

  return out;
}

export function findCheapest(scenarios: Scenario[]): Scenario | null {
  const feasible = scenarios.filter((s) => s.feasible);
  if (feasible.length === 0) return null;
  return feasible.reduce((a, b) => (a.cost.total < b.cost.total ? a : b));
}
