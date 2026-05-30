/**
 * PressForma Spine Calculator
 * Bangladesh print industry standard formulas.
 * All output in mm; inch conversion: mm / 25.4.
 */

export type PaperKind = "offset" | "newsprint" | "art-paper" | "art-card" | "bond" | "swedish";
export type Binding = "perfect" | "saddle" | "hardcover";

export type PaperOption = { id: PaperKind; name_en: string; name_bn: string; bulk: number; gsmOptions: number[] };

/** Thickness (mm) per gsm — bulk factor */
export const PAPERS: PaperOption[] = [
  { id: "offset",    name_en: "Offset",        name_bn: "অফসেট",          bulk: 0.00130, gsmOptions: [60, 70, 80, 100, 120] },
  { id: "newsprint", name_en: "Newsprint",     name_bn: "নিউজপ্রিন্ট",   bulk: 0.00150, gsmOptions: [45, 48, 52, 55] },
  { id: "art-paper", name_en: "Art Paper",     name_bn: "আর্ট পেপার",     bulk: 0.00090, gsmOptions: [80, 100, 115, 128, 150] },
  { id: "art-card",  name_en: "Art Card",      name_bn: "আর্ট কার্ড",     bulk: 0.00110, gsmOptions: [200, 230, 250, 300, 350] },
  { id: "bond",      name_en: "Bond Paper",    name_bn: "বন্ড পেপার",     bulk: 0.00130, gsmOptions: [70, 80, 90, 100] },
  { id: "swedish",   name_en: "Swedish Board", name_bn: "সুইডিশ বোর্ড",   bulk: 0.00115, gsmOptions: [230, 250, 280, 300, 350] },
];

export const BINDINGS: { id: Binding; name_en: string; name_bn: string }[] = [
  { id: "perfect",   name_en: "Perfect Bind",       name_bn: "পারফেক্ট বাইন্ড" },
  { id: "saddle",    name_en: "Saddle Stitch",      name_bn: "স্যাডল স্টিচ (পিন)" },
  { id: "hardcover", name_en: "Hardcover (Case)",   name_bn: "হার্ডকভার (কেস)" },
];

export type SpineInput = {
  pages: number;             // total inner pages
  paper: PaperKind;
  gsm: number;
  binding: Binding;
  safety: number;            // mm, default 1
  trimW: number;             // mm, trimmed cover width (each side)
  trimH: number;             // mm, trimmed cover height
  bleed: number;             // mm, bleed each side, default 3
  boardThickness?: number;   // mm, only for hardcover, default 3
};

export type SpineResult = {
  thicknessPerSheet: number; // mm (single sheet = 2 pages)
  spineMM: number;           // final spine width mm
  spineIN: number;
  coverWidthMM: number;      // total flat cover: bleed + cover + spine + cover + bleed
  coverHeightMM: number;     // trimH + 2*bleed
  pagesUsed: number;
  warning?: string;
};

export function calcSpine(input: SpineInput): SpineResult {
  const paper = PAPERS.find((p) => p.id === input.paper)!;
  const thicknessPerSheet = input.gsm * paper.bulk; // mm per leaf (2 pages)
  const sheets = Math.ceil(input.pages / 2);

  let spineMM = 0;
  let warning: string | undefined;

  if (input.binding === "perfect") {
    spineMM = sheets * thicknessPerSheet + input.safety;
    if (input.pages < 32) warning = "Perfect bind এর জন্য কমপক্ষে 32 পেজ recommended।";
  } else if (input.binding === "saddle") {
    // saddle: every leaf adds thickness but center pages get compressed
    spineMM = (sheets * thicknessPerSheet) / 2 + input.safety;
    if (input.pages > 64) warning = "Saddle stitch এ ৬৪ পেজের বেশি hole পড়তে পারে।";
    if (input.pages % 4 !== 0) warning = "Saddle stitch এর পেজ ৪ এর গুণিতক হতে হবে।";
  } else {
    // hardcover: perfect bind + 2 boards
    const board = input.boardThickness ?? 3;
    spineMM = sheets * thicknessPerSheet + input.safety + 2 * board;
    if (input.pages < 48) warning = "Hardcover এর জন্য কমপক্ষে 48 পেজ recommended।";
  }

  const coverWidthMM = 2 * input.trimW + spineMM + 2 * input.bleed;
  const coverHeightMM = input.trimH + 2 * input.bleed;

  return {
    thicknessPerSheet,
    spineMM,
    spineIN: spineMM / 25.4,
    coverWidthMM,
    coverHeightMM,
    pagesUsed: input.pages,
    warning,
  };
}
