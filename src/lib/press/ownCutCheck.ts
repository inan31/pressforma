// Presentation-only check for an own cut size (Auto Layout / Notebook): tells the user why it is not used.
// Never changes pricing — engines already fall back to the best cut.
export type OwnCutQuick = "ok" | "machine" | "sheet" | undefined;

const fits = (w: number, h: number, W: number, H: number) => (w <= W + 1e-6 && h <= H + 1e-6) || (h <= W + 1e-6 && w <= H + 1e-6);

export function quickOwnCut(cw: number, ch: number, sheetW: number, sheetH: number, machines: { w: number; h: number; enabled?: boolean }[]): OwnCutQuick {
  if (!(cw > 0 && ch > 0)) return undefined;
  if (sheetW > 0 && sheetH > 0 && !fits(cw, ch, sheetW, sheetH)) return "sheet";
  const on = machines.filter((m) => m.enabled !== false && m.w > 0 && m.h > 0);
  if (on.length && !on.some((m) => fits(cw, ch, m.w, m.h))) return "machine";
  return "ok";
}
