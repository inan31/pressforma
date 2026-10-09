export type FormaStyle = "back-to-back" | "jury-8-8";

export type ImposedPage = {
  page: number;
  head: "up" | "down" | "left" | "right";
};

export type ImpositionSide = ImposedPage[][];

export type Imposition = {
  front: ImpositionSide;
  back: ImpositionSide;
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

export function formaImposition(size: number, startPage = 1, style: FormaStyle = "back-to-back"): Imposition {
  const base = size === 4
    ? FOUR
    : size === 8
      ? EIGHT
      : style === "jury-8-8"
        ? { front: jurySide("front"), back: jurySide("back") }
        : SIXTEEN;
  const offset = Math.max(0, startPage - 1);
  return { front: add(base.front, offset), back: add(base.back, offset) };
}

export const formaStyleLabel = (style: FormaStyle) =>
  style === "jury-8-8" ? "8+8 জুরি ফর্মা" : "16 পৃষ্ঠা ব্যাক টু ব্যাক ফর্মা";