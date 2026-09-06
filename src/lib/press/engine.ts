// New simple Job calculator engine.
// Flow: full sheet → cut into machine-fit pieces → fit product on a piece →
// sheets needed → step-by-step cost.
// All units in inches, money in BDT.

export type SplitOption = {
  nx: number;              // cuts across width
  ny: number;              // cuts across height
  parts: number;           // nx * ny
  pieceW: number;
  pieceH: number;
  fitsMachine: boolean;
  upsPerPiece: number;     // products per cut piece
  upsPerSheet: number;     // upsPerPiece * parts
  rotated: boolean;        // product rotated inside the piece
  cols: number;
  rows: number;
  wastePct: number;        // unused area of the cut piece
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

export type CostInput = {
  qty: number;
  upsPerSheet: number;
  parts: number;            // cut pieces per full sheet
  pieceW: number;
  pieceH: number;
  sheetPrice: number;       // ৳ per full sheet
  wastagePct: number;       // extra sheets %, 0 = off
  colors: number;           // colors per side
  sides: 1 | 2;
  platePrice: number;       // ৳ per plate
  printPer1000: number;     // ৳ per 1000 impressions (per plate/pass)
  laminationOn: boolean;
  laminationSides: 1 | 2;
  laminationPerSqft: number;
  cutting: number;          // ৳ manual
  extra: number;            // ৳ other (delivery, die, etc.)
  profitPct: number;
};

export type CostStep = {
  key: string;
  labelBn: string;
  labelEn: string;
  formula: string;
  value: number;
  isMoney: boolean;
};

export type CostResult = {
  netSheets: number;
  wasteSheets: number;
  totalSheets: number;
  cutPieces: number;
  plates: number;
  impressionsPerPlate: number;
  paper: number;
  plate: number;
  printing: number;
  lamination: number;
  laminationSqft: number;
  cutting: number;
  extra: number;
  subtotal: number;
  profit: number;
  grandTotal: number;
  perPiece: number;
  steps: CostStep[];
};

export function calcCost(i: CostInput): CostResult {
  const netSheets = i.upsPerSheet > 0 ? Math.ceil(i.qty / i.upsPerSheet) : 0;
  const wasteSheets = Math.ceil(netSheets * (i.wastagePct / 100));
  const totalSheets = netSheets + wasteSheets;
  const cutPieces = totalSheets * i.parts;

  const plates = Math.max(0, i.colors) * i.sides;
  const impressionsPerPlate = cutPieces;
  const per1000Units = Math.max(1, Math.ceil(impressionsPerPlate / 1000));

  const paper = totalSheets * i.sheetPrice;
  const plate = plates * i.platePrice;
  const printing = plates * per1000Units * i.printPer1000;

  const sqftPerPiece = (i.pieceW * i.pieceH) / 144;
  const laminationSqft = i.laminationOn ? sqftPerPiece * cutPieces * i.laminationSides : 0;
  const lamination = laminationSqft * i.laminationPerSqft;

  const subtotal = paper + plate + printing + lamination + i.cutting + i.extra;
  const profit = subtotal * (i.profitPct / 100);
  const grandTotal = subtotal + profit;
  const perPiece = i.qty > 0 ? grandTotal / i.qty : 0;

  const n = (v: number) => Math.round(v * 100) / 100;
  const steps: CostStep[] = [
    {
      key: "sheets", labelBn: "শিট লাগবে", labelEn: "Sheets needed",
      formula: `${i.qty} ÷ ${i.upsPerSheet} = ${netSheets}${wasteSheets ? ` + ${wasteSheets} নষ্ট = ${totalSheets}` : ""}`,
      value: totalSheets, isMoney: false,
    },
    {
      key: "paper", labelBn: "কাগজ", labelEn: "Paper",
      formula: `${totalSheets} × ৳${i.sheetPrice}`,
      value: n(paper), isMoney: true,
    },
    {
      key: "plate", labelBn: "প্লেট", labelEn: "Plate",
      formula: `${plates} × ৳${i.platePrice}`,
      value: n(plate), isMoney: true,
    },
    {
      key: "printing", labelBn: "ছাপা", labelEn: "Printing",
      formula: `${plates} প্লেট × ${per1000Units} × ৳${i.printPer1000} (${cutPieces} ইম্প্রেশন)`,
      value: n(printing), isMoney: true,
    },
  ];
  if (i.laminationOn) {
    steps.push({
      key: "lam", labelBn: "লেমিনেশন", labelEn: "Lamination",
      formula: `${i.pieceW}×${i.pieceH} × ${cutPieces} টুকরা${i.laminationSides === 2 ? " × ২ পাশ" : ""} = ${Math.round(laminationSqft)} sqft × ৳${i.laminationPerSqft}`,
      value: n(lamination), isMoney: true,
    });
  }
  if (i.cutting > 0) {
    steps.push({ key: "cut", labelBn: "কাটিং", labelEn: "Cutting", formula: "ম্যানুয়াল", value: n(i.cutting), isMoney: true });
  }
  if (i.extra > 0) {
    steps.push({ key: "extra", labelBn: "অন্যান্য", labelEn: "Other", formula: "ম্যানুয়াল", value: n(i.extra), isMoney: true });
  }

  return {
    netSheets, wasteSheets, totalSheets, cutPieces, plates, impressionsPerPlate,
    paper: n(paper), plate: n(plate), printing: n(printing),
    lamination: n(lamination), laminationSqft: n(laminationSqft),
    cutting: n(i.cutting), extra: n(i.extra),
    subtotal: n(subtotal), profit: n(profit), grandTotal: n(grandTotal),
    perPiece: Math.round(perPiece * 1000) / 1000,
    steps,
  };
}

export const taka = (n: number) =>
  `৳${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
