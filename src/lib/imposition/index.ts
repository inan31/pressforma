/**
 * PressForma imposition engine.
 * Pure functions. All units stored in inches internally.
 */

export type Unit = "in" | "cm";
export const IN_PER_CM = 0.393701;
export const toIn = (v: number, u: Unit) => (u === "in" ? v : v * IN_PER_CM);
export const fromIn = (v: number, u: Unit) => (u === "in" ? v : v / IN_PER_CM);

export type ProductPreset = {
  id: string;
  name_en: string;
  name_bn: string;
  defaultCut: [number, number]; // inches
  defaultSheet: string;          // sheet id
  bleed: number;                 // inches per side
  mode: "grid" | "lock-bottom"; // imposition mode
};

export type SheetPreset = {
  id: string;
  label: string;
  w: number; // inches
  h: number;
};

export type MachinePreset = {
  id: string;
  name: string;
  printArea: [number, number]; // inches (w, h)
  gripper: number;             // inches
};

export type PaperType = { id: string; name_en: string; name_bn: string };

export const PAPER_TYPES: PaperType[] = [
  { id: "art-card", name_en: "Art Card", name_bn: "আর্ট কার্ড" },
  { id: "art-paper", name_en: "Art Paper", name_bn: "আর্ট পেপার" },
  { id: "offset", name_en: "Offset", name_bn: "অফসেট" },
  { id: "newsprint", name_en: "Newsprint", name_bn: "নিউজপ্রিন্ট" },
  { id: "duplex", name_en: "Duplex Board", name_bn: "ডুপ্লেক্স বোর্ড" },
  { id: "swedish", name_en: "Swedish Board", name_bn: "সুইডিশ বোর্ড" },
];

export const SHEETS: SheetPreset[] = [
  { id: "20x30", label: "20 × 30 in", w: 20, h: 30 },
  { id: "20x36", label: "20 × 36 in", w: 20, h: 36 },
  { id: "22x28", label: "22 × 28 in", w: 22, h: 28 },
  { id: "22x35", label: "22 × 35 in", w: 22, h: 35 },
  { id: "22x14", label: "22 × 14 in", w: 22, h: 14 },
  { id: "18x23", label: "18 × 23 in (Demy)", w: 18, h: 23 },
  { id: "23x36", label: "23 × 36 in (Double Demy)", w: 23, h: 36 },
  { id: "25x35.5", label: "25 × 35.5 in", w: 25, h: 35.5 },
  { id: "28x22", label: "28 × 22 in", w: 28, h: 22 },
];

export const MACHINES: MachinePreset[] = [
  { id: "gto52", name: "Heidelberg GTO 52", printArea: [14, 20], gripper: 0.5 },
  { id: "mo", name: "Heidelberg MO", printArea: [19, 25.5], gripper: 0.5 },
  { id: "kord", name: "Heidelberg KORD", printArea: [18, 25], gripper: 0.5 },
  { id: "sord", name: "Double Demy SORD", printArea: [23, 36], gripper: 0.5 },
];

export const PRODUCTS: ProductPreset[] = [
  { id: "visiting-card", name_en: "Visiting Card", name_bn: "ভিজিটিং কার্ড", defaultCut: [3.5, 2], defaultSheet: "22x28", bleed: 0.08, mode: "grid" },
  { id: "memo", name_en: "Memo / Bill Book", name_bn: "মেমো / বিল বুক", defaultCut: [5.5, 8.5], defaultSheet: "18x23", bleed: 0.08, mode: "grid" },
  { id: "letterhead", name_en: "Letterhead / Pad", name_bn: "লেটারহেড / প্যাড", defaultCut: [8.5, 11], defaultSheet: "18x23", bleed: 0.08, mode: "grid" },
  { id: "brochure", name_en: "Brochure / Catalogue", name_bn: "ব্রোশিয়ার / ক্যাটালগ", defaultCut: [8.5, 11], defaultSheet: "22x28", bleed: 0.1, mode: "grid" },
  { id: "book-cover", name_en: "Book Cover", name_bn: "বইয়ের কভার", defaultCut: [5.5, 8.5], defaultSheet: "22x14", bleed: 0.1, mode: "grid" },
  { id: "sticker", name_en: "Sticker / Label", name_bn: "স্টিকার / লেবেল", defaultCut: [3, 3], defaultSheet: "20x30", bleed: 0.12, mode: "grid" },
  { id: "hangtag", name_en: "Hangtag", name_bn: "হ্যাংট্যাগ", defaultCut: [2.5, 4], defaultSheet: "22x28", bleed: 0.1, mode: "grid" },
  { id: "medicine-box", name_en: "Medicine Box (Lock-bottom)", name_bn: "মেডিসিন বক্স (Lock-bottom)", defaultCut: [4, 6], defaultSheet: "28x22", bleed: 0.1, mode: "lock-bottom" },
  { id: "dozen-box", name_en: "Dozen / Outer Box", name_bn: "ডজন / আউটার বক্স", defaultCut: [8, 10], defaultSheet: "28x22", bleed: 0.1, mode: "grid" },
  { id: "shopping-bag", name_en: "Shopping Bag", name_bn: "শপিং ব্যাগ", defaultCut: [10, 14], defaultSheet: "23x36", bleed: 0.1, mode: "grid" },
  { id: "calendar", name_en: "Calendar Page", name_bn: "ক্যালেন্ডার পেজ", defaultCut: [7, 5], defaultSheet: "22x28", bleed: 0.08, mode: "grid" },
  { id: "custom", name_en: "Custom", name_bn: "কাস্টম", defaultCut: [4, 6], defaultSheet: "22x28", bleed: 0.08, mode: "grid" },
];

