// Shop preset lists (job sizes, papers) edited on /settings. Machines live in magazine/machines.ts.
import { useEffect, useState } from "react";
import { A_SERIES } from "@/lib/cutting/aseries";
import { mergeWithCentral, stripCentral } from "@/lib/central";

export type SizePreset = { id: string; name: string; w: number; h: number };
export type PaperPreset = { id: string; name: string; w: number; h: number; price: string; unit?: "sheet" | "ream"; /** pieces in the pack the price is for */ qty?: number };
export type NotePreset = { id: string; name: string; value: string; note: string };
export type PlatePreset = { id: string; name: string; price: string };

const SIZE_KEY = "pf.presets.sizes.v1";
const PAPER_KEY = "pf.presets.papers.v1";
const PLATE_KEY = "pf.presets.plates.v1";
const NOTE_KEY = "pf.presets.notes.v1";
export const PRESETS_EVENT = "pf:settings-changed";

export const DEFAULT_SIZES: SizePreset[] = [
  ...A_SERIES.map((a) => ({ id: a.name, name: a.name, w: a.w, h: a.h })),
  { id: "iso-a4", name: "ISO A4 (210×297 mm)", w: 8.27, h: 11.69 },
  { id: "iso-a5", name: "ISO A5 (148×210 mm)", w: 5.83, h: 8.27 },
  { id: "book-6x9", name: "Book 6×9 in", w: 6, h: 9 },
  { id: "lh", name: "লেটারহেড", w: 8.5, h: 11 },
  { id: "card", name: "ভিজিটিং কার্ড", w: 3.5, h: 2 },
];
export const DEFAULT_PAPERS: PaperPreset[] = [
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
export const loadSizes = () => mergeWithCentral("sizes", read(SIZE_KEY, DEFAULT_SIZES));
export const loadPapers = () => mergeWithCentral("papers", read(PAPER_KEY, DEFAULT_PAPERS));
export const loadNotes = () => read<NotePreset>(NOTE_KEY, []);
export type NoteGroup = { id: string; title: string; rows: NotePreset[] };
const GROUP_KEY = "pf.presets.noteGroups.v1";
export function loadNoteGroups(): NoteGroup[] {
  try {
    const raw = localStorage.getItem(GROUP_KEY);
    if (raw) { const v = JSON.parse(raw); if (Array.isArray(v)) return v; }
  } catch { /* ignore */ }
  const old = loadNotes().filter((x) => x.name || x.value || x.note);
  return old.length ? [{ id: "legacy-notes", title: "আমার নোট", rows: old }] : [];
}
export const saveNoteGroups = (l: NoteGroup[]) => { localStorage.setItem(GROUP_KEY, JSON.stringify(l)); emit(); };
export const saveNotes = (l: NotePreset[]) => { localStorage.setItem(NOTE_KEY, JSON.stringify(l)); emit(); };
export const loadPlates = () => mergeWithCentral("plates", read(PLATE_KEY, DEFAULT_PLATES));
export const savePlates = (l: PlatePreset[]) => { localStorage.setItem(PLATE_KEY, JSON.stringify(stripCentral(l))); emit(); };
export const saveSizes = (l: SizePreset[]) => { localStorage.setItem(SIZE_KEY, JSON.stringify(stripCentral(l))); emit(); };
export const savePapers = (l: PaperPreset[]) => { localStorage.setItem(PAPER_KEY, JSON.stringify(stripCentral(l))); emit(); };
/** Reset = blank lists (not the starting defaults); "শুরুর সেটিং" is the separate way back to defaults. */
/** "রিসেট": every list the shop added becomes empty (cost group names stay, their items go). Missing keys would bring samples back, so we write empty values. */
export const clearPresetLists = () => {
  for (const k of [SIZE_KEY, PAPER_KEY, PLATE_KEY, NOTE_KEY]) localStorage.setItem(k, "[]");
  try {
    const g = JSON.parse(localStorage.getItem("pf.presets.costGroups.v1") || "null");
    const groups = Array.isArray(g) ? g : [{ id: "g-lam", name: "লেমিনেশন" }, { id: "g-foil", name: "ফয়েল ও এমবস" }, { id: "g-die", name: "ডাইস ও কাটিং" }, { id: "g-bind", name: "বাইন্ডিং" }, { id: "g-other", name: "অন্যান্য" }];
    localStorage.setItem("pf.presets.costGroups.v1", JSON.stringify(groups.map((x: { id: string; name: string }) => ({ id: x.id, name: x.name, items: [] }))));
  } catch { /* ignore */ }
  localStorage.setItem("pf.presets.costs.v1", "[]");
  localStorage.setItem("pf.laser.rates.v1", JSON.stringify({ papers: [], bindings: [], bwOne: 0, bwTwo: 0, lamPerSheet: 0 }));
  localStorage.setItem("pf.digital.media.v1", "[]");
  localStorage.setItem("pf.digital.boards.v1", "[]");
  localStorage.setItem("pf.pressExtras.v1", JSON.stringify({ spare: "", gripper: "", margin: "", gap: "" }));
  emit();
  for (const e of ["pf:settings-changed", "pf-laser-rates", "pf-digital-media"]) window.dispatchEvent(new Event(e));
};
export const resetPresetLists = () => { localStorage.removeItem(SIZE_KEY); localStorage.removeItem(PAPER_KEY); localStorage.removeItem(PLATE_KEY); localStorage.removeItem(NOTE_KEY); emit(); };

/** Pack size: explicit qty, else legacy unit (ream = 500, sheet = 1). */
export const paperQty = (p: PaperPreset) => (p.qty && p.qty > 0 ? p.qty : p.unit === "ream" ? 500 : 1);
/** Per-sheet price = pack price ÷ pack size. */
export const paperSheetPrice = (p: PaperPreset) => {
  const n = parseFloat(p.price); if (!Number.isFinite(n)) return "";
  return String(+(n / paperQty(p)).toFixed(2));
};

export function usePresetLists() {
  const [v, setV] = useState(() => ({ sizes: loadSizes(), papers: loadPapers(), plates: loadPlates(), notes: loadNotes() }));
  useEffect(() => {
    const f = () => setV({ sizes: loadSizes(), papers: loadPapers(), plates: loadPlates(), notes: loadNotes() });
    window.addEventListener(PRESETS_EVENT, f); window.addEventListener("storage", f);
    return () => { window.removeEventListener(PRESETS_EVENT, f); window.removeEventListener("storage", f); };
  }, []);
  return v;
}
