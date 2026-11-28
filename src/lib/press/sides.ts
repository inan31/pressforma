// Internal IDs stay stable for old saves:
//   b2b     = Sheetwise (separate front and back plate sets; same gripper edge)
//   wt      = Work-and-Turn (one plate set, A|B side-by-side, flip side-to-side, same gripper edge)
//   wtumble = Work-and-Tumble / 2-Gripper (one plate set, A over B 180°, flip top-to-bottom, BOTH gripper edges)
// Sheetwise: separate plate set for front and back → plates = front + back colors,
//   each plate prints `sheets` times.
// Work-and-Turn / Work-and-Tumble: front + back on ONE plate set → plates = max(front, back);
//   the sheet is flipped and run again through the same plates, so each plate prints `sheets × 2` times.
// Printing charge multiplier = plates × per-plate 1000-blocks (minimum `minImp`, default 1000).
//   e.g. 500 sheets, 4+4 colours: Sheetwise 8 plates × 1 = 8; Work-and-Turn/Tumble 4 plates × ceil(1000/1000) = 4.

export type PrintMode = "single" | "b2b" | "wt" | "wtumble";

/** Same-plate two-sided methods: both sides share one plate set and print twice per sheet. */
export const isSamePlateMode = (m: PrintMode) => m === "wt" || m === "wtumble";

/** Work-and-Tumble (2-Gripper) enters the gripper at both top and bottom edges. */
export const gripperCountForMode = (m: PrintMode): 1 | 2 => (m === "wtumble" ? 2 : 1);

export type SidesInput = {
  mode: PrintMode;
  front: number;      // colors on front
  back: number;       // colors on back
  pressSheets: number;
  upsPerPiece: number;
  cols?: number;
  rows?: number;
  minImp?: number;    // minimum impressions charged per plate (default 1000)
};

export type SidesResult = {
  mode: PrintMode;
  plates: number;
  plateRuns: number;      // plate mountings on the press (WT: each plate runs twice)
  perPlate: number;       // impressions each plate prints
  blocks: number;         // per-plate 1000-blocks after the minimum
  impressions: number;    // multiplier for print rate = plates × blocks
  passes: number;         // physical sheet passes through the press
  oddUps: boolean;        // work-and-turn needs an even number of cells
  effectiveUps: number;   // sellable products per press sheet after A/B pairing
};

/**
 * Sellable products per press sheet for each method:
 * - single / b2b (Sheetwise): all cells produce finished products.
 * - wt (Work-and-Turn, side-to-side flip): pairs left-half and right-half columns; needs cols >= 2;
 *   an odd middle column lands on itself and is blank waste.
 * - wtumble (Work-and-Tumble / 2-Gripper, top-to-bottom flip): pairs top-half and bottom-half rows;
 *   needs rows >= 2; an odd middle row lands on itself and is blank waste.
 */
export const effectiveUpsForMode = (mode: PrintMode, upsPerPiece: number, cols?: number, rows?: number) => {
  const ups = Math.max(0, Math.floor(upsPerPiece));
  if (!isSamePlateMode(mode)) return ups;
  if (cols && rows && cols * rows === ups) {
    if (mode === "wt") return cols >= 2 ? (cols - (cols % 2)) * rows : 0;
    return rows >= 2 ? cols * (rows - (rows % 2)) : 0;
  }
  return Math.floor(ups / 2) * 2;
};

/**
 * Shop rule: printing is billed per colour (plate) per 1000 impressions.
 * Anything below 1000 is billed as a full 1000; 1001 counts as 2000.
 */
export const printBlocks = (perPlate: number, minImp = 1000) => {
  const min = minImp > 0 ? minImp : 1000;
  return Math.max(1, Math.ceil(Math.max(Math.max(0, perPlate), min) / 1000));
};

/** Printing charge = plates × 1000-blocks × rate (plate cost is separate). */
export const printCharge = (plates: number, blocks: number, rate: number) => plates * blocks * rate;

export function calcSides(i: SidesInput): SidesResult {
  const f = Math.max(0, Math.round(i.front));
  const b = Math.max(0, Math.round(i.back));
  const minImp = i.minImp && i.minImp > 0 ? i.minImp : 1000;
  let plates = f;
  let plateRuns = f;
  let passes = i.pressSheets;
  let perPlate = i.pressSheets;
  if (i.mode === "b2b") {
    plates = f + b;
    plateRuns = f + b;
    passes = i.pressSheets * 2;
  } else if (isSamePlateMode(i.mode)) {
    plates = Math.max(f, b);
    plateRuns = plates * 2;
    passes = i.pressSheets * 2;
    perPlate = i.pressSheets * 2;
  }
  const blocks = printBlocks(perPlate, minImp);
  const eff = effectiveUpsForMode(i.mode, i.upsPerPiece, i.cols, i.rows);
  return {
    mode: i.mode,
    plates,
    plateRuns,
    perPlate,
    blocks,
    impressions: plates * blocks,
    passes,
    oddUps: isSamePlateMode(i.mode) && eff < Math.max(0, Math.floor(i.upsPerPiece)),
    effectiveUps: eff,
  };
}

export const modeShort = (m: PrintMode, bn: boolean) =>
  m === "single"
    ? bn ? "1 পাশ" : "Single Side"
    : m === "b2b"
      ? bn ? "Sheetwise (আলাদা প্লেট)" : "Sheetwise"
      : m === "wt"
        ? bn ? "Work-and-Turn (পাশে উল্টানো)" : "Work-and-Turn"
        : bn ? "Work-and-Tumble (2-Gripper)" : "Work-and-Tumble (2-Gripper)";

export const modeLabel = (m: PrintMode, bn: boolean) =>
  m === "single"
    ? bn ? "1 পাশ (Single Side)" : "Single Side"
    : m === "b2b"
      ? bn ? "Sheetwise — সামনে ও পিছনে আলাদা প্লেট" : "Sheetwise — separate front & back plates"
      : m === "wt"
        ? bn ? "Work-and-Turn — এক প্লেট, পাশে উল্টানো (একই গ্রিপার)" : "Work-and-Turn — same plate, side-to-side flip (same gripper)"
        : bn ? "Work-and-Tumble (2-Gripper) — এক প্লেট, উপর-নিচে উল্টানো (2 দিকে গ্রিপার)" : "Work-and-Tumble (2-Gripper) — same plate, top-to-bottom flip (double gripper)";
