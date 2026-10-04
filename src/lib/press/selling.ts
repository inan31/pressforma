/** Selling price only; production costs remain untouched. */
export function sellingPrice(cost: number, profit: string | undefined, extra: string | undefined) {
  const pct = (v: string | undefined) => {
    const n = parseFloat((v ?? "").replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))));
    return Number.isFinite(n) ? Math.max(0, n) : 0;
  };
  return Math.round(cost * (1 + pct(profit) / 100) * (1 + pct(extra) / 100) * 100) / 100;
}