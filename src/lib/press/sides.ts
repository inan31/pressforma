// Internal IDs stay stable for old saves: b2b = shop "Juri"; wt = shop "Back-to-back".
// Juri: separate plate set for front and back → plates = front + back colors,
//   each plate prints `sheets` times.
// Back-to-back: front + back laid side by side on ONE plate set → plates = max(front, back);
//   the sheet is turned and run again through the same plates, so each plate prints `sheets × 2` times.
// Printing charge multiplier = plates × per-plate 1000-blocks (minimum `minImp`, default 1000).
//   e.g. 500 sheets, 4+4 colours: B2B 8 plates × 1 = 8; WT 4 plates × ceil(1000/1000) = 4.

export type PrintMode = "single" | "b2b" | "wt";

export type SidesInput = {
  mode: PrintMode;
  front: number;      // colors on front
  back: number;       // colors on back
  pressSheets: number;
  upsPerPiece: number;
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

/** Work-and-turn needs equal A/B cells; an unmatched cell cannot produce a finished item. */
export const effectiveUpsForMode = (mode: PrintMode, upsPerPiece: number, cols?: number, rows?: number) => {
  const ups = Math.max(0, Math.floor(upsPerPiece));
  if (mode !== "wt") return ups;
  // Turning the sheet maps column c onto the mirrored column: with an odd column count the
  // middle column lands on itself, so its cells can never get a matching back — they are waste.
  if (cols && rows && cols * rows === ups) {
    return cols >= 2 ? (cols - (cols % 2)) * rows : Math.floor(rows / 2) * 2;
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
  } else if (i.mode === "wt") {
    plates = Math.max(f, b);
    plateRuns = plates * 2;
    passes = i.pressSheets * 2;
    perPlate = i.pressSheets * 2;
  }
  const blocks = printBlocks(perPlate, minImp);
  return {
    mode: i.mode,
    plates,
    plateRuns,
    perPlate,
    blocks,
    impressions: plates * blocks,
    passes,
    oddUps: i.mode === "wt" && i.upsPerPiece % 2 === 1,
    effectiveUps: effectiveUpsForMode(i.mode, i.upsPerPiece),
  };
}

export const modeLabel = (m: PrintMode, bn: boolean) =>
  m === "single"
    ? bn ? "1 পাশ" : "Single side"
    : m === "b2b"
      ? bn ? "জুরি — সামনে-পিছনে আলাদা প্লেট" : "Juri — separate front/back plates"
      : bn ? "ব্যাক টু ব্যাক — একই প্লেটে কাগজ ঘুরিয়ে" : "Back-to-back — same plates, sheet turned";
