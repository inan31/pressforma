import { pdfCur } from "@/lib/currency";
import { pdfCur } from "@/lib/currency";
// Tiny helper — full legacy cost engine deleted in Stage 4.
// Kept exports limited to formatters reused by /quotation.
// Keeps up to 2 decimals so rates like 1.6 are never rounded to 2.
export function formatBDT(n: number): string {
  if (!isFinite(n)) return `${pdfCur()} 0`;
  const rounded = Math.round(n * 100) / 100;
  return `${pdfCur()} ${rounded.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}
