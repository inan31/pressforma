// Smart Wastage Reducer — compare a job across multiple sheet sizes.

export type SheetPreset = {
  id: string;
  label: string;
  wMM: number;
  hMM: number;
};

export const PRESET_SHEETS: SheetPreset[] = [
  { id: "23x36", label: "23 × 36 in", wMM: 584.2, hMM: 914.4 },
  { id: "25x36", label: "25 × 36 in", wMM: 635.0, hMM: 914.4 },
  { id: "20x30", label: "20 × 30 in", wMM: 508.0, hMM: 762.0 },
  { id: "22x34", label: "22 × 34 in", wMM: 558.8, hMM: 863.6 },
  { id: "19x25", label: "19 × 25 in", wMM: 482.6, hMM: 635.0 },
  { id: "18x23", label: "18 × 23 in", wMM: 457.2, hMM: 584.2 },
  { id: "a3plus", label: "A3+ (330 × 483)", wMM: 330, hMM: 483 },
  { id: "sra3", label: "SRA3 (320 × 450)", wMM: 320, hMM: 450 },
];

export type WastageInput = {
  pieceW: number;
  pieceH: number;
  bleed: number;
  gripper: number;
  qty: number;
  sheets: SheetPreset[];
  gsm?: number; // optional g/m²
};

export type WastageOption = {
  sheet: SheetPreset;
  cols: number;
  rows: number;
  upsPerSheet: number;
  rotated: boolean;
  sheetsNeeded: number;
  utilizationPct: number;
  wastePct: number;
  totalAreaM2: number;
  wasteAreaM2: number;
  kgUsed?: number;
  kgWaste?: number;
  fits: boolean;
};

export type WastageResult = {
  options: WastageOption[]; // sorted by wastePct asc (best first)
  best?: WastageOption;
  worst?: WastageOption;
  savingsKg?: number;
};

function gridUps(sheetW: number, sheetH: number, gripper: number, pieceW: number, pieceH: number) {
  const usableW = sheetW;
  const usableH = sheetH - gripper;
  if (usableW < pieceW || usableH < pieceH) return { cols: 0, rows: 0 };
  return {
    cols: Math.floor(usableW / pieceW),
    rows: Math.floor(usableH / pieceH),
  };
}

export function calcWastage(input: WastageInput): WastageResult {
  const pw = input.pieceW + input.bleed * 2;
  const ph = input.pieceH + input.bleed * 2;
  const options: WastageOption[] = input.sheets.map((s) => {
    const a = gridUps(s.wMM, s.hMM, input.gripper, pw, ph);
    const b = gridUps(s.wMM, s.hMM, input.gripper, ph, pw); // rotated
    const aUps = a.cols * a.rows;
    const bUps = b.cols * b.rows;
    const useRot = bUps > aUps;
    const cols = useRot ? b.cols : a.cols;
    const rows = useRot ? b.rows : a.rows;
    const ups = cols * rows;
    const fits = ups > 0;
    const sheetsNeeded = fits ? Math.ceil(input.qty / ups) : 0;
    const sheetArea = s.wMM * s.hMM; // mm²
    const usedArea = ups * pw * ph;
    const utilizationPct = sheetArea > 0 ? (usedArea / sheetArea) * 100 : 0;
    const wastePct = Math.max(0, 100 - utilizationPct);
    const totalAreaM2 = (sheetArea * sheetsNeeded) / 1_000_000;
    const wasteAreaM2 = (totalAreaM2 * wastePct) / 100;
    const opt: WastageOption = {
      sheet: s,
      cols,
      rows,
      upsPerSheet: ups,
      rotated: useRot,
      sheetsNeeded,
      utilizationPct,
      wastePct,
      totalAreaM2,
      wasteAreaM2,
      fits,
    };
    if (input.gsm && input.gsm > 0) {
      opt.kgUsed = (totalAreaM2 * input.gsm) / 1000;
      opt.kgWaste = (wasteAreaM2 * input.gsm) / 1000;
    }
    return opt;
  });

  // sort: fits first, then by wastePct asc
  const sorted = [...options].sort((a, b) => {
    if (a.fits !== b.fits) return a.fits ? -1 : 1;
    return a.wastePct - b.wastePct;
  });

  const best = sorted.find((o) => o.fits);
  const worst = [...sorted].reverse().find((o) => o.fits);
  let savingsKg: number | undefined;
  if (best?.kgWaste !== undefined && worst?.kgWaste !== undefined) {
    savingsKg = Math.max(0, worst.kgWaste - best.kgWaste);
  }
  return { options: sorted, best, worst, savingsKg };
}
