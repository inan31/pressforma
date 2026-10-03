// Default Bangladesh press rates (BDT). User can override in /settings.
// All sizes in inches for paper sheets (industry standard locally).

import { DEFAULT_PLATE_PRICES, PLATE_CLASSES, type PlateClass, type PlateClassId } from "./plateClasses";
import { PAPER_CATALOG, type PaperCatalogEntry } from "./paperCatalog";
import { DEFAULT_PRESS_TIERS, type PressTier, type TierRateOverrides } from "./pressTiers";
import { MACHINES as DEFAULT_MACHINES, SHEETS as DEFAULT_SHEETS, type MachinePreset, type SheetPreset } from "@/lib/imposition";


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
  laminationGloss: number;
  laminationMatte: number;
  uvFull: number;
  spotUv: number;
  spotUvSetup: number;
  foil: number;
  foilSetup: number;
  dieCut: number;
  dieCutSetup: number;
  packagingPer100: number;
  carrying: number;
};

export type BindingRates = {
  stitched: number;
  perfect: number;
  spiral: number;
  cashmemoBook: number;
};

export type Margins = { defaultProfitPct: number; defaultVatPct: number };

export type Rates = {
  paper: Record<PaperKey, number>;
  plate: { small: number; medium: number; large: number };
  impression: { small: number; big: number };
  cutting: number;
  makereadyWastage: number;
  runWastagePct: number;
  finishing: FinishingRates;
  bindingRates: BindingRates;
  margins: Margins;
  platePrices: Record<PlateClassId, number>;
  /** @deprecated use customTiers */
  tierRates: TierRateOverrides;
  // Editable catalogs (Phase 8) — full lists, user can add/edit/delete
  customTiers: PressTier[];
  customPlateClasses: PlateClass[];
  customPaperCatalog: PaperCatalogEntry[];
  customMachines: MachinePreset[];
  customSheets: SheetPreset[];
};

export const DEFAULT_BINDING_RATES: BindingRates = {
  stitched: 200, perfect: 12, spiral: 15, cashmemoBook: 5,
};

export const PAPER_LABEL: Record<PaperKey, { en: string; bn: string }> = {
  "offset-80": { en: "80gsm Offset", bn: "80 gsm অফসেট" },
  "art-100": { en: "100gsm Art Paper", bn: "100 gsm আর্ট পেপার" },
  "art-120": { en: "120gsm Art Paper", bn: "120 gsm আর্ট পেপার" },
  "art-card-230": { en: "230gsm Art Card", bn: "230 gsm আর্ট কার্ড" },
  "art-card-250": { en: "250gsm Art Card", bn: "250 gsm আর্ট কার্ড" },
  "art-card-300": { en: "300gsm Art Card", bn: "300 gsm আর্ট কার্ড" },
  "board-300": { en: "300gsm Board", bn: "300 gsm বোর্ড" },
  "board-350": { en: "350gsm Board", bn: "350 gsm বোর্ড" },
};

export const DEFAULT_FINISHING: FinishingRates = {
  laminationGloss: 1.5, laminationMatte: 2.0, uvFull: 1.0,
  spotUv: 2.5, spotUvSetup: 1500, foil: 3.0, foilSetup: 2000,
  dieCut: 0.8, dieCutSetup: 2500, packagingPer100: 30, carrying: 300,
};

export const DEFAULT_MARGINS: Margins = { defaultProfitPct: 20, defaultVatPct: 0 };

const cloneDefaults = () => ({
  customTiers: DEFAULT_PRESS_TIERS.map((t) => ({ ...t })),
  customPlateClasses: PLATE_CLASSES.map((p) => ({ ...p })),
  customPaperCatalog: PAPER_CATALOG.map((p) => ({ ...p, sizes: p.sizes.map((s) => ({ ...s })), gsm: [...p.gsm] })),
  customMachines: DEFAULT_MACHINES.map((m) => ({ ...m, printArea: [...m.printArea] as [number, number] })),
  customSheets: DEFAULT_SHEETS.map((s) => ({ ...s })),
});

