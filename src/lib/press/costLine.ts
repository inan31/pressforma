// One universal extra-cost line used by every work type (Job, Gang, Magazine, Diary, Calendar, Box).
// Old saves ({label, amount} / {qty, rate} / gang {per}) keep the exact same totals: `mode` is absent on them.
import { centralList, tagCentral, isCentral } from "@/lib/central";
import { useEffect, useState } from "react";

export type CostMode = "fixed" | "piece" | "sheet" | "area" | "setup";

export type CostFields = {
  mode?: CostMode;
  presetId?: string;
  amount?: string;   // fixed taka (also legacy amount)
  qty?: string;      // legacy qty
  rate?: string;     // per piece / per sheet / per square unit / per run-block
  count?: string;    // blank = auto (pieces or sheets)
  w?: string; h?: string; // area mode, blank = auto sheet size
  setup?: string;    // setup mode: block / die making
  runPer?: string;   // setup mode: run billed per N (blank = 1000)
  per?: "total" | "piece"; // legacy gang
  f?: [string, string, string, string]; // universal box: filled boxes multiply
  total?: string;    // used when no box is filled
};

export type CostCtx = { pieces?: number; sheets?: number; w?: number; h?: number };

const n = (v: string | undefined) => {
  const s = String(v ?? "").replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/,/g, "").trim();
  const x = parseFloat(s);
  return Number.isFinite(x) ? x : 0;
};
const blank = (v: string | undefined) => String(v ?? "").trim() === "";
const r2 = (x: number) => Math.round(x * 100) / 100;
const fmt = (x: number) => String(r2(x));

/** Which count this mode auto-fills when the box is blank. */
export const autoCount = (l: CostFields, c: CostCtx) =>
  l.mode === "piece" ? c.pieces ?? 0 : l.mode === "setup" ? c.pieces ?? 0 : c.sheets ?? 0;

export type Boxes = [string, string, string, string];

/** Universal box: product of filled boxes; if none filled, the typed total. */
export function boxCalc(f: Boxes | undefined, total: string | undefined) {
  const filled = (f ?? []).filter((x) => !blank(x));
  if (filled.length) return { amount: filled.reduce((a, x) => a * n(x), 1), formula: filled.map((x) => fmt(n(x))).join(" × ") };
  return { amount: n(total), formula: "" };
}

/** Any older line → 4 boxes + total with the same amount (auto counts frozen from ctx). */
export function toBoxes(l: CostFields, c: CostCtx = {}): { f: Boxes; total: string } {
  const E: Boxes = ["", "", "", ""];
  if (l.f) return { f: l.f, total: l.total ?? "" };
  const cnt = blank(l.count) ? String(autoCount(l, c) || "") : String(l.count);
  switch (l.mode) {
    case "fixed": return { f: E, total: l.amount ?? "" };
    case "piece": case "sheet": return { f: [cnt, l.rate ?? "", "", ""], total: "" };
    case "area": return { f: [blank(l.w) ? String(c.w ?? "") : l.w!, blank(l.h) ? String(c.h ?? "") : l.h!, cnt, l.rate ?? ""], total: "" };
    case "setup": return { f: E, total: String(costLineAmount(l, c) || "") };
  }
  if (l.per === "piece") return { f: [l.amount ?? "", String(c.pieces ?? ""), "", ""], total: "" };
  if (!blank(l.amount)) return { f: E, total: l.amount! };
  if (!blank(l.qty) || !blank(l.rate)) return { f: [l.qty ?? "", l.rate ?? "", "", ""], total: "" };
  return { f: E, total: "" };
}

export function costLineCalc(l: CostFields, c: CostCtx = {}): { amount: number; formula: string } {
  if (l.f) return boxCalc(l.f, l.total);
  const mode = l.mode;
  if (!mode) {
    // legacy behaviour, untouched
    if (l.per === "piece") { const a = n(l.amount); return { amount: a * (c.pieces ?? 0), formula: `${fmt(a)} × ${c.pieces ?? 0} পিস` }; }
    if (!blank(l.amount)) return { amount: n(l.amount), formula: "" };
    return { amount: n(l.qty) * n(l.rate), formula: blank(l.qty) && blank(l.rate) ? "" : `${fmt(n(l.qty))} × ${fmt(n(l.rate))}` };
  }
  const cnt = blank(l.count) ? autoCount(l, c) : n(l.count);
  const rate = n(l.rate);
  if (mode === "fixed") return { amount: n(l.amount), formula: "" };
  if (mode === "piece") return { amount: cnt * rate, formula: `${fmt(cnt)} পিস × ${fmt(rate)}` };
  if (mode === "sheet") return { amount: cnt * rate, formula: `${fmt(cnt)} শিট × ${fmt(rate)}` };
  if (mode === "area") {
    const w = blank(l.w) ? c.w ?? 0 : n(l.w), h = blank(l.h) ? c.h ?? 0 : n(l.h);
    return { amount: w * h * cnt * rate, formula: `${fmt(w)} × ${fmt(h)} × ${fmt(cnt)} × ${rate}` };
  }
  const setup = n(l.setup), per = blank(l.runPer) ? 1000 : Math.max(1, n(l.runPer));
  const blocks = cnt > 0 && rate > 0 ? Math.ceil(cnt / per) : 0;
  return { amount: setup + blocks * rate, formula: `${fmt(setup)} + ${blocks} × ${fmt(rate)} (প্রতি ${per}-এ)` };
}

export const costLineAmount = (l: CostFields, c?: CostCtx) => r2(costLineCalc(l, c).amount);

