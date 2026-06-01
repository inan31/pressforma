// React hook for the unified settings store.
// Auto-rerenders any component when settings change anywhere in the app.

import { useSyncExternalStore, useCallback } from "react";
import {
  loadSettings,
  subscribe,
  updateSettings,
  resetSettings,
  saveSettings,
  type AppSettings,
} from "./store";

// Snapshot caching: useSyncExternalStore requires referentially stable
// snapshots between change notifications.
let cachedSnapshot: AppSettings | null = null;

function getSnapshot(): AppSettings {
  if (!cachedSnapshot) cachedSnapshot = loadSettings();
  return cachedSnapshot;
}

function subscribeWithInvalidation(cb: () => void) {
  return subscribe(() => {
    cachedSnapshot = loadSettings();
    cb();
  });
}

function getServerSnapshot(): AppSettings {
  return loadSettings();
}

export function useSettings() {
  const settings = useSyncExternalStore(
    subscribeWithInvalidation,
    getSnapshot,
    getServerSnapshot,
  );

  const update = useCallback((patch: Partial<AppSettings>) => {
    updateSettings(patch);
  }, []);

  const save = useCallback((next: AppSettings) => {
    saveSettings(next);
  }, []);

  const reset = useCallback(() => {
    resetSettings();
  }, []);

  return { settings, update, save, reset };
}
