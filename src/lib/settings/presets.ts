// Shop preset lists (job sizes, papers) edited on /settings. Machines live in magazine/machines.ts.
import { useEffect, useState } from "react";
import { A_SERIES } from "@/lib/cutting/aseries";

export type SizePreset = { id: string; name: string; w: number; h: number };
export type PaperPreset = { id: string; name: string; w: number; h: number; price: string; unit: "sheet" | "ream" };
export type PlatePreset = { id: string; name: string; price: string };

const SIZE_KEY = "pf.presets.sizes.v1";
const PAPER_KEY = "pf.presets.papers.v1";
const PLATE_KEY = "pf.presets.plates.v1";
export const PRESETS_EVENT = "pf:settings-changed";

export const DEFAULT_SIZES: SizePreset[] = [
  ...A_SERIES.map((a) => ({ id: a.name, name: a.name, w: a.w, h: a.h })),
  { id: "lh", name: "লেটারহেড", w: 8.5, h: 11 },
  { id: "card", name: "ভিজিটিং কার্ড", w: 3.5, h: 2 },
];
export const DEFAULT_PAPERS: PaperPreset[] = [
  { id: "p1", name: "ফুল শিট 23×36", w: 23, h: 36, price: "", unit: "sheet" },
  { id: "p2", name: "ফুল শিট 20×30", w: 20, h: 30, price: "", unit: "sheet" },
];

export const DEFAULT_PLATES: PlatePreset[] = [
  { id: "pl-gto", name: "GTO প্লেট", price: "" },
  { id: "pl-demai", name: "ডিমাই প্লেট", price: "" },
  { id: "pl-dd", name: "ডাবল ডিমাই প্লেট", price: "" },
];

function read<T>(k: string, d: T[]): T[] {
  try { const p = JSON.parse(localStorage.getItem(k) || "null"); if (Array.isArray(p)) return JSON.parse(JSON.stringify(p).replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))); } catch { /* ignore */ }
  return d;
}
const emit = () => window.dispatchEvent(new CustomEvent(PRESETS_EVENT));
export const loadSizes = () => read(SIZE_KEY, DEFAULT_SIZES);
export const loadPapers = () => read(PAPER_KEY, DEFAULT_PAPERS);
export const loadPlates = () => read(PLATE_KEY, DEFAULT_PLATES);
export const savePlates = (l: PlatePreset[]) => { localStorage.setItem(PLATE_KEY, JSON.stringify(l)); emit(); };
export const saveSizes = (l: SizePreset[]) => { localStorage.setItem(SIZE_KEY, JSON.stringify(l)); emit(); };
export const savePapers = (l: PaperPreset[]) => { localStorage.setItem(PAPER_KEY, JSON.stringify(l)); emit(); };
export const resetPresetLists = () => { localStorage.removeItem(SIZE_KEY); localStorage.removeItem(PAPER_KEY); localStorage.removeItem(PLATE_KEY); emit(); };

/** Per-sheet paper price (ream = 500 sheets). */
export const paperSheetPrice = (p: PaperPreset) => {
  const n = parseFloat(p.price); if (!Number.isFinite(n)) return "";
  return String(+(p.unit === "ream" ? n / 500 : n).toFixed(2));
};

export function usePresetLists() {
  const [v, setV] = useState(() => ({ sizes: loadSizes(), papers: loadPapers(), plates: loadPlates() }));
  useEffect(() => {
    const f = () => setV({ sizes: loadSizes(), papers: loadPapers(), plates: loadPlates() });
    window.addEventListener(PRESETS_EVENT, f); window.addEventListener("storage", f);
    return () => { window.removeEventListener(PRESETS_EVENT, f); window.removeEventListener("storage", f); };
  }, []);
  return v;
}
