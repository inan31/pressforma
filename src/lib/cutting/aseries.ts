// BD A-series paper sizes (inches) — based on user's local print-shop standard.
// Source: image-138 reference card.

export type ASeriesEntry = {
  name: string;        // "A4"
  w: number;           // inches (short side first)
  h: number;           // inches (long side)
  alt?: [number, number]; // optional alternate size for same label (e.g. A3)
};

export const A_SERIES: ASeriesEntry[] = [
  { name: "A0",  w: 23,   h: 36 },
  { name: "A2",  w: 18,   h: 23 },
  { name: "A3",  w: 11.5, h: 18, alt: [12, 23] },
  { name: "A4",  w: 8.5,  h: 11.25 },
  { name: "A5",  w: 7,    h: 10 },
  { name: "A6",  w: 7.5,  h: 8.6 },
  { name: "A8",  w: 5.5,  h: 8.5 },
  { name: "A16", w: 5.5,  h: 4.25 },
];

const TOL = 0.35; // inches

const close = (a: number, b: number) => Math.abs(a - b) <= TOL;

function matches(pw: number, ph: number, ew: number, eh: number) {
  const [a, b] = pw <= ph ? [pw, ph] : [ph, pw];
  const [c, d] = ew <= eh ? [ew, eh] : [eh, ew];
  return close(a, c) && close(b, d);
}

/** Returns the A-series label that best matches `w × h` (inches), or null. */
export function matchAseries(w: number, h: number): string | null {
  for (const e of A_SERIES) {
    if (matches(w, h, e.w, e.h)) return e.name;
    if (e.alt && matches(w, h, e.alt[0], e.alt[1])) return e.name;
  }
  return null;
}
