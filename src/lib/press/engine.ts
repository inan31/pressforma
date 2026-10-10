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

export function fitOnPiece(i: FitInput, force?: "straight" | "turned"): FitResult {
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
  const useB = force === "turned" ? true : force === "straight" ? false : b.n > a.n;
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
  /** Smallest piece the press can feed; default = half the machine size. */
  minPieceW?: number;
  minPieceH?: number;
};

function fitsMachine(w: number, h: number, mw: number, mh: number) {
  return (w <= mw && h <= mh) || (h <= mw && w <= mh);
}

/**
 * All sensible ways to cut the full sheet, best first.
 * Two families are tried:
 *  - equal division (sheet / n on each axis)
 *  - strip cutting at fixed piece sizes (machine max etc.), leftover is waste
 */
export function splitOptions(i: SplitInput): SplitOption[] {
  const max = i.maxDiv ?? 8;
  if (i.sheetW <= 0 || i.sheetH <= 0 || i.prodW <= 0 || i.prodH <= 0) return [];

  const dimsW = new Set<number>();
  const dimsH = new Set<number>();
  for (let k = 1; k <= max; k++) {
    dimsW.add(i.sheetW / k);
    dimsH.add(i.sheetH / k);
  }
  // Machine-max strips (both orientations) — the real-world "cut to press size".
  [i.machineW, i.machineH].forEach((d) => {
    if (d > 0) {
      if (d <= i.sheetW) dimsW.add(d);
      if (d <= i.sheetH) dimsH.add(d);
    }
  });
  // Tight strips just around the product (+ allowances).
  const allowW = 2 * i.margin;
  const allowH = i.gripper + 2 * i.margin;
  [i.prodW, i.prodH].forEach((p) => {
    if (p + allowW <= i.sheetW) dimsW.add(p + allowW);
    if (p + allowH <= i.sheetH) dimsH.add(p + allowH);
  });

  const sheetArea = i.sheetW * i.sheetH;
  const seen = new Set<string>();
  const out: SplitOption[] = [];

  dimsW.forEach((pw) => {
    dimsH.forEach((ph) => {
      if (pw <= 0 || ph <= 0) return;
      if (!fitsMachine(pw, ph, i.machineW, i.machineH)) return;
      const cutsX = Math.floor((i.sheetW + 1e-6) / pw);
      const cutsY = Math.floor((i.sheetH + 1e-6) / ph);
      if (cutsX < 1 || cutsY < 1) return;
      const f = fitOnPiece({
        pieceW: pw, pieceH: ph,
        prodW: i.prodW, prodH: i.prodH,
        gripper: i.gripper, margin: i.margin, gap: i.gap,
      });
      if (f.count <= 0) return;
      const parts = cutsX * cutsY;
      const used = f.count * parts * (i.prodW * i.prodH);
      const id = `${cutsX}x${cutsY}@${round(pw)}x${round(ph)}`;
      if (seen.has(id)) return;
      seen.add(id);
      // Back-to-back needs an even column count: with odd columns also offer the other orientation.
      if (f.cols % 2 === 1) {
        const g = fitOnPiece({ pieceW: pw, pieceH: ph, prodW: i.prodW, prodH: i.prodH, gripper: i.gripper, margin: i.margin, gap: i.gap }, f.rotated ? "straight" : "turned");
        if (g.count > 0 && g.cols % 2 === 0) out.push({
          id: id + "~t", cutsX, cutsY, parts, pieceW: round(pw), pieceH: round(ph), fitsMachine: true,
          upsPerPiece: g.count, upsPerSheet: g.count * parts, rotated: g.rotated, cols: g.cols, rows: g.rows,
          wastePct: sheetArea > 0 ? Math.max(0, ((sheetArea - g.count * parts * i.prodW * i.prodH) / sheetArea) * 100) : 100,
        });
      }
      out.push({
        id, cutsX, cutsY, parts,
        pieceW: round(pw), pieceH: round(ph),
        fitsMachine: true,
        upsPerPiece: f.count,
        upsPerSheet: f.count * parts,
        rotated: f.rotated,
        cols: f.cols, rows: f.rows,
        wastePct: sheetArea > 0 ? Math.max(0, ((sheetArea - used) / sheetArea) * 100) : 100,
      });
    });
  });

  // A press cannot feed thin slivers (e.g. 2×16" on GTO). Drop pieces smaller than
  // the machine's minimum feed size (default: half the machine), unless nothing else fits.
  const mS = i.minPieceW && i.minPieceW > 0 ? i.minPieceW : Math.min(i.machineW, i.machineH) / 2;
  const mL = i.minPieceH && i.minPieceH > 0 ? i.minPieceH : Math.max(i.machineW, i.machineH) / 2;
  const feedable = out.filter((o) => Math.min(o.pieceW, o.pieceH) >= mS - 0.01 && Math.max(o.pieceW, o.pieceH) >= mL - 0.01);
  return (feedable.length ? feedable : out).sort((a, b) =>
    b.upsPerSheet - a.upsPerSheet ||
    a.parts - b.parts ||
    a.wastePct - b.wastePct
  );
}