// ── Settings: shop's cost presets (like common sizes) ──
export type CostPreset = { id: string; name: string; f: Boxes; total?: string; /** বাজারদর only: shown for reference, not copyable. */ refOnly?: boolean; note?: string };
const KEY = "pf.presets.costs.v1";
const E4 = (): Boxes => ["", "", "", ""];
export const DEFAULT_COST_PRESETS: CostPreset[] = [
  { id: "c-matt", name: "ম্যাট লেমিনেশন", f: ["", "", "", "0.005"] },
  { id: "c-gloss", name: "গ্লস লেমিনেশন", f: ["", "", "", "0.006"] },
  ...[["c-spot", "স্পট UV"], ["c-foil", "ফয়েল"], ["c-emboss", "এমবস"], ["c-die", "ডাইস"], ["c-screen", "স্ক্রিন প্রিন্ট"], ["c-paste", "পেস্টিং"], ["c-stitch", "সেলাই বাইন্ডিং"], ["c-perfect", "পারফেক্ট বাইন্ডিং"], ["c-spiral", "স্পাইরাল বাইন্ডিং"], ["c-number", "নাম্বারিং"], ["c-perf", "পারফোরেশন"]]
    .map(([id, name]) => ({ id, name, f: E4() })),
];
type OldPreset = { id: string; name: string; f?: Boxes; total?: string; mode?: CostMode; amount?: string; rate?: string; setup?: string };
const migrate = (p: OldPreset): CostPreset => {
  if (p.f) return { id: p.id, name: p.name, f: p.f, total: p.total ?? "" };
  if (p.mode === "fixed" || p.mode === "setup") return { id: p.id, name: p.name, f: E4(), total: p.mode === "fixed" ? p.amount ?? "" : "" };
  if (p.mode === "area") return { id: p.id, name: p.name, f: ["", "", "", p.rate ?? ""] };
  return { id: p.id, name: p.name, f: ["", p.rate ?? "", "", ""] };
};
function loadOldFlat(): CostPreset[] | null {
  try { const p = JSON.parse(localStorage.getItem(KEY) || "null"); if (Array.isArray(p)) return p.map(migrate); } catch { /* ignore */ }
  return null;
}
// ── Grouped costs (ভাগ) ──
export type CostGroup = { id: string; name: string; items: CostPreset[] };
const GKEY = "pf.presets.costGroups.v1";
const pick = (ids: string[]) => DEFAULT_COST_PRESETS.filter((p) => ids.includes(p.id));
export const DEFAULT_COST_GROUPS: CostGroup[] = [
  { id: "g-lam", name: "লেমিনেশন", items: pick(["c-matt", "c-gloss", "c-spot"]) },
  { id: "g-foil", name: "ফয়েল ও এমবস", items: pick(["c-foil", "c-emboss"]) },
  { id: "g-die", name: "ডাইস ও কাটিং", items: pick(["c-die", "c-perf", "c-number"]) },
  { id: "g-bind", name: "বাইন্ডিং", items: pick(["c-stitch", "c-perfect", "c-spiral", "c-paste"]) },
  { id: "g-other", name: "অন্যান্য", items: pick(["c-screen"]) },
];
/** Old flat list (if any) becomes one "আগের খরচ" group so nothing is lost. */
export function migrateCostGroups(saved: unknown, oldFlat: CostPreset[] | null): CostGroup[] {
  if (Array.isArray(saved)) return saved.map((g) => ({ id: String(g.id), name: String(g.name ?? ""), items: Array.isArray(g.items) ? g.items.map(migrate) : [] }));
  if (oldFlat) return [{ id: "g-old", name: "আগের খরচ", items: oldFlat }];
  return DEFAULT_COST_GROUPS.map((g) => ({ ...g, items: g.items.map((i) => ({ ...i, f: [...i.f] as Boxes })) }));
}
export function loadOwnCostGroups(): CostGroup[] {
  let saved: unknown = null;
  try { saved = JSON.parse(localStorage.getItem(GKEY) || "null"); } catch { /* ignore */ }
  return migrateCostGroups(saved, saved ? null : loadOldFlat());
}
/** Central groups (switched on) first, items tagged read-only. */
export function loadCostGroups(): CostGroup[] {
  const c = centralList<CostGroup>("costGroups").map((g) => ({ ...g, items: tagCentral(g.items || []) }));
  return [...c, ...loadOwnCostGroups()];
}
export function saveCostGroups(g: CostGroup[]) {
  localStorage.setItem(GKEY, JSON.stringify(g.filter((x) => !isCentral(x))));
  window.dispatchEvent(new CustomEvent("pf:settings-changed"));
}
export const loadCostPresets = (): CostPreset[] => loadCostGroups().flatMap((g) => g.items);
/** @deprecated flat save kept for compatibility; writes into the first own group. */
export function saveCostPresets(p: CostPreset[]) {
  const own = loadOwnCostGroups();
  saveCostGroups(own.length ? [{ ...own[0], items: p.filter((x) => !isCentral(x)) }, ...own.slice(1)] : [{ id: "g-old", name: "আগের খরচ", items: p }]);
}
export function useCostGroups() {
  const [g, setG] = useState<CostGroup[]>(() => (typeof window === "undefined" ? DEFAULT_COST_GROUPS : loadCostGroups()));
  useEffect(() => {
    const f = () => setG(loadCostGroups());
    window.addEventListener("pf:settings-changed", f);
    window.addEventListener("storage", f);
    return () => { window.removeEventListener("pf:settings-changed", f); window.removeEventListener("storage", f); };
  }, []);
  return g;
}
export function useCostPresets() { return useCostGroups().flatMap((g) => g.items); }

export const MODE_LABEL: Record<CostMode, string> = {
  fixed: "সোজা টাকা",
  piece: "প্রতি পিস × দর",
  sheet: "প্রতি শিট × দর",
  area: "মাপ × মাপ × সংখ্যা × দর",
  setup: "সেটআপ + মারা",
};
