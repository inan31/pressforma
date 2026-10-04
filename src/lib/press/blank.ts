// Blank sheet — a free-form printing cost pad.
// No cut plan, no machine: just named lines (qty × rate), subtotals and a grand total.

export type BlankLine = {
  id: string;
  label: string;
  a: string;
  b: string;
  c: string;
  d: string;
  /** Hand-written amount. When non-empty it overrides the product. */
  amount: string;
};

export type BlankSheet = {
  id: string;
  name: string;
  lines: BlankLine[];
  markupPct: string;
  extraPct?: string;
  pieces: string;
};

export const newId = () => Math.random().toString(36).slice(2, 9);

export const num = (s: string) => {
  const v = parseFloat(s);
  return Number.isFinite(v) ? v : 0;
};

/** Product of the filled boxes; empty boxes are ignored. */
export const lineProduct = (l: BlankLine) => {
  const vals = [l.a, l.b, l.c, l.d].filter((s) => (s ?? "").trim() !== "").map(num);
  if (vals.length === 0) return 0;
  const v = vals.reduce((a, b) => a * b, 1);
  return Math.round(v * 100) / 100;
};

/** Hand-written amount wins; otherwise the product of the boxes. */
export const lineAmount = (l: BlankLine) => {
  if ((l.amount ?? "").trim() !== "") return Math.round(num(l.amount) * 100) / 100;
  return lineProduct(l);
};

export const isLineEmpty = (l: BlankLine) =>
  !l.label.trim() &&
  !(l.a ?? "").trim() && !(l.b ?? "").trim() && !(l.c ?? "").trim() && !(l.d ?? "").trim() &&
  !(l.amount ?? "").trim();

export type SheetTotals = {
  subtotal: number;
  markupAmount: number;
  extraAmount: number;
  total: number;
  perPiece: number | null;
};

export function sheetTotals(s: BlankSheet): SheetTotals {
  const subtotal = s.lines.reduce((a, l) => a + lineAmount(l), 0);
  const markupAmount = (subtotal * num(s.markupPct)) / 100;
  const extraAmount = ((subtotal + markupAmount) * num(s.extraPct ?? "")) / 100;
  const total = subtotal + markupAmount + extraAmount;
  const pieces = num(s.pieces);
  return {
    subtotal: Math.round(subtotal * 100) / 100,
    markupAmount: Math.round(markupAmount * 100) / 100,
    extraAmount: Math.round(extraAmount * 100) / 100,
    total: Math.round(total * 100) / 100,
    perPiece: pieces > 0 ? Math.round((total / pieces) * 1000) / 1000 : null,
  };
}

export const blankLine = (label = ""): BlankLine => ({
  id: newId(), label, a: "", b: "", c: "", d: "", amount: "",
});

export function newSheet(name: string): BlankSheet {
  return { id: newId(), name, lines: [blankLine()], markupPct: "", extraPct: "", pieces: "" };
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
    // Migrate old { qty, rate } lines into the new 4-box shape.
    return (p as BlankSheet[]).map((s) => ({
      ...s,
      lines: (s.lines ?? []).map((l) => {
        const old = l as unknown as { qty?: string; rate?: string };
        return {
          id: l.id ?? newId(),
          label: l.label ?? "",
          a: l.a ?? old.qty ?? "",
          b: l.b ?? old.rate ?? "",
          c: l.c ?? "",
          d: l.d ?? "",
          amount: l.amount ?? "",
        };
      }),
    }));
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
