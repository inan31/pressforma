// One-time migration: stamp the unified settings key from whatever legacy
// keys exist. Old keys are *not* deleted in Stage 1 — Stage 10 will sweep.
//
// Runs at App boot. Idempotent: only writes if no v1 record exists.

import { SETTINGS_KEY, SETTINGS_VERSION, loadSettings, saveSettings } from "./store";

const MIGRATION_FLAG = "pf.settings.migrated.v1";

export function runMigrationIfNeeded() {
  if (typeof window === "undefined") return;
  try {
    if (localStorage.getItem(MIGRATION_FLAG) === "done") return;
    const existing = localStorage.getItem(SETTINGS_KEY);
    if (existing) {
      try {
        const parsed = JSON.parse(existing);
        if (parsed?.version === SETTINGS_VERSION) {
          localStorage.setItem(MIGRATION_FLAG, "done");
          return;
        }
      } catch {
        /* fall through to rebuild */
      }
    }
    // Compose a fresh snapshot from legacy keys (rates, presets, tray papers)
    // and persist it under the unified key.
    const snapshot = loadSettings();
    saveSettings(snapshot);
    localStorage.setItem(MIGRATION_FLAG, "done");
  } catch {
    /* migration is best-effort */
  }
}