const round = (n: number) => Math.round(n * 100) / 100;

/**
 * One-line, plain-language cutting instruction an operator can follow:
 * `28×44" sheet → 4 parts (13×19") → 1 pc per part → 4 pcs per sheet`
 * `ascii` swaps the arrow/× for PDF fonts that lack those glyphs.
 */
export function cutPlanSentence(
  sheetW: number,
  sheetH: number,
  o: Pick<SplitOption, "cutsX" | "cutsY" | "parts" | "pieceW" | "pieceH" | "upsPerPiece" | "upsPerSheet">,
  bn: boolean,
  ascii = false,
): string {
  const a = ascii ? " -> " : " → ";
  const x = ascii ? " x " : "×";
  const q = ascii ? "" : '"';
  const cut =
    o.parts > 1
      ? (bn
          ? `${o.cutsX}${x}${o.cutsY} = ${o.parts} টুকরা (${o.pieceW}${x}${o.pieceH}${q})`
          : `${o.cutsX}${x}${o.cutsY} = ${o.parts} parts (${o.pieceW}${x}${o.pieceH}${q})`)
      : (bn ? `কাটা লাগবে না (${o.pieceW}${x}${o.pieceH}${q})` : `no cutting (${o.pieceW}${x}${o.pieceH}${q})`);
  // Piece smaller than an equal cut: extra edge is trimmed off on the polar cutter.
  const wasteW = round(sheetW - o.cutsX * o.pieceW), wasteH = round(sheetH - o.cutsY * o.pieceH);
  const off = [wasteW > 0.05 ? `${wasteW}${q}` : "", wasteH > 0.05 ? `${wasteH}${q}` : ""].filter(Boolean);
  const trimNote = off.length
    ? (bn ? ` · পোলারে ${off.join(" ও ")} কেটে` : ` · trim ${off.join(" and ")} off on the polar cutter`)
    : "";
  const cutT = cut + trimNote;


  return bn
    ? [
        `${sheetW}${x}${sheetH}${q} শিট`,
        cutT,
        `প্রতি টুকরায় ${o.upsPerPiece} পিস`,
        `প্রতি শিটে ${o.upsPerSheet} পিস`,
      ].join(a)
    : [
        `${sheetW}${x}${sheetH}${q} sheet`,
        cutT,
        `${o.upsPerPiece} pc per part`,
        `${o.upsPerSheet} pcs per sheet`,
      ].join(a);
}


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
  upsPerPiece?: number;     // products per cut piece (drives the whole calc)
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
  const parts = i.parts > 0 ? i.parts : 1;
  const upsPerPiece = i.upsPerPiece && i.upsPerPiece > 0
    ? i.upsPerPiece
    : (i.upsPerSheet > 0 ? i.upsPerSheet / parts : 0);
  // Real-world order: cut pieces go into the press, then we work back to full sheets.
  const cutPieces = upsPerPiece > 0 ? Math.ceil(i.qty / upsPerPiece) : 0;
  const totalSheets = Math.ceil(cutPieces / parts);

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
      key: "sheets", labelBn: "কাটা শিট ও ফুল শিট", labelEn: "Press sheets & full sheets",
      formula: `${i.qty} ÷ ${upsPerPiece} = ${cutPieces} → ${cutPieces} ÷ ${parts} = ${totalSheets}`,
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

