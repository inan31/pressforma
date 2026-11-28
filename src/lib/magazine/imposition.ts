export type FormaStyle = "back-to-back" | "b2b-8" | "b2b-16" | "jury-8-8" | "jury-16-16" | "auto";

/** Methods tried per forma size when the shop lets the app pick ("auto"). */
export const autoStyles = (size: number): FormaStyle[] =>
  size === 32 ? ["jury-16-16"] : size === 16 ? ["b2b-16", "jury-8-8", "back-to-back"] : size === 8 ? ["b2b-8", "back-to-back"] : ["back-to-back"];

/** Short per-line method name for cards and labels. */
export const styleShort = (style?: FormaStyle) =>
  style === "b2b-8" ? "Work-and-Turn"
    : style === "b2b-16" ? "Work-and-Tumble (2-Gripper)"
      : style === "jury-8-8" || style === "jury-16-16" ? "Sheetwise" : "";

/** One plain shop line explaining the method (display only). */
export const styleNote = (style?: FormaStyle) =>
  style === "jury-8-8" || style === "jury-16-16" ? "Sheetwise (আলাদা প্লেট): এক শিটে দুই ফর্মা, একবার কেটে আলাদা — কাজ তাড়াতাড়ি হয়"
    : style === "b2b-8" ? "Work-and-Turn (এক প্লেট): পাশে উল্টে ছাপা, একই গ্রিপার"
      : style === "b2b-16" ? "Work-and-Tumble (এক প্লেট, 2-Gripper): উপর-নিচে উল্টে ছাপা, দুই কিনারায় গ্রিপার" : "";

export type ImposedPage = {
  page: number;
  head: "up" | "down" | "left" | "right";
};

export type ImpositionSide = ImposedPage[][];

export type Imposition = {
  front: ImpositionSide;
  back: ImpositionSide;
};

export type SamePlateImposition = {
  /** The one physical plate: front and back page sets joined together. */
  plate: ImpositionSide;
  /** What lands on the sheet after it is turned for the second pass. */
  turned: ImpositionSide;
  turn: "side" | "end";
};

const add = (side: ImpositionSide, offset: number): ImpositionSide =>
  side.map((row) => row.map((cell) => ({ ...cell, page: cell.page + offset })));

const FOUR: Imposition = {
  front: [[{ page: 4, head: "down" }, { page: 1, head: "down" }]],
  back: [[{ page: 2, head: "up" }, { page: 3, head: "up" }]],
};

// Matches the supplied 8-page back-to-back plate reference.
const EIGHT: Imposition = {
  front: [
    [{ page: 6, head: "down" }, { page: 3, head: "down" }],
    [{ page: 2, head: "up" }, { page: 7, head: "up" }],
  ],
  back: [
    [{ page: 5, head: "down" }, { page: 4, head: "down" }],
    [{ page: 8, head: "up" }, { page: 1, head: "up" }],
  ],
};

// Standard 16-page back-to-back signature: four columns by two rows per side.
const SIXTEEN: Imposition = {
  front: [
    [{ page: 16, head: "down" }, { page: 5, head: "down" }, { page: 12, head: "down" }, { page: 9, head: "down" }],
    [{ page: 1, head: "up" }, { page: 8, head: "up" }, { page: 13, head: "up" }, { page: 4, head: "up" }],
  ],
  back: [
    [{ page: 2, head: "down" }, { page: 15, head: "down" }, { page: 6, head: "down" }, { page: 11, head: "down" }],
    [{ page: 7, head: "up" }, { page: 10, head: "up" }, { page: 3, head: "up" }, { page: 14, head: "up" }],
  ],
};

const jurySide = (side: "front" | "back"): ImpositionSide => {
  const first = EIGHT[side];
  const second = add(first, 8);
  return first.map((row, r) => [...row, ...(second[r] ?? [])]);
};

const jurySixteenSide = (side: "front" | "back"): ImpositionSide => [
  ...SIXTEEN[side],
  ...add(SIXTEEN[side], 16),
];

export function formaImposition(size: number, startPage = 1, style: FormaStyle = "back-to-back"): Imposition {
  const base = size === 32 && style === "jury-16-16"
    ? { front: jurySixteenSide("front"), back: jurySixteenSide("back") }
    : size === 4
    ? FOUR
    : size === 8
      ? EIGHT
      : style === "jury-8-8"
        ? { front: jurySide("front"), back: jurySide("back") }
        : SIXTEEN;
  const offset = Math.max(0, startPage - 1);
  return { front: add(base.front, offset), back: add(base.back, offset) };
}

const flipHead = (head: ImposedPage["head"], axis: "side" | "end"): ImposedPage["head"] => {
  if (axis === "side") return head === "left" ? "right" : head === "right" ? "left" : head;
  return head === "up" ? "down" : head === "down" ? "up" : head;
};

/**
 * Same-plate B2B is one full plate, not two half-empty front/back plates.
 * 8 pages join left/right (4×2); 16 pages join top/bottom (4×4).
 */
export function samePlateImposition(size: 8 | 16, startPage = 1): SamePlateImposition {
  const imposed = formaImposition(size, startPage, size === 8 ? "b2b-8" : "b2b-16");
  const turn: SamePlateImposition["turn"] = size === 8 ? "side" : "end";
  const plate = size === 8
    ? imposed.front.map((row, r) => [...row, ...(imposed.back[r] ?? [])])
    : [...imposed.front, ...imposed.back];
  const turned = turn === "side"
    ? plate.map((row) => [...row].reverse().map((cell) => ({ ...cell, head: flipHead(cell.head, turn) })))
    : [...plate].reverse().map((row) => row.map((cell) => ({ ...cell, head: flipHead(cell.head, turn) })));
  return { plate, turned, turn };
}

export const formaStyleLabel = (style: FormaStyle) =>
  style === "b2b-8" ? "8 পৃষ্ঠা Work-and-Turn (একই প্লেট)"
    : style === "b2b-16" ? "16 পৃষ্ঠা Work-and-Tumble / 2-Gripper (একই প্লেট)"
      : style === "jury-8-8" ? "8+8 = 16 পৃষ্ঠা Sheetwise (আলাদা প্লেট)"
        : style === "jury-16-16" ? "16+16 = 32 পৃষ্ঠা Sheetwise (আলাদা প্লেট)"
          : style === "auto" ? "সেরা উপায় নিজে বাছাই"
          : "Sheetwise (আলাদা প্লেট)";

export const isSamePlateStyle = (style: FormaStyle) => style === "b2b-8" || style === "b2b-16";
/** Same-plate B2B: one plate set serves both sides (the larger colour count); all others need front + back. */
export const formaPlates = (front: number, back: number, style: FormaStyle) => isSamePlateStyle(style) ? Math.max(front, back) : front + back;

export const formaStylePages = (style: FormaStyle) =>
  style === "b2b-8" ? 8 : style === "b2b-16" || style === "jury-8-8" ? 16 : style === "jury-16-16" ? 32 : 0;