export const DEFAULT_RATES: Rates = {
  paper: {
    "offset-80": 18, "art-100": 28, "art-120": 34,
    "art-card-230": 55, "art-card-250": 62, "art-card-300": 72,
    "board-300": 78, "board-350": 95,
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
  tierRates: {},
  ...cloneDefaults(),
};

const KEY = "pf.rates";

export function loadRates(): Rates {
  if (typeof window === "undefined") return DEFAULT_RATES;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_RATES;
    const parsed = JSON.parse(raw);
    const seeded = cloneDefaults();
    const merged: Rates = {
      ...DEFAULT_RATES,
      ...parsed,
      paper: { ...DEFAULT_RATES.paper, ...(parsed.paper || {}) },
      plate: { ...DEFAULT_RATES.plate, ...(parsed.plate || {}) },
      impression: { ...DEFAULT_RATES.impression, ...(parsed.impression || {}) },
      finishing: { ...DEFAULT_FINISHING, ...(parsed.finishing || {}) },
      bindingRates: { ...DEFAULT_BINDING_RATES, ...(parsed.bindingRates || {}) },
      margins: { ...DEFAULT_MARGINS, ...(parsed.margins || {}) },
      platePrices: { ...DEFAULT_PLATE_PRICES, ...(parsed.platePrices || {}) },
      tierRates: parsed.tierRates || {},
      customTiers: Array.isArray(parsed.customTiers) && parsed.customTiers.length ? parsed.customTiers : seeded.customTiers,
      customPlateClasses: Array.isArray(parsed.customPlateClasses) && parsed.customPlateClasses.length ? parsed.customPlateClasses : seeded.customPlateClasses,
      customPaperCatalog: Array.isArray(parsed.customPaperCatalog) && parsed.customPaperCatalog.length ? parsed.customPaperCatalog : seeded.customPaperCatalog,
      customMachines: Array.isArray(parsed.customMachines) && parsed.customMachines.length ? parsed.customMachines : seeded.customMachines,
      customSheets: Array.isArray(parsed.customSheets) && parsed.customSheets.length ? parsed.customSheets : seeded.customSheets,
    };
    // Migrate old tierRates overrides onto customTiers (first load only).
    if (parsed.tierRates && (!parsed.customTiers || !parsed.customTiers.length)) {
      merged.customTiers = merged.customTiers.map((t) => {
        const o = parsed.tierRates[t.id];
        return o ? { ...t, platePrice: o.platePrice ?? t.platePrice, printPer1000: o.printPer1000 ?? t.printPer1000 } : t;
      });
    }
    return merged;
  } catch {
    return DEFAULT_RATES;
  }
}

export function saveRates(r: Rates) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(r));
  try {
    window.dispatchEvent(new CustomEvent("pf:settings-changed"));
  } catch {
    /* ignore */
  }
}

export function resetRates() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(KEY);
  try {
    window.dispatchEvent(new CustomEvent("pf:settings-changed"));
  } catch {
    /* ignore */
  }
}

// Convenience getters used across the app
export const getTiers = () => loadRates().customTiers;
export const getMachines = () => loadRates().customMachines;
export const getSheets = () => loadRates().customSheets;
export const getPlateClassesCatalog = () => loadRates().customPlateClasses;
export const getPaperCatalogList = () => loadRates().customPaperCatalog;

// ─── Single Source of Truth: per-size, per-GSM paper price ────────────────
// Resolves a PaperKey ("offset-80", "art-card-230") + sheet size to its real
// ৳/sheet price. Falls back to legacy `rates.paper[key]` (which represents the
// 23×36 reference price) scaled by area when no per-size entry exists.

/** PaperKey → catalog family id. */
export function paperKeyToFamilyId(key: PaperKey): string {
  if (key.startsWith("offset")) return "offset";
  if (key.startsWith("art-card")) return "art-card";
  if (key.startsWith("art-")) return "art-paper";
  if (key.startsWith("board")) return "duplex-board";
  return "offset";
}

/** PaperKey → GSM number (80, 100, 230 …). */
export function paperKeyToGsm(key: PaperKey): number {
  const m = key.match(/(\d+)$/);
  return m ? parseInt(m[1], 10) : 0;
}

const REF_AREA = 23 * 36; // legacy `rates.paper[key]` is per 23×36 sheet

/**
 * ৳/sheet for the given paper at the given sheet size.
 * If no sheet size passed, returns the legacy 23×36 reference price.
 */
export function getPaperPrice(
  rates: Rates,
  key: PaperKey,
  sheetWIn?: number,
  sheetHIn?: number,
): number {
  const famId = paperKeyToFamilyId(key);
  const gsm = paperKeyToGsm(key);
  if (sheetWIn != null && sheetHIn != null) {
    const fam = rates.customPaperCatalog.find((p) => p.id === famId);
    if (fam) {
      const size = fam.sizes.find(
        (s) => Math.abs(s.wIn - sheetWIn) < 0.6 && Math.abs(s.hIn - sheetHIn) < 0.6,
      );
      const cell = size?.prices?.[gsm];
      if (cell && cell > 0) return cell;
    }
  }
  // Fallback: area-scale the legacy flat rate so different sheet sizes
  // produce different costs even before the user fills the price grid.
  const base = rates.paper[key] ?? 0;
  if (sheetWIn == null || sheetHIn == null) return base;
  return base * ((sheetWIn * sheetHIn) / REF_AREA);
}

