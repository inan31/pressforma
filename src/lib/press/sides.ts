// Double-sided printing methods: single side, back-to-back (sheetwise), work-and-turn.
// Back-to-back: separate plate set for front and back → plates = front + back colors.
// Work-and-turn: front + back laid side by side on ONE plate set → plates = max(front, back);
//   the sheet is turned and run again through the same plates, so each plate runs twice.
// Printing charge multiplier = plate runs × (per-1000 blocks, minimum 1).

export type PrintMode = "single" | "b2b" | "wt";

export type SidesInput = {
  mode: PrintMode;
  front: number;      // colors on front
  back: number;       // colors on back
  pressSheets: number;
  upsPerPiece: number;
};

export type SidesResult = {
  mode: PrintMode;
  plates: number;
  plateRuns: number;      // how many times a plate goes on the press
  blocks: number;         // ceil(pressSheets / 1000), minimum 1
  impressions: number;    // multiplier for print rate = plateRuns × blocks
  passes: number;         // physical sheet passes through the press
  oddUps: boolean;        // work-and-turn needs an even number of cells
  effectiveUps: number;   // sellable products per press sheet after A/B pairing
};

/** Work-and-turn needs equal A/B cells; an unmatched cell cannot produce a finished item. */
export const effectiveUpsForMode = (mode: PrintMode, upsPerPiece: number) => {
  const ups = Math.max(0, Math.floor(upsPerPiece));
  return mode === "wt" ? Math.floor(ups / 2) * 2 : ups;
};

export function calcSides(i: SidesInput): SidesResult {
  const f = Math.max(0, Math.round(i.front));
  const b = Math.max(0, Math.round(i.back));
  const blocks = Math.max(1, Math.ceil(i.pressSheets / 1000));
  let plates = f;
  let plateRuns = f;
  let passes = i.pressSheets;
  if (i.mode === "b2b") {
    plates = f + b;
    plateRuns = f + b;
    passes = i.pressSheets * 2;
  } else if (i.mode === "wt") {
    plates = Math.max(f, b);
    plateRuns = plates * 2;
    passes = i.pressSheets * 2;
  }
  return {
    mode: i.mode,
    plates,
    plateRuns,
    blocks,
    impressions: plateRuns * blocks,
    passes,
    oddUps: i.mode === "wt" && i.upsPerPiece % 2 === 1,
    effectiveUps: effectiveUpsForMode(i.mode, i.upsPerPiece),
  };
}

export const modeLabel = (m: PrintMode, bn: boolean) =>
  m === "single"
    ? bn ? "এক পাশ" : "Single side"
    : m === "b2b"
      ? bn ? "ব্যাক টু ব্যাক" : "Back-to-back"
      : bn ? "ওয়ার্ক অ্যান্ড টার্ন" : "Work & turn";
