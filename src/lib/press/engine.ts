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
  /** Single-side only: leftover strip filled with products turned the other way. */
  strip?: { cols: number; rows: number };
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
  /** 1 for normal / Sheetwise / Work-and-Turn; 2 for Work-and-Tumble (top & bottom gripper). */
  gripperEdges?: 1 | 2;
  /** margin deducted from every side (registration marks etc.) */
  margin: number;
  /** gap between two products */
  gap: number;
};

export type FitResult = { count: number; cols: number; rows: number; rotated: boolean };

export function fitOnPiece(i: FitInput, force?: "straight" | "turned"): FitResult {
  const gEdges = i.gripperEdges ?? 1;
  const usableW = Math.max(0, i.pieceW - 2 * i.margin);
  const usableH = Math.max(0, i.pieceH - i.gripper * gEdges - 2 * i.margin);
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
  /** 1 for single / Sheetwise / Work-and-Turn; 2 for Work-and-Tumble (2-Gripper). */
  gripperEdges?: 1 | 2;
  margin: number;
  gap: number;
  /** max divisions tried per axis */
  maxDiv?: number;
  /** Smallest piece the press can feed; default = half the machine size. */
  minPieceW?: number;
  minPieceH?: number;
  /** User's own cut size: only this piece (either way round) is tried. */
  forcePiece?: { w: number; h: number };
};

function fitsMachine(w: number, h: number, mw: number, mh: number) {
  return (w <= mw && h <= mh) || (h <= mw && w <= mh);
}

/** Smallest piece the press can feed; blank settings = half the machine size. One rule for Job and Gang. */
export function minFeed(machineW: number, machineH: number, minW?: number, minH?: number) {
  return {
    mS: minW && minW > 0 ? minW : Math.min(machineW, machineH) / 2,
    mL: minH && minH > 0 ? minH : Math.max(machineW, machineH) / 2,
  };
}

export type CutCandidate = {
  w: number;
  h: number;
  parts: number;
  cutsX: number;
  cutsY: number;
  trimmed: boolean;   // piece trimmed down to the machine on the polar cutter
  rawW: number;
  rawH: number;
  fits: boolean;
};

/**
 * Every sensible cut of the full sheet that fits the machine — the single source
 * used by both the single-Job engine and the Gang planners, so one product gives
 * the same plan everywhere. Families: equal divisions, machine-size strips, and
 * (only when no equal cut fits) a small edge trim down to the machine.
 * Slivers under the machine's minimum feed size are dropped unless nothing else fits.
 */
