/**
 * Comparison box in "real copies": when the shop says the printed quantity (e.g. 2000 pieces)
 * makes fewer finished copies (e.g. 1000 bags of 2 parts), comparing N copies prices N × ratio prints.
 * Presentation only — never changes the main cost.
 */
export function printQtyFor(copies: number, printQty: number, pieces: number): number {
  if (!(pieces > 0) || !(printQty > 0)) return copies;
  return Math.max(1, Math.round((copies * printQty) / pieces));
}
