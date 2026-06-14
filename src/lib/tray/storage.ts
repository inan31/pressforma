// Press Tray — localStorage-backed presets and paper sizes.
// Lets the user edit product library + paper sizes without code changes.

import { useState, useEffect, useCallback, useRef } from "react";
import { PRESETS as DEFAULT_PRESETS, type Preset } from "@/lib/combo/presets";

const KEY_PRESETS = "sun-tray-presets-v1";
const KEY_PAPERS = "sun-tray-papers-v1";
const EVENT_NAME = "pf:settings-changed";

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

function makeInstanceId() {
  return Math.random().toString(36).slice(2);
}

export function usePresets() {
  const instanceId = useRef(makeInstanceId()).current;
  const [presets, setPresets] = useState<Preset[]>(() => loadJSON(KEY_PRESETS, DEFAULT_PRESETS));

  useEffect(() => {
    try {
      const serialized = JSON.stringify(presets);
      if (localStorage.getItem(KEY_PRESETS) === serialized) return;
      localStorage.setItem(KEY_PRESETS, serialized);
      window.dispatchEvent(
        new CustomEvent(EVENT_NAME, { detail: { source: instanceId, key: KEY_PRESETS } }),
      );
    } catch {
      // ignore quota errors
    }
  }, [presets, instanceId]);

  useEffect(() => {
    const refresh = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.source === instanceId) return;
      if (detail?.key && detail.key !== KEY_PRESETS) return;
      const next = loadJSON(KEY_PRESETS, DEFAULT_PRESETS);
      setPresets((prev) =>
        JSON.stringify(prev) === JSON.stringify(next) ? prev : next,
      );
    };
    window.addEventListener(EVENT_NAME, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EVENT_NAME, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [instanceId]);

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
  const instanceId = useRef(makeInstanceId()).current;
  const [papers, setPapers] = useState<Paper[]>(() => loadJSON(KEY_PAPERS, DEFAULT_PAPERS));

  useEffect(() => {
    try {
      const serialized = JSON.stringify(papers);
      if (localStorage.getItem(KEY_PAPERS) === serialized) return;
      localStorage.setItem(KEY_PAPERS, serialized);
      window.dispatchEvent(
        new CustomEvent(EVENT_NAME, { detail: { source: instanceId, key: KEY_PAPERS } }),
      );
    } catch {
      // ignore
    }
  }, [papers, instanceId]);

  useEffect(() => {
    const refresh = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.source === instanceId) return;
      if (detail?.key && detail.key !== KEY_PAPERS) return;
      const next = loadJSON(KEY_PAPERS, DEFAULT_PAPERS);
      setPapers((prev) =>
        JSON.stringify(prev) === JSON.stringify(next) ? prev : next,
      );
    };
    window.addEventListener(EVENT_NAME, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EVENT_NAME, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [instanceId]);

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
