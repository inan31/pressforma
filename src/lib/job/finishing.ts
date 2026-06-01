// Stage 8 — finishing & add-on cost engine.
// Pure helpers — no React, no DOM.

export type FinishingType =
  | "lamination_matte"
  | "lamination_gloss"
  | "spot_uv"
  | "die_cut"
  | "foiling"
  | "embossing"
  | "gumming"
  | "numbering"
  | "scoring"
  | "perforation";

export type FinishingBasis = "per_piece" | "per_sheet" | "per_job";

export interface FinishingRate {
  type: FinishingType;
  rate: number; // ৳ per unit
  basis: FinishingBasis;
}

export const FINISHING_LABELS: Record<FinishingType, { bn: string; en: string; emoji: string }> = {
  lamination_matte: { bn: "ম্যাট লেমিনেশন", en: "Matte Lamination", emoji: "✦" },
  lamination_gloss: { bn: "গ্লস লেমিনেশন", en: "Gloss Lamination", emoji: "✧" },
  spot_uv:          { bn: "স্পট UV",         en: "Spot UV",          emoji: "❍" },
  die_cut:          { bn: "ডাই কাট",         en: "Die-cut",          emoji: "✂" },
  foiling:          { bn: "ফয়েলিং",          en: "Foiling",          emoji: "★" },
  embossing:        { bn: "এম্বসিং",         en: "Embossing",        emoji: "▣" },
  gumming:          { bn: "গামিং",           en: "Gumming",          emoji: "▤" },
  numbering:        { bn: "নাম্বারিং",        en: "Numbering",        emoji: "№" },
  scoring:          { bn: "স্কোরিং",         en: "Scoring",          emoji: "│" },
  perforation:      { bn: "পারফোরেশন",      en: "Perforation",      emoji: "┊" },
};

export const FINISHING_ORDER: FinishingType[] = [
  "lamination_matte",
  "lamination_gloss",
  "spot_uv",
  "die_cut",
  "foiling",
  "embossing",
  "gumming",
  "numbering",
  "scoring",
  "perforation",
];

export const DEFAULT_FINISHING_RATES: FinishingRate[] = [
  { type: "lamination_matte", rate: 0.30, basis: "per_piece" },
  { type: "lamination_gloss", rate: 0.25, basis: "per_piece" },
  { type: "spot_uv",          rate: 0.50, basis: "per_piece" },
  { type: "die_cut",          rate: 0.40, basis: "per_piece" },
  { type: "foiling",          rate: 1.20, basis: "per_piece" },
  { type: "embossing",        rate: 0.80, basis: "per_piece" },
  { type: "gumming",          rate: 0.15, basis: "per_piece" },
  { type: "numbering",        rate: 0.10, basis: "per_piece" },
  { type: "scoring",          rate: 2.00, basis: "per_sheet" },
  { type: "perforation",      rate: 2.50, basis: "per_sheet" },
];

const STORAGE_KEY = "pf.job.finishingRates";

export function loadFinishingRates(): FinishingRate[] {
  if (typeof window === "undefined") return DEFAULT_FINISHING_RATES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FINISHING_RATES;
    const parsed = JSON.parse(raw) as FinishingRate[];
    // Merge with defaults so newly added types appear automatically.
    return DEFAULT_FINISHING_RATES.map(
      (d) => parsed.find((p) => p.type === d.type) ?? d,
    );
  } catch {
    return DEFAULT_FINISHING_RATES;
  }
}

export function saveFinishingRates(rates: FinishingRate[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rates));
  } catch {}
}

export function getRate(rates: FinishingRate[], type: FinishingType): FinishingRate {
  return (
    rates.find((r) => r.type === type) ??
    DEFAULT_FINISHING_RATES.find((r) => r.type === type)!
  );
}

export interface FinishingCostInput {
  selected: FinishingType[];
  rates: FinishingRate[];
  qty: number;        // pieces for this job
  sheetShare: number; // sheets allocated to this job (can be fractional)
}

export interface FinishingCostResult {
  breakdown: Partial<Record<FinishingType, number>>;
  total: number;
}

export function calcFinishingCost(input: FinishingCostInput): FinishingCostResult {
  const { selected, rates, qty, sheetShare } = input;
  const breakdown: Partial<Record<FinishingType, number>> = {};
  let total = 0;
  for (const type of selected) {
    const r = getRate(rates, type);
    let amount = 0;
    if (r.basis === "per_piece") amount = r.rate * qty;
    else if (r.basis === "per_sheet") amount = r.rate * Math.max(0, sheetShare);
    else if (r.basis === "per_job") amount = r.rate;
    breakdown[type] = amount;
    total += amount;
  }
  return { breakdown, total };
}
