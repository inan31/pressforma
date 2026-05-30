// Default Bangladesh press rates (BDT). User can override in /settings.
// All sizes in inches for paper sheets (industry standard locally).

export type PaperKey =
  | "offset-80"
  | "art-100"
  | "art-120"
  | "art-card-230"
  | "art-card-250"
  | "art-card-300"
  | "board-300"
  | "board-350";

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
