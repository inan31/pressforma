// Default Bangladesh press rates (BDT). User can override in /settings.
// All sizes in inches for paper sheets (industry standard locally).

import { DEFAULT_PLATE_PRICES, type PlateClassId } from "./plateClasses";
import { PRESS_TIERS, type PressTierId, type TierRateOverrides } from "./pressTiers";


export type PaperKey =
  | "offset-80"
  | "art-100"
  | "art-120"
  | "art-card-230"
  | "art-card-250"
  | "art-card-300"
  | "board-300"
  | "board-350";

export type FinishingRates = {
  laminationGloss: number; // per sheet
  laminationMatte: number; // per sheet
  uvFull: number; // per sheet
  spotUv: number; // per sheet
  spotUvSetup: number; // flat per job
  foil: number; // per sheet
  foilSetup: number; // flat per job
  dieCut: number; // per sheet
  dieCutSetup: number; // flat per job
  packagingPer100: number; // per 100 pieces
  carrying: number; // flat per job
};

export type BindingRates = {
  stitched: number;       // flat per job
  perfect: number;        // per book
  spiral: number;         // per book
  cashmemoBook: number;   // per book
};

export type Margins = {
  defaultProfitPct: number;
  defaultVatPct: number;
};

export type Rates = {
  // per sheet 23×36 inch, BDT
  paper: Record<PaperKey, number>;
  // per plate, BDT
  plate: { small: number; medium: number; large: number };
  // per 1000 impressions, BDT
  impression: { small: number; big: number };
  // per 100 sheets, BDT
  cutting: number;
  // sheets
  makereadyWastage: number;
  // 0..1
  runWastagePct: number;
  // new — Solution360 parity
  finishing: FinishingRates;
  bindingRates: BindingRates;
  margins: Margins;
  // BD samity plate-class price list (per plate, BDT) — overrides plate.* bucket when matched
  platePrices: Record<PlateClassId, number>;
  // Phase 7: real BD press-tier overrides (GTO / Demai / DC / Double Demai)
  tierRates: TierRateOverrides;
};

export const DEFAULT_BINDING_RATES: BindingRates = {
  stitched: 200,
  perfect: 12,
  spiral: 15,
  cashmemoBook: 5,
};

export const PAPER_LABEL: Record<PaperKey, { en: string; bn: string }> = {
  "offset-80": { en: "80gsm Offset", bn: "৮০ gsm অফসেট" },
  "art-100": { en: "100gsm Art Paper", bn: "১০০ gsm আর্ট পেপার" },
  "art-120": { en: "120gsm Art Paper", bn: "১২০ gsm আর্ট পেপার" },
  "art-card-230": { en: "230gsm Art Card", bn: "২৩০ gsm আর্ট কার্ড" },
  "art-card-250": { en: "250gsm Art Card", bn: "২৫০ gsm আর্ট কার্ড" },
  "art-card-300": { en: "300gsm Art Card", bn: "৩০০ gsm আর্ট কার্ড" },
  "board-300": { en: "300gsm Board", bn: "৩০০ gsm বোর্ড" },
  "board-350": { en: "350gsm Board", bn: "৩৫০ gsm বোর্ড" },
};

export const DEFAULT_FINISHING: FinishingRates = {
  laminationGloss: 1.5,
  laminationMatte: 2.0,
  uvFull: 1.0,
  spotUv: 2.5,
  spotUvSetup: 1500,
  foil: 3.0,
  foilSetup: 2000,
  dieCut: 0.8,
  dieCutSetup: 2500,
  packagingPer100: 30,
  carrying: 300,
};

export const DEFAULT_MARGINS: Margins = {
  defaultProfitPct: 20,
  defaultVatPct: 0,
};

export const DEFAULT_RATES: Rates = {
  paper: {
    "offset-80": 18,
    "art-100": 28,
    "art-120": 34,
    "art-card-230": 55,
    "art-card-250": 62,
    "art-card-300": 72,
    "board-300": 78,
    "board-350": 95,
  },
  plate: { small: 150, medium: 200, large: 280 },
  impression: { small: 400, big: 1200 },
  cutting: 50,
  makereadyWastage: 100,
  runWastagePct: 0.03,
  finishing: DEFAULT_FINISHING,
  bindingRates: DEFAULT_BINDING_RATES,
  margins: DEFAULT_MARGINS,
  platePrices: DEFAULT_PLATE_PRICES,
  tierRates: Object.fromEntries(
    PRESS_TIERS.map((t) => [t.id, { platePrice: t.platePrice, printPer1000: t.printPer1000 }]),
  ) as TierRateOverrides,
};

const KEY = "pf.rates";

export function loadRates(): Rates {
  if (typeof window === "undefined") return DEFAULT_RATES;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_RATES;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_RATES,
      ...parsed,
      paper: { ...DEFAULT_RATES.paper, ...(parsed.paper || {}) },
      plate: { ...DEFAULT_RATES.plate, ...(parsed.plate || {}) },
      impression: { ...DEFAULT_RATES.impression, ...(parsed.impression || {}) },
      finishing: { ...DEFAULT_FINISHING, ...(parsed.finishing || {}) },
      bindingRates: { ...DEFAULT_BINDING_RATES, ...(parsed.bindingRates || {}) },
      margins: { ...DEFAULT_MARGINS, ...(parsed.margins || {}) },
      platePrices: { ...DEFAULT_PLATE_PRICES, ...(parsed.platePrices || {}) },
      tierRates: { ...DEFAULT_RATES.tierRates, ...(parsed.tierRates || {}) },
    };
  } catch {
    return DEFAULT_RATES;
  }
}

export function saveRates(r: Rates) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(r));
}

export function resetRates() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(KEY);
}
