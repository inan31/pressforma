// Dev-only window helper: lets you inspect/edit settings from the console.
//   > __pfSettings.get()
//   > __pfSettings.reset()
//   > __pfSettings.update({ defaults: { markupPct: 40 } })
//
// Imported once from App.tsx. Tree-shaken in production builds.

import { loadSettings, resetSettings, updateSettings, saveSettings } from "./store";

export function installDebugHelpers() {
  if (typeof window === "undefined") return;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (window as any).__pfSettings = {
    get: loadSettings,
    update: updateSettings,
    save: saveSettings,
    reset: resetSettings,
  };
}
