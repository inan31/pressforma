// One universal extra-cost line used by every work type (Job, Gang, Magazine, Diary, Calendar, Box).
// Old saves ({label, amount} / {qty, rate} / gang {per}) keep the exact same totals: `mode` is absent on them.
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

export function costLineCalc(l: CostFields, c: CostCtx = {}): { amount: number; formula: string } {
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
export type CostPreset = { id: string; name: string; mode: CostMode; amount?: string; rate?: string; setup?: string; runPer?: string };
const KEY = "pf.presets.costs.v1";
export const DEFAULT_COST_PRESETS: CostPreset[] = [
  { id: "c-matt", name: "ম্যাট লেমিনেশন", mode: "area", rate: "0.005" },
  { id: "c-gloss", name: "গ্লস লেমিনেশন", mode: "area", rate: "0.006" },
  { id: "c-spot", name: "স্পট UV", mode: "setup", setup: "", rate: "" },
  { id: "c-foil", name: "ফয়েল (ব্লক + মারা)", mode: "setup", setup: "", rate: "" },
  { id: "c-emboss", name: "এমবস (ব্লক + মারা)", mode: "setup", setup: "", rate: "" },
  { id: "c-die", name: "ডাইস (বানানো + মারা)", mode: "setup", setup: "", rate: "" },
  { id: "c-screen", name: "স্ক্রিন প্রিন্ট", mode: "fixed", amount: "" },
  { id: "c-paste", name: "পেস্টিং", mode: "piece", rate: "" },
  { id: "c-stitch", name: "সেলাই বাইন্ডিং", mode: "piece", rate: "" },
  { id: "c-perfect", name: "পারফেক্ট বাইন্ডিং", mode: "piece", rate: "" },
  { id: "c-spiral", name: "স্পাইরাল বাইন্ডিং", mode: "piece", rate: "" },
  { id: "c-number", name: "নাম্বারিং", mode: "piece", rate: "" },
  { id: "c-perf", name: "পারফোরেশন", mode: "sheet", rate: "" },
];
export function loadCostPresets(): CostPreset[] {
  try { const p = JSON.parse(localStorage.getItem(KEY) || "null"); if (Array.isArray(p)) return p; } catch { /* ignore */ }
  return DEFAULT_COST_PRESETS;
}
export function saveCostPresets(p: CostPreset[]) {
  localStorage.setItem(KEY, JSON.stringify(p));
  window.dispatchEvent(new CustomEvent("pf:settings-changed"));
}
export function useCostPresets() {
  const [p, setP] = useState<CostPreset[]>(() => (typeof window === "undefined" ? DEFAULT_COST_PRESETS : loadCostPresets()));
  useEffect(() => {
    const f = () => setP(loadCostPresets());
    window.addEventListener("pf:settings-changed", f);
    return () => window.removeEventListener("pf:settings-changed", f);
  }, []);
  return p;
}

export const MODE_LABEL: Record<CostMode, string> = {
  fixed: "সোজা টাকা",
  piece: "প্রতি পিস × দর",
  sheet: "প্রতি শিট × দর",
  area: "মাপ × মাপ × সংখ্যা × দর",
  setup: "সেটআপ + মারা",
};
