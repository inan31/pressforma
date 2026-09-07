// New simple Job calculator engine.
// Flow: full sheet → cut into machine-fit pieces → fit product on a piece →
// sheets needed → step-by-step cost.
// All units in inches, money in BDT.

export type SplitOption = {
  id: string;
  cutsX: number;           // pieces across the sheet width
  cutsY: number;           // pieces across the sheet height
  parts: number;           // cutsX * cutsY
  pieceW: number;
  pieceH: number;
  fitsMachine: boolean;
  upsPerPiece: number;     // products per cut piece
  upsPerSheet: number;     // upsPerPiece * parts
  rotated: boolean;        // product rotated inside the piece
  cols: number;
  rows: number;
  wastePct: number;        // unused area of the full sheet
};


export type FitInput = {
  /** printable piece size */
  pieceW: number;
  pieceH: number;
  /** product size (round product: pass diameter for both) */
  prodW: number;
  prodH: number;
  /** gripper deducted once from the feeding (height) edge */
  gripper: number;
  /** margin deducted from every side (registration marks etc.) */
  margin: number;
  /** gap between two products */
  gap: number;
};

export type FitResult = { count: number; cols: number; rows: number; rotated: boolean };

export function fitOnPiece(i: FitInput): FitResult {
  const usableW = Math.max(0, i.pieceW - 2 * i.margin);
  const usableH = Math.max(0, i.pieceH - i.gripper - 2 * i.margin);
  const w = i.prodW + i.gap;
  const h = i.prodH + i.gap;
  const fit = (a: number, b: number) => {
    if (a <= 0 || b <= 0) return { cols: 0, rows: 0, n: 0 };
    const cols = Math.floor((usableW + i.gap) / a);
    const rows = Math.floor((usableH + i.gap) / b);
    return { cols: Math.max(0, cols), rows: Math.max(0, rows), n: Math.max(0, cols) * Math.max(0, rows) };
  };
  const a = fit(w, h);
  const b = fit(h, w);
  const useB = b.n > a.n;
  const c = useB ? b : a;
  return { count: c.n, cols: c.cols, rows: c.rows, rotated: useB };
}

export type SplitInput = {
  sheetW: number;
  sheetH: number;
  machineW: number;
  machineH: number;
  prodW: number;
  prodH: number;
  gripper: number;
  margin: number;
  gap: number;
  /** max divisions tried per axis */
  maxDiv?: number;
};

function fitsMachine(w: number, h: number, mw: number, mh: number) {
  return (w <= mw && h <= mh) || (h <= mw && w <= mh);
}

/** All sensible ways to cut the full sheet, best first. */
export function splitOptions(i: SplitInput): SplitOption[] {
  const max = i.maxDiv ?? 6;
  const out: SplitOption[] = [];
  for (let nx = 1; nx <= max; nx++) {
    for (let ny = 1; ny <= max; ny++) {
      const pw = i.sheetW / nx;
      const ph = i.sheetH / ny;
      const ok = fitsMachine(pw, ph, i.machineW, i.machineH);
      const f = fitOnPiece({
        pieceW: pw, pieceH: ph,
        prodW: i.prodW, prodH: i.prodH,
        gripper: i.gripper, margin: i.margin, gap: i.gap,
      });
      const areaPiece = pw * ph;
      const used = f.count * (i.prodW * i.prodH);
      out.push({
        nx, ny, parts: nx * ny,
        pieceW: round(pw), pieceH: round(ph),
        fitsMachine: ok,
        upsPerPiece: f.count,
        upsPerSheet: f.count * nx * ny,
        rotated: f.rotated,
        cols: f.cols, rows: f.rows,
        wastePct: areaPiece > 0 ? Math.max(0, ((areaPiece - used) / areaPiece) * 100) : 100,
      });
    }
  }
  return out
    .filter((o) => o.fitsMachine && o.upsPerSheet > 0)
    .sort((a, b) =>
      b.upsPerSheet - a.upsPerSheet ||
      a.parts - b.parts ||
      a.wastePct - b.wastePct
    );
}

const round = (n: number) => Math.round(n * 100) / 100;

// ── Costing ────────────────────────────────────────────────────────────────

/** A finishing line: label + (w × h × qty × rate). e.g. lamination, foil, spot, emboss. */
export type ChargeLine = {
  id: string;
  label: string;
  w: number;
  h: number;
  qty: number;
  rate: number;
};

