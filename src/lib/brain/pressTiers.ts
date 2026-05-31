// Press Tier model — Bangladesh real-life machine tiers.
//
// Trained from 17 real scenarios provided by the user. Rule:
//   "যেই machine-এ কাজটা fit হয়, সবচেয়ে ছোট machine-ই best।"
// বড় machine শুধু তখনই recommend হবে যখন size demand করে, অথবা batch
// suggestion আলাদাভাবে opportunity দেখায়।
//
// All sizes here use INCHES because the press industry in BD always
// talks in inches. Piece sizes coming from the rest of the app are in
// mm, so we convert at the boundary.

export type PressTierId = "gto" | "demai" | "dc" | "double-demai";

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

// Default rates from user's training data (Nov 2025).
// User can override per-tier via Settings.
// Max sheet sizes reflect the *printable* range each tier comfortably handles
// in real BD presses — calibrated against the user's 17 scenarios.
export const PRESS_TIERS: PressTier[] = [
  { id: "gto",          name_en: "GTO",          name_bn: "জিটিও",        maxWIn: 14, maxHIn: 20, platePrice: 180, printPer1000: 250 },
  { id: "demai",        name_en: "Demai",        name_bn: "ডিমাই",        maxWIn: 20, maxHIn: 23, platePrice: 220, printPer1000: 300 },
  { id: "dc",           name_en: "DC",           name_bn: "ডিসি",         maxWIn: 22, maxHIn: 30, platePrice: 300, printPer1000: 400 },
  { id: "double-demai", name_en: "Double Demai", name_bn: "ডাবল ডিমাই",  maxWIn: 23, maxHIn: 36, platePrice: 380, printPer1000: 600 },
];

export const PRESS_TIER_MAP: Record<PressTierId, PressTier> = Object.fromEntries(
  PRESS_TIERS.map((t) => [t.id, t]),
) as Record<PressTierId, PressTier>;

export type TierRateOverrides = Partial<Record<PressTierId, { platePrice?: number; printPer1000?: number }>>;

/** Merge user overrides on top of defaults — returns ordered tier list smallest→largest. */
export function getEffectiveTiers(overrides?: TierRateOverrides): PressTier[] {
  if (!overrides) return PRESS_TIERS;
  return PRESS_TIERS.map((t) => {
    const o = overrides[t.id];
    if (!o) return t;
    return {
      ...t,
      platePrice: o.platePrice ?? t.platePrice,
      printPer1000: o.printPer1000 ?? t.printPer1000,
    };
  });
}

const MM_PER_IN = 25.4;
const inToMm = (v: number) => v * MM_PER_IN;

export type PieceFitInput = {
  /** Piece width in mm (no bleed added yet) */
  pieceWMm: number;
  /** Piece height in mm */
  pieceHMm: number;
  /** Bleed mm (added on all 4 sides) */
  bleedMm?: number;
  /** Reserved gripper edge on the long side (mm). Default 10mm. */
  gripperMm?: number;
  /** Allow 90° rotation when checking fit */
  rotate?: boolean;
};

/** Does the piece (with bleed) fit in a tier's max printable sheet? */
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

export type TierColors = { plates: number };
/** Plate count derived from a colors string like "4/0", "1/1", "4/4". */
export function platesFromColors(colors: string, sides: "single" | "both"): number {
  const fb = colors.split("/").map((x) => parseInt(x, 10) || 0);
  const front = fb[0] || 0;
  const back = sides === "both" ? (fb[1] ?? 0) : 0;
  return Math.max(1, front + back);
}

export type TierCostInput = PieceFitInput & {
  qty: number;
  colors: string;     // "1/0" | "2/0" | "4/0" | "4/4" | ...
  sides: "single" | "both";
};

export type TierCost = {
  tier: PressTier;
  fits: boolean;
  rotated: boolean;
  plates: number;
  plateCost: number;
  printRounds: number;     // ceil(qty/1000)
  printCost: number;
  total: number;           // plateCost + printCost   (raw decision cost)
  reason?: string;         // why infeasible / annotation
};

/**
 * Compute the raw decision cost for one tier — matches user's training math:
 *   total = plates × platePrice + ceil(qty/1000) × printPer1000
 *
 * Paper, finishing, wastage etc are intentionally OUT of this number — this
 * is the apples-to-apples comparison number the press operator uses to pick
 * a machine. The full quotation engine adds paper/finishing on top later.
 */
export function costOnTier(tier: PressTier, input: TierCostInput): TierCost {
  const fit = pieceFitsTier(tier, input);
  const plates = platesFromColors(input.colors, input.sides);
  const plateCost = plates * tier.platePrice;
  // Double-side without W&T doubles impressions
  const sidesMultiplier = input.sides === "both" ? 2 : 1;
  const printRounds = Math.ceil(input.qty / 1000) * sidesMultiplier;
  const printCost = printRounds * tier.printPer1000;
  const total = plateCost + printCost;
  return {
    tier,
    fits: fit.fits,
    rotated: fit.rotated,
    plates,
    plateCost,
    printRounds,
    printCost,
    total,
    reason: fit.fits ? undefined : "doesn't fit",
  };
}

export type PickBestTierResult = {
  best: TierCost | null;
  all: TierCost[];           // smallest → largest, infeasible included
  feasible: TierCost[];      // only those that fit
  reasoning: string;         // human-readable Bangla explanation
};

/**
 * Smallest-fits-first decision engine.
 *
 * Rule:
 *  1. Iterate tiers smallest → largest.
 *  2. Skip tiers where piece doesn't fit.
 *  3. Among feasible tiers, pick the one with lowest total cost.
 *     (In practice this is almost always the smallest fitting tier,
 *     because plate & print are cheaper on smaller machines. But we
 *     still pick by cost so the rule holds even if user overrides
 *     rates in unusual ways.)
 */
export function pickBestTier(
  input: TierCostInput,
  overrides?: TierRateOverrides,
): PickBestTierResult {
  const tiers = getEffectiveTiers(overrides);
  const all = tiers.map((t) => costOnTier(t, input));
  const feasible = all.filter((c) => c.fits);
  if (feasible.length === 0) {
    return {
      best: null,
      all,
      feasible: [],
      reasoning: "এই সাইজ কোনো standard machine-এ fit হচ্ছে না।",
    };
  }
  // Cheapest feasible
  const best = feasible.reduce((a, b) => (a.total <= b.total ? a : b));

  // Build reasoning: cite the next-larger feasible tier if any
  const idxInFeasible = feasible.findIndex((c) => c.tier.id === best.tier.id);
  const nextBigger = feasible[idxInFeasible + 1];
  let reasoning = `${best.tier.name_bn}-তে fit হচ্ছে — plate ৳${best.plateCost} + print ৳${best.printCost} = ৳${best.total}`;
  if (nextBigger) {
    const diff = nextBigger.total - best.total;
    reasoning += `। ${nextBigger.tier.name_bn} নিলে ৳${diff} বেশি লাগত — অপ্রয়োজনীয় বড় machine।`;
  }
  return { best, all, feasible, reasoning };
}