export function cutCandidates(
  sheetW: number,
  sheetH: number,
  machineW: number,
  machineH: number,
  minW?: number,
  minH?: number,
  maxDiv = 8,
): CutCandidate[] {
  if (!(machineW > 0 && machineH > 0) || sheetW <= 0 || sheetH <= 0)
    return [{ w: sheetW, h: sheetH, parts: 1, cutsX: 1, cutsY: 1, trimmed: false, rawW: sheetW, rawH: sheetH, fits: true }];
  const ok = (w: number, h: number) => fitsMachine(w, h, machineW + 1e-6, machineH + 1e-6);
  const { mS, mL } = minFeed(machineW, machineH, minW, minH);
  const feedable = (w: number, h: number) => Math.min(w, h) >= mS - 0.01 && Math.max(w, h) >= mL - 0.01;

  const seen = new Set<string>();
  const all: CutCandidate[] = [];
  const push = (w: number, h: number, cutsX: number, cutsY: number, trimmed: boolean, rawW: number, rawH: number) => {
    if (w <= 0 || h <= 0) return;
    const key = `${cutsX}x${cutsY}@${Math.round(w * 100)}x${Math.round(h * 100)}`;
    if (seen.has(key)) return;
    seen.add(key);
    all.push({ w: round(w), h: round(h), parts: cutsX * cutsY, cutsX, cutsY, trimmed, rawW: round(rawW), rawH: round(rawH), fits: true });
  };

  // Equal divisions + machine-size strips (the real-world "cut to press size").
  const dimsW = new Set<number>();
  const dimsH = new Set<number>();
  for (let k = 1; k <= maxDiv; k++) {
    dimsW.add(sheetW / k);
    dimsH.add(sheetH / k);
  }
  [machineW, machineH].forEach((d) => {
    if (d > 0) {
      if (d <= sheetW) dimsW.add(d);
      if (d <= sheetH) dimsH.add(d);
    }
  });
  dimsW.forEach((pw) => {
    dimsH.forEach((ph) => {
      if (!ok(pw, ph)) return;
      const cutsX = Math.floor((sheetW + 1e-6) / pw);
      const cutsY = Math.floor((sheetH + 1e-6) / ph);
      if (cutsX < 1 || cutsY < 1) return;
      // A piece that does not divide the sheet evenly leaves a polar-trim edge.
      const trimmed = cutsX * pw < sheetW - 0.05 || cutsY * ph < sheetH - 0.05;
      push(pw, ph, cutsX, cutsY, trimmed, pw, ph);
    });
  });

  // No equal cut fits: trim the edge off (polar cutter) down to the machine, fewest parts first.
  if (!all.length) {
    for (let n = 1; n <= maxDiv * maxDiv; n++) for (let a = 1; a <= maxDiv; a++) {
      if (n % a || n / a > maxDiv) continue;
      const b = n / a, rw = sheetW / a, rh = sheetH / b;
      const t = [[Math.min(rw, machineW), Math.min(rh, machineH)], [Math.min(rw, machineH), Math.min(rh, machineW)]].sort((x, y) => y[0] * y[1] - x[0] * x[1])[0];
      // only a small edge trim (≤ 25%), otherwise the cut is pointless
      if (t[0] * t[1] >= rw * rh * 0.75) push(t[0], t[1], a, b, true, rw, rh);
    }
  }

  const feed = all.filter((c) => feedable(c.w, c.h));
  // Exact cuts first (no polar waste), then fewest parts; trimmed pieces only after exact ones.
  return (feed.length ? feed : all).sort((a, b) => Number(a.trimmed) - Number(b.trimmed) || a.parts - b.parts);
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
  const gEdges = i.gripperEdges ?? 1;
  const allowW = 2 * i.margin;
  const allowH = i.gripper * gEdges + 2 * i.margin;
  [i.prodW, i.prodH].forEach((p) => {
    if (p + allowW <= i.sheetW) dimsW.add(p + allowW);
    if (p + allowH <= i.sheetH) dimsH.add(p + allowH);
  });

  const sheetArea = i.sheetW * i.sheetH;
  const seen = new Set<string>();
  const out: SplitOption[] = [];

  const pairs: [number, number][] = [];
  if (i.forcePiece) pairs.push([i.forcePiece.w, i.forcePiece.h], [i.forcePiece.h, i.forcePiece.w]);
  else dimsW.forEach((pw) => dimsH.forEach((ph) => pairs.push([pw, ph])));
  {
    pairs.forEach(([pw, ph]) => {
      if (pw <= 0 || ph <= 0) return;
      if (!fitsMachine(pw, ph, i.machineW, i.machineH)) return;
      const cutsX = Math.floor((i.sheetW + 1e-6) / pw);
      const cutsY = Math.floor((i.sheetH + 1e-6) / ph);
      if (cutsX < 1 || cutsY < 1) return;
      const f = fitOnPiece({
        pieceW: pw, pieceH: ph,
        prodW: i.prodW, prodH: i.prodH,
        gripper: i.gripper, gripperEdges: gEdges, margin: i.margin, gap: i.gap,
      });
      if (f.count <= 0) return;
      const parts = cutsX * cutsY;
      const used = f.count * parts * (i.prodW * i.prodH);
      const id = `${cutsX}x${cutsY}@${round(pw)}x${round(ph)}`;
      if (seen.has(id)) return;
      seen.add(id);
      // Single-side mixed fill: straight rows, then the leftover width strip filled with
      // turned products (and vice versa) — the designer's trick to waste no paper.
      const pureBest = Math.max(
        fitOnPiece({ pieceW: pw, pieceH: ph, prodW: i.prodW, prodH: i.prodH, gripper: i.gripper, gripperEdges: gEdges, margin: i.margin, gap: i.gap }, "straight").count,
        fitOnPiece({ pieceW: pw, pieceH: ph, prodW: i.prodW, prodH: i.prodH, gripper: i.gripper, gripperEdges: gEdges, margin: i.margin, gap: i.gap }, "turned").count,
      );
      const mixedOf = (force: "straight" | "turned") => {
        const g = fitOnPiece({ pieceW: pw, pieceH: ph, prodW: i.prodW, prodH: i.prodH, gripper: i.gripper, gripperEdges: gEdges, margin: i.margin, gap: i.gap }, force);
        if (g.count <= 0) return null;
        const usableW = Math.max(0, pw - 2 * i.margin);
        const usableH = Math.max(0, ph - i.gripper * gEdges - 2 * i.margin);
        const w = i.prodW + i.gap, h = i.prodH + i.gap;
        const gridW = g.rotated ? h : w;      // width of one product cell in the main grid
        const cellH = g.rotated ? w : h;      // height of one product cell in the main grid
        const leftoverW = usableW - (g.cols * gridW - i.gap);
        const stripCols = g.cols > 0 ? Math.floor((leftoverW + i.gap) / (g.rotated ? w : h)) : 0;
        const stripRows = Math.floor((usableH + i.gap) / (g.rotated ? h : w));
        const extra = stripCols > 0 && stripRows > 0 ? stripCols * stripRows : 0;
        if (extra <= 0 || g.count + extra <= pureBest) return null;
        return { g, strip: { cols: stripCols, rows: stripRows }, count: g.count + extra };
      };
      for (const force of ["straight", "turned"] as const) {
        const m = mixedOf(force);
        if (m) out.push({
          id: `${id}~m${force === "turned" ? "t" : "s"}`, cutsX, cutsY, parts,
          pieceW: round(pw), pieceH: round(ph), fitsMachine: true,
          upsPerPiece: m.count, upsPerSheet: m.count * parts, rotated: m.g.rotated,
          cols: m.g.cols, rows: m.g.rows, strip: m.strip,
          wastePct: sheetArea > 0 ? Math.max(0, ((sheetArea - m.count * parts * i.prodW * i.prodH) / sheetArea) * 100) : 100,
        });
      }
      // Work-and-Turn needs even columns (>=2); Work-and-Tumble needs even rows (>=2).
      // When the default orientation has an odd count on the required axis, also offer the turned orientation.
      const wantEvenCols = gEdges === 1 && f.cols % 2 === 1;
      const wantEvenRows = gEdges === 2 && f.rows % 2 === 1;
      if (wantEvenCols || wantEvenRows) {
        const g = fitOnPiece({ pieceW: pw, pieceH: ph, prodW: i.prodW, prodH: i.prodH, gripper: i.gripper, gripperEdges: gEdges, margin: i.margin, gap: i.gap }, f.rotated ? "straight" : "turned");
        const helps = (wantEvenCols && g.cols >= 2 && g.cols % 2 === 0) || (wantEvenRows && g.rows >= 2 && g.rows % 2 === 0);
        if (g.count > 0 && helps) out.push({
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
  }

  // A press cannot feed thin slivers (e.g. 2×16" on GTO). Drop pieces smaller than
  // the machine's minimum feed size (default: half the machine), unless nothing else fits.
  const { mS, mL } = minFeed(i.machineW, i.machineH, i.minPieceW, i.minPieceH);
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
  /** Optional size display (screen unit). Default = inches with ". */
  size?: { f: (n: number) => string; u: string },
): string {
  const a = ascii ? " -> " : " → ";
  const x = ascii ? " x " : "×";
  const q = size ? ` ${size.u}` : ascii ? "" : '"';
  const F = (n: number) => (size ? size.f(n) : String(n));
  const cut =
    o.parts > 1
      ? (bn
          ? `${o.cutsX}${x}${o.cutsY} = ${o.parts} টুকরা (${F(o.pieceW)}${x}${F(o.pieceH)}${q})`
          : `${o.cutsX}${x}${o.cutsY} = ${o.parts} parts (${F(o.pieceW)}${x}${F(o.pieceH)}${q})`)
      : (bn ? `কাটা লাগবে না (${F(o.pieceW)}${x}${F(o.pieceH)}${q})` : `no cutting (${F(o.pieceW)}${x}${F(o.pieceH)}${q})`);
  // Piece smaller than an equal cut: extra edge is trimmed off on the polar cutter.
  const wasteW = round(sheetW - o.cutsX * o.pieceW), wasteH = round(sheetH - o.cutsY * o.pieceH);
  const off = [wasteW > 0.05 ? `${F(wasteW)}${q}` : "", wasteH > 0.05 ? `${F(wasteH)}${q}` : ""].filter(Boolean);
  const trimNote = off.length
    ? (bn ? ` · পোলারে ${off.join(" ও ")} কেটে` : ` · trim ${off.join(" and ")} off on the polar cutter`)
    : "";
  const cutT = cut + trimNote;


  return bn
    ? [
        `${F(sheetW)}${x}${F(sheetH)}${q} শিট`,
        cutT,
        `প্রতি টুকরায় ${o.upsPerPiece} পিস`,
        `প্রতি শিটে ${o.upsPerSheet} পিস`,
      ].join(a)
    : [
        `${F(sheetW)}${x}${F(sheetH)}${q} sheet`,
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
  /** Extra full sheets for make-ready/waste (ওয়েস্টেজ), added on top. */
  spareSheets?: number;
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
  const spare = Math.max(0, Math.floor(i.spareSheets ?? 0));
  const totalSheets = Math.ceil(cutPieces / parts) + spare;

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
      formula: `${i.qty} ÷ ${upsPerPiece} = ${cutPieces} → ${cutPieces} ÷ ${parts}${spare ? ` + ${spare}` : ""} = ${totalSheets}`,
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

// One shared formatter: same text as n.toLocaleString("en-US", { maximumFractionDigits: 2 }), much faster.
const TAKA_FMT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
export const taka = (n: number) => `৳${TAKA_FMT.format(n)}`;

