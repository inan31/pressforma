// Tiny helper — full legacy cost engine deleted in Stage 4.
// Kept exports limited to formatters reused by /quotation.
export function formatBDT(n: number): string {
  if (!isFinite(n)) return "Tk 0";
  return `Tk ${Math.round(n).toLocaleString("en-US")}`;
}
