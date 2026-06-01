// Press Tray — localStorage-backed presets and paper sizes.
// Lets the user edit product library + paper sizes without code changes.

import { useState, useEffect, useCallback } from "react";
import { PRESETS as DEFAULT_PRESETS, type Preset } from "@/lib/combo/presets";

const KEY_PRESETS = "sun-tray-presets-v1";
const KEY_PAPERS = "sun-tray-papers-v1";

export type { Preset };

export type Paper = { id: string; w: number; h: number; label: string };

export const DEFAULT_PAPERS: Paper[] = [
  { id: "23x36", w: 23, h: 36, label: "23×36 (ডেমি)" },
  { id: "22x34", w: 22, h: 34, label: "22×34 (রয়াল)" },
  { id: "20x30", w: 20, h: 30, label: "20×30" },
  { id: "25x36", w: 25, h: 36, label: "25×36" },
];

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function usePresets() {
  const [presets, setPresets] = useState<Preset[]>(() => loadJSON(KEY_PRESETS, DEFAULT_PRESETS));

  useEffect(() => {
    try {
      localStorage.setItem(KEY_PRESETS, JSON.stringify(presets));
      window.dispatchEvent(new CustomEvent("pf:settings-changed"));
    } catch {
      // ignore quota errors
    }
  }, [presets]);

  useEffect(() => {
    const refresh = () => setPresets(loadJSON(KEY_PRESETS, DEFAULT_PRESETS));
    window.addEventListener("pf:settings-changed", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("pf:settings-changed", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const upsert = useCallback((p: Preset) => {
    setPresets((prev) => {
      const i = prev.findIndex((x) => x.id === p.id);
      if (i === -1) return [...prev, p];
      const next = prev.slice();
      next[i] = p;
      return next;
    });
  }, []);

  const remove = useCallback((id: string) => {
    setPresets((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const reset = useCallback(() => setPresets(DEFAULT_PRESETS), []);

  return { presets, setPresets, upsert, remove, reset };
}

export function usePapers() {
  const [papers, setPapers] = useState<Paper[]>(() => loadJSON(KEY_PAPERS, DEFAULT_PAPERS));

  useEffect(() => {
    try {
      localStorage.setItem(KEY_PAPERS, JSON.stringify(papers));
      window.dispatchEvent(new CustomEvent("pf:settings-changed"));
    } catch {
      // ignore
    }
  }, [papers]);

  useEffect(() => {
    const refresh = () => setPapers(loadJSON(KEY_PAPERS, DEFAULT_PAPERS));
    window.addEventListener("pf:settings-changed", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("pf:settings-changed", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const upsert = useCallback((p: Paper) => {
    setPapers((prev) => {
      const i = prev.findIndex((x) => x.id === p.id);
      if (i === -1) return [...prev, p];
      const next = prev.slice();
      next[i] = p;
      return next;
    });
  }, []);

  const remove = useCallback((id: string) => {
    setPapers((prev) => (prev.length <= 1 ? prev : prev.filter((p) => p.id !== id)));
  }, []);

  const reset = useCallback(() => setPapers(DEFAULT_PAPERS), []);

  return { papers, setPapers, upsert, remove, reset };
}
