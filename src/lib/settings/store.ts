// Stage 1: Unified Settings Store — single source of truth for the entire app.
//
// All app data (papers, product presets, plate/impression rates, press tiers,
// defaults, finishing, binding) lives behind one API: `loadSettings()` /
// `saveSettings()`. Pages must NOT read raw localStorage keys directly anymore.
//
// Backward compatibility:
//   This store is a *façade* over the existing storage shape used by
//   `loadRates()` / `loadPresets()` / `usePresets()` / `usePapers()`. We keep
//   the underlying keys in sync so unchanged callers keep working during
//   Stages 2–10. The canonical unified key is `pf.settings.v1` and is what
//   `useSettings()` subscribes to.
//
// Cross-page sync:
//   Every save dispatches a `pf:settings-changed` window event. Components
//   using `useSettings()` (via useSyncExternalStore) re-render automatically.

import {
  DEFAULT_RATES,
  loadRates,
  saveRates,
  resetRates,
  type Rates,
  type PaperKey,
} from "@/lib/brain/rates";
import {
  loadPresets as loadProductPresets,
  savePresets as saveProductPresets,
  resetPresets as resetProductPresets,
} from "@/lib/settings/productPresetsStore";
import type { AdvisorPreset } from "@/lib/advisor/productPresets";
export type TrayPaper = { id: string; name: string; gsm?: number; pricePerSheet?: number; [k: string]: unknown };
const DEFAULT_PAPERS: TrayPaper[] = [];

export const SETTINGS_VERSION = 1;
export const SETTINGS_KEY = "pf.settings.v1";
export const SETTINGS_EVENT = "pf:settings-changed";

const TRAY_PAPERS_KEY = "sun-tray-papers-v1";

export type AppDefaults = {
  bleedMm: number;
  gripperMm: number;
  kerfMm: number;
  makereadyWastage: number;
  runWastagePct: number;
  markupPct: number;
};

export const DEFAULT_APP_DEFAULTS: AppDefaults = {
  bleedMm: 3,
  gripperMm: 10,
  kerfMm: 3,
  makereadyWastage: 100,
  runWastagePct: 0.03,
  markupPct: 30,
};

/**
 * The unified settings shape exposed by the store.
 * This composes existing Rates + product presets + tray papers + defaults.
 */
export type AppSettings = {
  version: number;
  rates: Rates;
  productPresets: AdvisorPreset[];
  trayPapers: TrayPaper[];
  defaults: AppDefaults;
};

function readDefaultsFromRates(r: Rates): AppDefaults {
  return {
    ...DEFAULT_APP_DEFAULTS,
    makereadyWastage: r.makereadyWastage ?? DEFAULT_APP_DEFAULTS.makereadyWastage,
    runWastagePct: r.runWastagePct ?? DEFAULT_APP_DEFAULTS.runWastagePct,
    markupPct: r.margins?.defaultProfitPct ?? DEFAULT_APP_DEFAULTS.markupPct,
  };
}

function readTrayPapers(): TrayPaper[] {
  if (typeof window === "undefined") return DEFAULT_PAPERS;
  try {
    const raw = localStorage.getItem(TRAY_PAPERS_KEY);
    if (!raw) return DEFAULT_PAPERS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_PAPERS;
    return parsed as TrayPaper[];
  } catch {
    return DEFAULT_PAPERS;
  }
}

function writeTrayPapers(list: TrayPaper[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(TRAY_PAPERS_KEY, JSON.stringify(list));
  } catch {
    /* quota */
  }
}

function readDefaultsKey(): Partial<AppDefaults> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return (parsed?.defaults as Partial<AppDefaults>) ?? {};
  } catch {
    return {};
  }
}

function writeDefaultsKey(d: AppDefaults) {
  if (typeof window === "undefined") return;
  try {
    const existing = (() => {
      try {
        return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") || {};
      } catch {
        return {};
      }
    })();
    const next = { ...existing, version: SETTINGS_VERSION, defaults: d };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    /* quota */
  }
}

/** Read the full unified settings snapshot from storage. */
export function loadSettings(): AppSettings {
  const rates = loadRates();
  const productPresets = loadProductPresets();
  const trayPapers = readTrayPapers();
  const storedDefaults = readDefaultsKey();
  const defaults: AppDefaults = {
    ...readDefaultsFromRates(rates),
    ...storedDefaults,
  };
  return {
    version: SETTINGS_VERSION,
    rates,
    productPresets,
    trayPapers,
    defaults,
  };
}

/** Write the full settings snapshot. Fans out to underlying keys. */
export function saveSettings(s: AppSettings) {
  // Sync defaults that live inside Rates so legacy consumers keep working.
  const ratesWithDefaults: Rates = {
    ...s.rates,
    makereadyWastage: s.defaults.makereadyWastage,
    runWastagePct: s.defaults.runWastagePct,
    margins: {
      ...s.rates.margins,
      defaultProfitPct: s.defaults.markupPct,
    },
  };
  saveRates(ratesWithDefaults);
  saveProductPresets(s.productPresets);
  writeTrayPapers(s.trayPapers);
  writeDefaultsKey(s.defaults);
  notifyChange();
}

/** Patch a subset of settings and persist. */
export function updateSettings(patch: Partial<AppSettings>) {
  const current = loadSettings();
  const next: AppSettings = {
    ...current,
    ...patch,
    defaults: { ...current.defaults, ...(patch.defaults ?? {}) },
    rates: { ...current.rates, ...(patch.rates ?? {}) },
  };
  saveSettings(next);
}

/** Reset every backing key to defaults and notify. */
export function resetSettings() {
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(SETTINGS_KEY);
      localStorage.removeItem(TRAY_PAPERS_KEY);
    } catch {
      /* ignore */
    }
  }
  resetRates();
  resetProductPresets();
  notifyChange();
}

// ─── Change notification (used by useSettings hook) ─────────────────────────

type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribe(fn: Listener): () => void {
  listeners.add(fn);
  if (typeof window !== "undefined") {
    window.addEventListener(SETTINGS_EVENT, fn);
    window.addEventListener("storage", fn);
  }
  return () => {
    listeners.delete(fn);
    if (typeof window !== "undefined") {
      window.removeEventListener(SETTINGS_EVENT, fn);
      window.removeEventListener("storage", fn);
    }
  };
}

export function notifyChange() {
  if (typeof window !== "undefined") {
    try {
      window.dispatchEvent(new CustomEvent(SETTINGS_EVENT));
    } catch {
      /* ignore */
    }
  }
  listeners.forEach((l) => {
    try {
      l();
    } catch {
      /* ignore */
    }
  });
}

// ─── Convenience selectors (used widely) ────────────────────────────────────

export const getRates = (): Rates => loadSettings().rates;
export const getProductPresets = (): AdvisorPreset[] => loadSettings().productPresets;
export const getTrayPapers = (): TrayPaper[] => loadSettings().trayPapers;
export const getDefaults = (): AppDefaults => loadSettings().defaults;

export type { Rates, PaperKey, AdvisorPreset, TrayPaper };
