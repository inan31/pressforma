export type FoldKind = "flat" | "bifold" | "trifold" | "fourfold8";
export type FoldStyle = "roll" | "z";

export type FoldLayout = {
  widths: number[];
  outside: string[];
  inside: string[];
};

/** Finishing guide only: these values never enter paper or press costing. */
export function foldLayout(kind: FoldKind, productW: number, style: FoldStyle = "roll", requestedInset = 0.12): FoldLayout {
  const panels = kind === "fourfold8" ? 4 : kind === "trifold" ? 3 : 2;
  const inset = Math.max(0, Math.min(requestedInset, productW / (panels + 1)));
  const roll = style === "roll" && panels > 2;
  const outer = (productW + (roll ? inset : 0)) / panels;
  const widths = Array.from({ length: panels }, (_, index) => roll && index === 0 ? outer - inset : outer);

  if (kind === "fourfold8") return { widths, outside: ["6", "7", "8", "1"], inside: ["2", "3", "4", "5"] };
  if (kind === "trifold") return { widths, outside: ["Fold-in", "Back cover", "Front cover"], inside: ["Inside 1", "Inside 2", "Inside 3"] };
  return { widths, outside: ["4 · Back cover", "1 · Front cover"], inside: ["2 · Inside left", "3 · Inside right"] };
}