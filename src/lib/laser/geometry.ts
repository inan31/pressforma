/** Inch-based fixed grids shared by the calculation and drawings. */
export function fitCount(W: number, H: number, w: number, h: number, margin = 0, gap = 0) {
  if (!(W > 0 && H > 0 && w > 0 && h > 0)) return { ups: 0, cols: 0, rows: 0, turned: false };
  margin = Math.max(0, margin); gap = Math.max(0, gap);
  const uw = W - 2 * margin, uh = H - 2 * margin;
  const grid = (a: number, b: number) => ({ cols: Math.max(0, Math.floor((uw + gap + 1e-9) / (a + gap))), rows: Math.max(0, Math.floor((uh + gap + 1e-9) / (b + gap))) });
  const s = grid(w, h), t = grid(h, w);
  const su = s.cols * s.rows, tu = t.cols * t.rows;
  return tu > su ? { ups: tu, ...t, turned: true } : { ups: su, ...s, turned: false };
}
/** tone = item colour index (shared sheets); empty = blank back of a one-sided piece. */
export type PlanCell = { x: number; y: number; w: number; h: number; label: string; page?: number | null; color?: boolean; fold?: boolean; turned?: boolean; tone?: number; empty?: boolean };
export type DrawingPlan = { title: string; W: number; H: number; cells: PlanCell[]; note: string; legend?: { label: string; tone: number }[] };
/** Size text in the user's unit, e.g. "3.5 in". Default = inches. */
export type Fmt = (inches: number) => string;
export const inchFmt: Fmt = (n) => `${sizeText(n)} ইঞ্চি`;
export const sizeText = (n: number) => Number(n.toFixed(3)).toString();
export function coverSize(w: number, h: number, spineMm = 0, bleedMm = 0) {
  const spineIn = Math.max(0, spineMm) / 25.4, bleedIn = Math.max(0, bleedMm) / 25.4;
  return { openW: w * 2 + spineIn, openH: h, printW: w * 2 + spineIn + bleedIn * 2, printH: h + bleedIn * 2, spineIn, bleedIn };
}