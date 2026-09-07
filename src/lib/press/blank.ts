// Blank sheet — a free-form printing cost pad.
// No cut plan, no machine: just named lines (qty × rate), subtotals and a grand total.

export type BlankLine = { id: string; label: string; qty: string; rate: string };

export type BlankSheet = {
  id: string;
  name: string;
  lines: BlankLine[];
  markupPct: string;
  pieces: string;
};

export const newId = () => Math.random().toString(36).slice(2, 9);

export const num = (s: string) => {
  const v = parseFloat(s);
  return Number.isFinite(v) ? v : 0;
};

/** Rate blank ⇒ the qty box itself is the amount (lump sums like delivery). */
export const lineAmount = (l: BlankLine) => {
  const q = num(l.qty);
  const r = l.rate.trim() === "" ? 0 : num(l.rate);
  const v = l.rate.trim() === "" ? q : q * r;
  return Math.round(v * 100) / 100;
};

export type SheetTotals = {
  subtotal: number;
  markupAmount: number;
  total: number;
  perPiece: number | null;
};

export function sheetTotals(s: BlankSheet): SheetTotals {
  const subtotal = s.lines.reduce((a, l) => a + lineAmount(l), 0);
  const markupAmount = (subtotal * num(s.markupPct)) / 100;
  const total = subtotal + markupAmount;
  const pieces = num(s.pieces);
  return {
    subtotal: Math.round(subtotal * 100) / 100,
    markupAmount: Math.round(markupAmount * 100) / 100,
    total: Math.round(total * 100) / 100,
    perPiece: pieces > 0 ? Math.round((total / pieces) * 1000) / 1000 : null,
  };
}

export const blankLine = (label = ""): BlankLine => ({ id: newId(), label, qty: "", rate: "" });

export function newSheet(name: string): BlankSheet {
  return { id: newId(), name, lines: [blankLine()], markupPct: "", pieces: "" };
}

/** One-tap line presets, in the order a press job usually runs. */
export const PRESETS: { bn: string; en: string }[] = [
  { bn: "কাগজ", en: "Paper" },
  { bn: "বোর্ড", en: "Board" },
  { bn: "প্লেট", en: "Plate" },
  { bn: "ছাপা", en: "Printing" },
  { bn: "লেমিনেশন", en: "Lamination" },
  { bn: "ইউভি / স্পট", en: "UV / Spot" },
  { bn: "ফয়েল", en: "Foil" },
  { bn: "এমবস", en: "Emboss" },
  { bn: "ডাই / কাটিং", en: "Die / Cutting" },
  { bn: "ক্রিজিং", en: "Creasing" },
  { bn: "ফোল্ডিং", en: "Folding" },
  { bn: "বাইন্ডিং", en: "Binding" },
  { bn: "সেলাই", en: "Stitching" },
  { bn: "গাম / পেস্টিং", en: "Gum / Pasting" },
  { bn: "পাঞ্চিং", en: "Punching" },
  { bn: "নাম্বারিং", en: "Numbering" },
  { bn: "স্ক্রিন প্রিন্ট", en: "Screen print" },
  { bn: "ডিজাইন", en: "Design" },
  { bn: "প্যাকিং", en: "Packing" },
  { bn: "ডেলিভারি", en: "Delivery" },
  { bn: "অন্যান্য", en: "Other" },
];

// ── Local persistence ─────────────────────────────────────────────────────

const KEY = "blank-sheets-v1";

export function loadBlank(): BlankSheet[] | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!Array.isArray(p) || p.length === 0) return null;
    return p as BlankSheet[];
  } catch {
    return null;
  }
}

export function saveBlank(sheets: BlankSheet[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(sheets));
  } catch {
    /* ignore */
  }
}
