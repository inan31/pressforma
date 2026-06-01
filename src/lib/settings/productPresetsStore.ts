// Single source of truth for product presets used by Advisor / Calculator.
// localStorage-backed so user can edit in /settings → "Product Presets" tab.

import type { AdvisorPreset } from "@/lib/advisor/productPresets";
import { ADVISOR_PRESETS as DEFAULT_PRESETS } from "@/lib/advisor/productPresets";

const KEY = "pf.productPresets";

export function loadPresets(): AdvisorPreset[] {
  if (typeof window === "undefined") return DEFAULT_PRESETS;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_PRESETS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_PRESETS;
    return parsed as AdvisorPreset[];
  } catch {
    return DEFAULT_PRESETS;
  }
}

export function savePresets(list: AdvisorPreset[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(list));
  try {
    window.dispatchEvent(new CustomEvent("pf:settings-changed"));
  } catch {
    /* ignore */
  }
}

export function resetPresets() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(KEY);
  try {
    window.dispatchEvent(new CustomEvent("pf:settings-changed"));
  } catch {
    /* ignore */
  }
}

export function getPresetById(id: string): AdvisorPreset | undefined {
  return loadPresets().find((p) => p.id === id);
}

export const DEFAULT_PRODUCT_PRESETS = DEFAULT_PRESETS;
