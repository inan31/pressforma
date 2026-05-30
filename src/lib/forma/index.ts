/**
 * PressForma Forma Generator
 * Standard book signature page-pairing.
 */

export type FormaType = "4-juri" | "8-b2b" | "8-juri" | "16-b2b";

export type FormaOption = {
  id: FormaType;
  name_en: string;
  name_bn: string;
  pagesPerSheet: number;
  cols: number;
  rows: number;
  /** front[row][col] and back[row][col] — 1-indexed page numbers for first signature */
  pattern: { front: number[][]; back: number[][] };
  description_en: string;
  description_bn: string;
};

/**
 * Standard print-industry imposition patterns.
 * Generated for the FIRST signature only — multi-signature scales up by adding offsets.
 */
export const FORMAS: FormaOption[] = [
  {
    id: "4-juri",
    name_en: "4-page Juri Pin",
    name_bn: "৪+৪ জুরি পিন",
    pagesPerSheet: 4,
    cols: 2, rows: 1,
    pattern: {
      front: [[4, 1]],
      back:  [[2, 3]],
    },
    description_en: "4 pages: 2-up imposition, ideal for saddle-stitched booklets.",
    description_bn: "৪ পেজ: ২-আপ imposition, saddle-stitch বুকলেটের জন্য।",
  },
  {
    id: "8-b2b",
    name_en: "8-page Back-to-Back",
    name_bn: "৮-পেজ B2B",
    pagesPerSheet: 8,
    cols: 4, rows: 1,
    pattern: {
      front: [[8, 1, 5, 4]],
      back:  [[2, 7, 6, 3]],
    },
    description_en: "8 pages printed back-to-back on one sheet, single fold + cut.",
    description_bn: "৮ পেজ এক শিটে back-to-back, এক fold + cut।",
  },
  {
    id: "8-juri",
    name_en: "8-page Juri",
    name_bn: "৮+৮ জুরি",
    pagesPerSheet: 8,
    cols: 4, rows: 2,
    pattern: {
      front: [
        [8, 1, 4, 5],
        [9, 16, 13, 12],
      ],
      back: [
        [2, 7, 6, 3],
        [15, 10, 11, 14],
      ],
    },
    description_en: "8-page juri fold, 2 signatures per sheet for thicker books.",
    description_bn: "৮ পেজ জুরি ভাঁজ, এক শিটে ২ সিগনেচার।",
  },
  {
    id: "16-b2b",
    name_en: "16-page Back-to-Back",
    name_bn: "১৬-পেজ B2B",
    pagesPerSheet: 16,
    cols: 4, rows: 2,
    pattern: {
      // Industry standard 16-page signature
      front: [
        [16, 1, 4, 13],
        [9, 8, 5, 12],
      ],
      back: [
        [2, 15, 14, 3],
        [7, 10, 11, 6],
      ],
    },
    description_en: "16-page signature: fold thrice, trim — standard book forma.",
    description_bn: "১৬-পেজ সিগনেচার: ৩ বার fold, trim — standard বই ফর্মা।",
  },
];

export type FormaInput = {
  type: FormaType;
  totalPages: number;
  pageW: number;  // mm trimmed
  pageH: number;
  sheetW: number; // mm
  sheetH: number;
  bleed: number;  // mm
  gutter: number; // mm between pages
  gripper: number;// mm
};

export type FormaResult = {
  option: FormaOption;
  signatures: number;
  blankPages: number;
  imposedW: number;  // mm total grid width
  imposedH: number;  // mm total grid height
  fitsSheet: boolean;
  utilization: number;
  pages: { front: number[][]; back: number[][] }; // adjusted for actual page count
};

export function calcForma(input: FormaInput): FormaResult {
  const opt = FORMAS.find((f) => f.id === input.type)!;
  const ppi = opt.pagesPerSheet;
  const signatures = Math.ceil(input.totalPages / ppi);
  const totalUsed = signatures * ppi;
  const blankPages = totalUsed - input.totalPages;

  // For now render the first signature's pattern (blanks shown as 0)
  const map = (n: number) => (n > input.totalPages ? 0 : n);
  const pages = {
    front: opt.pattern.front.map((row) => row.map(map)),
    back:  opt.pattern.back.map((row) => row.map(map)),
  };

  const imposedW = opt.cols * (input.pageW + 2 * input.bleed) + (opt.cols - 1) * input.gutter;
  const imposedH = opt.rows * (input.pageH + 2 * input.bleed) + (opt.rows - 1) * input.gutter;

  const usableH = input.sheetH - input.gripper;
  const fitsSheet = imposedW <= input.sheetW && imposedH <= usableH;
  const utilization = fitsSheet ? (imposedW * imposedH) / (input.sheetW * input.sheetH) * 100 : 0;

  return { option: opt, signatures, blankPages, imposedW, imposedH, fitsSheet, utilization, pages };
}