export type CostInput = {
  qty: number;
  upsPerSheet: number;
  parts: number;            // cut pieces per full sheet
  sheetPrice: number;       // ৳ per full sheet
  plateRate: number;        // ৳ per plate
  plateCount: number;
  printRate: number;        // ৳ per impression unit
  impressions: number;      // how many times the print rate applies
  charges: ChargeLine[];
  cutting: number;          // ৳ manual
  extras: ExtraLine[];      // ৳ other, named lines
};

/** A free-form extra charge line: own label + amount. */
export type ExtraLine = { id: string; label: string; amount: number };

export type CostStep = {
  key: string;
  labelBn: string;
  labelEn: string;
  formula: string;
  value: number;
  isMoney: boolean;
};

export type CostResult = {
  totalSheets: number;
  cutPieces: number;
  paper: number;
  plate: number;
  printing: number;
  chargeTotals: { id: string; label: string; amount: number }[];
  chargesTotal: number;
  cutting: number;
  extraTotals: { id: string; label: string; amount: number }[];
  extrasTotal: number;
  grandTotal: number;
  perPiece: number;
  steps: CostStep[];
};

export const chargeAmount = (c: { w: number; h: number; qty: number; rate: number }) =>
  Math.round(c.w * c.h * c.qty * c.rate * 100) / 100;

export function calcCost(i: CostInput): CostResult {
  const totalSheets = i.upsPerSheet > 0 ? Math.ceil(i.qty / i.upsPerSheet) : 0;
  const cutPieces = totalSheets * i.parts;

  const paper = totalSheets * i.sheetPrice;
  const plate = i.plateCount * i.plateRate;
  const printing = i.printRate * i.impressions;

  const chargeTotals = i.charges.map((c) => ({ id: c.id, label: c.label, amount: chargeAmount(c) }));
  const chargesTotal = chargeTotals.reduce((s, c) => s + c.amount, 0);

  const extraTotals = i.extras.map((e) => ({ id: e.id, label: e.label, amount: Math.round(e.amount * 100) / 100 }));
  const extrasTotal = extraTotals.reduce((s, e) => s + e.amount, 0);

  const grandTotal = paper + plate + printing + chargesTotal + i.cutting + extrasTotal;
  const perPiece = i.qty > 0 ? grandTotal / i.qty : 0;

  const n = (v: number) => Math.round(v * 100) / 100;
  const steps: CostStep[] = [
    {
      key: "sheets", labelBn: "শিট লাগবে", labelEn: "Sheets needed",
      formula: `${i.qty} ÷ ${i.upsPerSheet} = ${totalSheets}`,
      value: totalSheets, isMoney: false,
    },
    {
      key: "paper", labelBn: "কাগজ", labelEn: "Paper",
      formula: `${totalSheets} × ৳${i.sheetPrice}`,
      value: n(paper), isMoney: true,
    },
    {
      key: "plate", labelBn: "প্লেট", labelEn: "Plate",
      formula: `৳${i.plateRate} × ${i.plateCount}`,
      value: n(plate), isMoney: true,
    },
    {
      key: "printing", labelBn: "ছাপা", labelEn: "Printing",
      formula: `৳${i.printRate} × ${i.impressions}`,
      value: n(printing), isMoney: true,
    },
  ];
  i.charges.forEach((c, idx) => {
    steps.push({
      key: `chg-${c.id}`,
      labelBn: c.label || `লাইন ${idx + 1}`,
      labelEn: c.label || `Line ${idx + 1}`,
      formula: `${c.w} × ${c.h} × ${c.qty} × ৳${c.rate}`,
      value: chargeAmount(c), isMoney: true,
    });
  });
  if (i.cutting > 0) {
    steps.push({ key: "cut", labelBn: "কাটিং চার্জ", labelEn: "Cutting", formula: "—", value: n(i.cutting), isMoney: true });
  }
  extraTotals.forEach((e, idx) => {
    if (!e.amount) return;
    steps.push({
      key: `extra-${e.id}`,
      labelBn: e.label || `অন্যান্য ${idx + 1}`,
      labelEn: e.label || `Other ${idx + 1}`,
      formula: "—",
      value: e.amount, isMoney: true,
    });
  });

  return {
    totalSheets, cutPieces,
    paper: n(paper), plate: n(plate), printing: n(printing),
    chargeTotals, chargesTotal: n(chargesTotal),
    cutting: n(i.cutting), extraTotals, extrasTotal: n(extrasTotal),
    grandTotal: n(grandTotal),
    perPiece: Math.round(perPiece * 1000) / 1000,
    steps,
  };
}

export const taka = (n: number) =>
  `৳${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

