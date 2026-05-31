// Press Tier model — Bangladesh real-life machine tiers.
//
// Trained from 17 real scenarios provided by the user. Rule:
//   "যেই machine-এ কাজটা fit হয়, সবচেয়ে ছোট machine-ই best।"
//
// Tiers are now fully user-editable (add / edit / delete) via /settings.
// The list below is the *seed* — overrides live in localStorage via rates.customTiers.

export type PressTierId = string;

export type PressTier = {
  id: PressTierId;
  name_en: string;
  name_bn: string;
  /** Max printable sheet width in inches */
  maxWIn: number;
  /** Max printable sheet height in inches */
  maxHIn: number;
  /** Plate cost per plate (BDT) */
  platePrice: number;
  /** Print cost per 1000 impressions (BDT) */
  printPer1000: number;
};

// Seed defaults (Nov 2025).
export const DEFAULT_PRESS_TIERS: PressTier[] = [
  { id: "gto",          name_en: "GTO",          name_bn: "জিটিও",        maxWIn: 14, maxHIn: 20, platePrice: 180, printPer1000: 250 },
  { id: "demai",        name_en: "Demai",        name_bn: "ডিমাই",        maxWIn: 20, maxHIn: 23, platePrice: 220, printPer1000: 300 },
  { id: "dc",           name_en: "DC",           name_bn: "ডিসি",         maxWIn: 22, maxHIn: 30, platePrice: 300, printPer1000: 400 },
  { id: "double-demai", name_en: "Double Demai", name_bn: "ডাবল ডিমাই",  maxWIn: 23, maxHIn: 36, platePrice: 380, printPer1000: 600 },
];

/** @deprecated kept for backward import compatibility */
export const PRESS_TIERS = DEFAULT_PRESS_TIERS;

/** @deprecated old override shape, replaced by full customTiers list */
export type TierRateOverrides = Partial<Record<string, { platePrice?: number; printPer1000?: number }>>;

const MM_PER_IN = 25.4;
const inToMm = (v: number) => v * MM_PER_IN;

export type PieceFitInput = {
  pieceWMm: number;
  pieceHMm: number;
  bleedMm?: number;
  gripperMm?: number;
  rotate?: boolean;
};

export function pieceFitsTier(tier: PressTier, p: PieceFitInput): { fits: boolean; rotated: boolean } {
  const bleed = p.bleedMm ?? 3;
  const gripper = p.gripperMm ?? 10;
  const w = p.pieceWMm + bleed * 2;
  const h = p.pieceHMm + bleed * 2;
  const sheetW = inToMm(tier.maxWIn);
  const sheetH = inToMm(tier.maxHIn) - gripper;
  const normal = w <= sheetW && h <= sheetH;
  const rotated = (p.rotate ?? true) && h <= sheetW && w <= sheetH;
  if (normal) return { fits: true, rotated: false };
  if (rotated) return { fits: true, rotated: true };
  return { fits: false, rotated: false };
}

export function platesFromColors(colors: string, sides: "single" | "both"): number {
  const fb = colors.split("/").map((x) => parseInt(x, 10) || 0);
  const front = fb[0] || 0;
  const back = sides === "both" ? (fb[1] ?? 0) : 0;
  return Math.max(1, front + back);
}

export type TierCostInput = PieceFitInput & {
  qty: number;
  colors: string;
  sides: "single" | "both";
};

export type TierCost = {
  tier: PressTier;
  fits: boolean;
  rotated: boolean;
  plates: number;
  plateCost: number;
  printRounds: number;
  printCost: number;
  total: number;
  reason?: string;
};

export function costOnTier(tier: PressTier, input: TierCostInput): TierCost {
  const fit = pieceFitsTier(tier, input);
  const plates = platesFromColors(input.colors, input.sides);
  const plateCost = plates * tier.platePrice;
  const sidesMultiplier = input.sides === "both" ? 2 : 1;
  const printRounds = Math.ceil(input.qty / 1000) * sidesMultiplier;
  const printCost = printRounds * tier.printPer1000;
  return {
    tier,
    fits: fit.fits,
    rotated: fit.rotated,
    plates,
    plateCost,
    printRounds,
    printCost,
    total: plateCost + printCost,
    reason: fit.fits ? undefined : "doesn't fit",
  };
}

export type PickBestTierResult = {
  best: TierCost | null;
  all: TierCost[];
  feasible: TierCost[];
  reasoning: string;
};

/**
 * Smallest-fits-first decision engine.
 * Accepts an explicit tier list (user's custom catalog) or falls back to defaults.
 */
export function pickBestTier(
  input: TierCostInput,
  tiersOrOverrides?: PressTier[] | TierRateOverrides,
): PickBestTierResult {
  let tiers: PressTier[];
  if (Array.isArray(tiersOrOverrides)) {
    tiers = tiersOrOverrides;
  } else if (tiersOrOverrides && typeof tiersOrOverrides === "object") {
    // Legacy: TierRateOverrides — merge on defaults
    tiers = DEFAULT_PRESS_TIERS.map((t) => {
      const o = (tiersOrOverrides as TierRateOverrides)[t.id];
      return o ? { ...t, platePrice: o.platePrice ?? t.platePrice, printPer1000: o.printPer1000 ?? t.printPer1000 } : t;
    });
  } else {
    tiers = DEFAULT_PRESS_TIERS;
  }
  // Sort smallest → largest by area
  tiers = [...tiers].sort((a, b) => a.maxWIn * a.maxHIn - b.maxWIn * b.maxHIn);

  const all = tiers.map((t) => costOnTier(t, input));
  const feasible = all.filter((c) => c.fits);
  if (feasible.length === 0) {
    return { best: null, all, feasible: [], reasoning: "এই সাইজ কোনো standard machine-এ fit হচ্ছে না।" };
  }
  const best = feasible.reduce((a, b) => (a.total <= b.total ? a : b));
  const idxInFeasible = feasible.findIndex((c) => c.tier.id === best.tier.id);
  const nextBigger = feasible[idxInFeasible + 1];
  let reasoning = `${best.tier.name_bn}-তে fit হচ্ছে — plate ৳${best.plateCost} + print ৳${best.printCost} = ৳${best.total}`;
  if (nextBigger) {
    const diff = nextBigger.total - best.total;
    reasoning += `। ${nextBigger.tier.name_bn} নিলে ৳${diff} বেশি লাগত — অপ্রয়োজনীয় বড় machine।`;
  }
  return { best, all, feasible, reasoning };
}