/** Sheet → Plate (trim 0.25" each side, but presets override for known sizes from Bangladesh book). */
const PLATE_OVERRIDES: Record<string, [number, number]> = {
  "22x28": [21.5, 27.75],
  "22x35": [21.5, 34.75],
  "22x14": [21.75, 13.5],
  "18x23": [17.5, 22.75],
  "23x36": [22.5, 35.5],
  "28x22": [27.75, 21.5],
  "20x30": [19.5, 29.7],
};
export function sheetToPlate(sheetId: string, sheetW: number, sheetH: number): [number, number] {
  if (PLATE_OVERRIDES[sheetId]) return PLATE_OVERRIDES[sheetId];
  return [Math.max(0, sheetW - 0.5), Math.max(0, sheetH - 0.5)];
}

export type ImposeInput = {
  cutW: number; cutH: number; qty: number; bleed: number;
  sheetW: number; sheetH: number; sheetId: string;
  gripper: number;
  mode: "grid" | "lock-bottom";
};

export type Placement = { x: number; y: number; w: number; h: number; rotated: boolean; kind: "piece" | "combo" };

export type ImposeResult = {
  plateW: number; plateH: number;
  usableW: number; usableH: number;
  gripper: number;
  pieceW: number; pieceH: number; // piece including bleed
  cols: number; rows: number;
  perSheet: number;
  totalSheets: number;
  used: number;        // sq inches
  area: number;        // sq inches (plate)
  wastagePct: number;
  rotated: boolean;
  placements: Placement[];
};

export function impose(input: ImposeInput): ImposeResult {
  const [plateW, plateH] = sheetToPlate(input.sheetId, input.sheetW, input.sheetH);
  const gripper = Math.max(0, input.gripper);
  const usableW = plateW;
  const usableH = Math.max(0, plateH - gripper);

  // piece including bleed on each side
  const pw = input.cutW + 2 * input.bleed;
  const ph = input.cutH + 2 * input.bleed;

  function tryFit(W: number, H: number, w: number, h: number) {
    const cols = Math.floor(W / w);
    const rows = Math.floor(H / h);
    return { cols, rows, n: cols * rows };
  }

  const a = tryFit(usableW, usableH, pw, ph);
  const b = tryFit(usableW, usableH, ph, pw);
  const useB = b.n > a.n;
  const chosen = useB ? b : a;
  const useW = useB ? ph : pw;
  const useH = useB ? pw : ph;

  // build placements (centered in usable area)
  const gridW = chosen.cols * useW;
  const gridH = chosen.rows * useH;
  const ox = (usableW - gridW) / 2;
  const oy = (usableH - gridH) / 2;
  const placements: Placement[] = [];
  for (let r = 0; r < chosen.rows; r++) {
    for (let c = 0; c < chosen.cols; c++) {
      placements.push({
        x: ox + c * useW,
        y: oy + r * useH,
        w: useW,
        h: useH,
        rotated: useB,
        kind: "piece",
      });
    }
  }

  // lock-bottom mirror: split pieces — left half normal, right half mirrored
  if (input.mode === "lock-bottom" && placements.length > 1) {
    // visual hint only; the kind stays "piece"
  }

  const perSheet = chosen.n;
  const totalSheets = perSheet > 0 ? Math.ceil(input.qty / perSheet) : 0;
  const area = plateW * plateH;
  const used = perSheet * useW * useH;
  const wastagePct = area > 0 ? Math.max(0, ((area - used) / area) * 100) : 100;

  return {
    plateW, plateH, usableW, usableH, gripper,
    pieceW: useW, pieceH: useH,
    cols: chosen.cols, rows: chosen.rows,
    perSheet, totalSheets, used, area, wastagePct,
    rotated: useB,
    placements,
  };
}
