// Stage 2 — v2 settings store (independent of legacy).
// Old pages keep using src/lib/brain/rates.ts unchanged.
// New Settings page reads/writes through here.

import { useSyncExternalStore } from "react";
import type { AppSettingsV2 } from "./types";
import { DEFAULT_SETTINGS_V2 } from "./defaults";

export const V2_KEY = "pf.settings.v2";
export const V2_EVENT = "pf:settings-v2-changed";

function safeParse(raw: string | null): AppSettingsV2 | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw);
    if (p && p.version === 2 && Array.isArray(p.papers) && Array.isArray(p.boards) && Array.isArray(p.machines) && p.misc) {
      return p as AppSettingsV2;
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function loadV2(): AppSettingsV2 {
  if (typeof window === "undefined") return DEFAULT_SETTINGS_V2;
  const parsed = safeParse(localStorage.getItem(V2_KEY));
  if (!parsed) return DEFAULT_SETTINGS_V2;
  // Drop legacy "short-demai" machine and patch any leftover wrong GTO size.
  const cleanedMachines = parsed.machines
    .filter((m) => m.id !== "short-demai")
    .map((m) => (m.id === "gto" && m.maxHIn === 20 ? { ...m, maxHIn: 18, plateHIn: 17.5 } : m));
  // shallow merge so newly-added misc keys still pick up defaults
  return {
    ...DEFAULT_SETTINGS_V2,
    ...parsed,
    machines: cleanedMachines.length ? cleanedMachines : DEFAULT_SETTINGS_V2.machines,
    misc: { ...DEFAULT_SETTINGS_V2.misc, ...parsed.misc },
  };
}

export function saveV2(s: AppSettingsV2) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(V2_KEY, JSON.stringify(s));
    window.dispatchEvent(new CustomEvent(V2_EVENT));
  } catch {
    /* quota */
  }
}

export function resetV2() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(V2_KEY);
  window.dispatchEvent(new CustomEvent(V2_EVENT));
}

// ─── React hook ─────────────────────────────────────────────────────────

function subscribe(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(V2_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(V2_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

// Cache snapshot so useSyncExternalStore gets a stable reference between events.
let snapshot: AppSettingsV2 | null = null;
let snapshotRaw: string | null = null;
function getSnapshot(): AppSettingsV2 {
  if (typeof window === "undefined") return DEFAULT_SETTINGS_V2;
  const raw = localStorage.getItem(V2_KEY);
  if (raw === snapshotRaw && snapshot) return snapshot;
  snapshotRaw = raw;
  snapshot = loadV2();
  return snapshot;
}
function invalidate() { snapshot = null; snapshotRaw = null; }
if (typeof window !== "undefined") {
  window.addEventListener(V2_EVENT, invalidate);
  window.addEventListener("storage", invalidate);
}

export function useSettingsV2(): AppSettingsV2 {
  return useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT_SETTINGS_V2);
}
