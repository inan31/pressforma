// Single-job layout suggestions — pure, no cost calculations.
// Used by the /job page's LayoutStats panel to surface smart hints
// such as "rotate করলে X ups" or "আরেকটা job ঢোকানো যাবে: ~A×B".
//
// All dimensions in inches.

export type SuggestInput = {
  pieceW: number;
  pieceH: number;
  sheetW: number;
  sheetH: number;
  bleed: number;     // inches
  gripper: number;   // inches (top margin)
  qty: number;
};

export type SuggestResult = {
  ups: number;
  rotatedUps: number;
  bestUps: number;
  rotated: boolean;
  utilization: number; // 0..1 — area of pieces vs usable area
  sheetsNeeded: number;
  hints: { bn: string; en: string }[];
  /** Largest empty rectangle remaining on the best arrangement (rough). */
  emptySlot?: { w: number; h: number };
};

function upsOnSheet(
  sheetW: number,
  sheetH: number,
  pieceW: number,
  pieceH: number,
  bleed: number,
  gripper: number,
): { ups: number; cols: number; rows: number } {
  const pw = pieceW + bleed * 2;
  const ph = pieceH + bleed * 2;
  const usableW = sheetW;
  const usableH = sheetH - gripper;
  if (usableW <= 0 || usableH <= 0 || pw <= 0 || ph <= 0) {
    return { ups: 0, cols: 0, rows: 0 };
  }
  const cols = Math.floor(usableW / pw);
  const rows = Math.floor(usableH / ph);
  return { ups: cols * rows, cols, rows };
}

export function suggestForSingleJob(input: SuggestInput): SuggestResult {
  const { pieceW, pieceH, sheetW, sheetH, bleed, gripper, qty } = input;

  const a = upsOnSheet(sheetW, sheetH, pieceW, pieceH, bleed, gripper);
  const b = upsOnSheet(sheetW, sheetH, pieceH, pieceW, bleed, gripper);

  const ups = a.ups;
  const rotatedUps = b.ups;
  const rotated = rotatedUps > ups;
  const best = rotated ? b : a;
  const bestUps = best.ups;

  const usableArea = Math.max(0, sheetW * (sheetH - gripper));
  const pieceArea = (pieceW + bleed * 2) * (pieceH + bleed * 2);
  const utilization = usableArea > 0 ? (bestUps * pieceArea) / usableArea : 0;
  const sheetsNeeded = bestUps > 0 ? Math.ceil(qty / bestUps) : 0;

  // Approximate the largest empty rectangle after laying out best.
  const bestPw = (rotated ? pieceH : pieceW) + bleed * 2;
  const bestPh = (rotated ? pieceW : pieceH) + bleed * 2;
  const usedW = best.cols * bestPw;
  const usedH = best.rows * bestPh;
  const rightStrip = { w: Math.max(0, sheetW - usedW), h: sheetH - gripper };
  const bottomStrip = { w: sheetW, h: Math.max(0, sheetH - gripper - usedH) };
  const emptySlot =
    rightStrip.w * rightStrip.h >= bottomStrip.w * bottomStrip.h
      ? rightStrip
      : bottomStrip;

  const hints: { bn: string; en: string }[] = [];

  if (bestUps === 0) {
    hints.push({
      bn: "এই কাগজে জব মাপ ঢোকানো যাচ্ছে না — সাইজ বা কাগজ বদলান।",
      en: "Piece doesn't fit on this sheet — change size or paper.",
    });
  } else {
    if (rotated && rotatedUps > ups) {
      const diff = rotatedUps - ups;
      hints.push({
        bn: `ঘুরিয়ে বসালে ${rotatedUps} ups (+${diff})।`,
        en: `Rotate the piece for ${rotatedUps} ups (+${diff}).`,
      });
    }

    if (utilization < 0.6) {
      hints.push({
        bn: "কাগজের অর্ধেক ফাঁকা — ছোট কাগজে অথবা একাধিক জব মোডে বেশি লাভ।",
        en: "Sheet is under-used — try a smaller sheet or multi-job mode.",
      });
    } else if (utilization >= 0.85) {
      hints.push({
        bn: "চমৎকার — কাগজের ব্যবহার ৮৫%+ ।",
        en: "Excellent — sheet usage over 85%.",
      });
    }

    if (emptySlot && emptySlot.w >= 2 && emptySlot.h >= 2) {
      hints.push({
        bn: `এই প্লেটে আরও ~${fmtIn(emptySlot.w)}×${fmtIn(emptySlot.h)}″ জায়গা খালি আছে — চাইলে অন্য জব ঢোকান।`,
        en: `~${fmtIn(emptySlot.w)}×${fmtIn(emptySlot.h)}″ free on this plate — fit another job there.`,
      });
    }

    if (bleed > 0.125) {
      hints.push({
        bn: "ব্লিড কমালে আরও ups আসতে পারে।",
        en: "Reducing bleed may unlock more ups.",
      });
    }
  }

  return {
    ups,
    rotatedUps,
    bestUps,
    rotated,
    utilization,
    sheetsNeeded,
    hints,
    emptySlot: emptySlot && emptySlot.w > 0 && emptySlot.h > 0 ? emptySlot : undefined,
  };
}

function fmtIn(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, "");
}
