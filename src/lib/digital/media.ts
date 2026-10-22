// Shop-owned list of digital roll media (width, roll length, buy/sell rate per sq ft).
// Lives in localStorage like other presets; the calculator only copies values into editable inputs.
import { DEFAULT_WASTE, type DigitalMedia, type DigitalWaste } from "./compute";

const KEY = "pf.digital.media.v1";
const WASTE_KEY = "pf.digital.waste.v1";

const id = () => Math.random().toString(36).slice(2, 10);
const pvc = (name: string, buy: number) => [3.25, 4.25, 5.25, 6.25, 8.5, 10.5].map((w) => ({ id: id(), name: `${name} ${w} ফুট`, kind: "PVC", widthFt: w, lengthFt: 164, buyRate: buy, sellRate: 0 }));
const sticker = (name: string) => [3, 4, 5, 6].map((w) => ({ id: id(), name: `${name} ${w} ফুট`, kind: "Sticker", widthFt: w, lengthFt: 164, buyRate: 0, sellRate: 0 }));

/** Starting sample list from common Dhaka market media (owner can change everything). */
export function defaultMedia(): DigitalMedia[] {
  return [
    ...pvc("চায়না সাদা PVC", 7.2),
    ...pvc("চায়না কালো PVC", 9.2),
    ...pvc("চায়না রেড PVC", 10.58),
    ...pvc("RFL সাদা PVC", 7.2),
    ...pvc("RFL কালো PVC", 7.5),
    ...sticker("ভিনাইল স্টিকার"),
    ...sticker("ক্লিয়ার স্টিকার"),
    ...sticker("ফ্রস্টেড স্টিকার"),
    ...sticker("রিফ্লেক্টিভ স্টিকার"),
    ...sticker("ওয়ান-ওয়ে ভিশন"),
  ];
}

export function loadMedia(): DigitalMedia[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const v = JSON.parse(raw); if (Array.isArray(v)) return v; }
  } catch { /* ignore */ }
  return defaultMedia();
}

export function saveMedia(list: DigitalMedia[]) {
  localStorage.setItem(KEY, JSON.stringify(list));
  window.dispatchEvent(new Event("pf-digital-media"));
}

export function loadWaste(): DigitalWaste {
  try { return { startFt: 0, sideIn: 0, gapIn: 0, overlapIn: 0, ...JSON.parse(localStorage.getItem(WASTE_KEY) || "{}") }; } catch { return { startFt: 0, sideIn: 0, gapIn: 0, overlapIn: 0 }; }
}

export function saveWaste(w: DigitalWaste) {
  localStorage.setItem(WASTE_KEY, JSON.stringify(w));
  window.dispatchEvent(new Event("pf-digital-media"));
}

export const newMediaId = id;

// Shop-owned PVC/foam board list (name, size in feet, price per board), edited in Settings.
export type BoardPreset = { id: string; name: string; wFt: number; hFt: number; price: number };
const BOARD_KEY = "pf.digital.boards.v1";
export function loadBoards(): BoardPreset[] {
  try { const v = JSON.parse(localStorage.getItem(BOARD_KEY) || "null"); if (Array.isArray(v)) return v; } catch { /* ignore */ }
  return [];
}
export function saveBoards(list: BoardPreset[]) {
  localStorage.setItem(BOARD_KEY, JSON.stringify(list));
  window.dispatchEvent(new Event("pf-digital-media"));
}
