// Unit display layer. Internal storage and ALL calculations are INCHES —
// engines, presets, saves and PDF math stay untouched. This file only
// converts between the stored inches and the unit the user is viewing.

export type Unit = "mm" | "cm" | "in";

export const UNIT_LABEL: Record<Unit, string> = {
  mm: "mm",
  cm: "cm",
  in: "inch",
};

export const UNIT_LABEL_SHORT: Record<Unit, string> = {
  mm: "mm",
  cm: "cm",
  in: "in",
};

/** Convert a typed value in unit `u` to stored inches. */
export const toIn = (v: number, u: Unit): number => {
  if (!Number.isFinite(v)) return 0;
  return u === "in" ? v : u === "cm" ? v / 2.54 : v / 25.4;
};

/** Convert stored inches to unit `u`. */
export const fromIn = (inches: number, u: Unit): number => {
  if (!Number.isFinite(inches)) return 0;
  return u === "in" ? inches : u === "cm" ? inches * 2.54 : inches * 25.4;
};

/** Display digits per unit — mm coarse, cm/in finer. */
export const defaultDigits = (u: Unit): number => (u === "mm" ? 1 : 2);

/** Round for display, trimming trailing zeros: 215.9, 8.52, 23. */
export const fmtNum = (n: number, u: Unit, digits = defaultDigits(u)): string => {
  if (!Number.isFinite(n)) return "0";
  const s = fromIn(n, u).toFixed(digits);
  return s.includes(".") ? s.replace(/\.?0+$/, "") : s;
};

/** Stored inches → display string in unit `u` (no suffix). */
export const formatIn = (inches: number, u: Unit, digits = defaultDigits(u)): string =>
  fmtNum(inches, u, digits);

/** Stored inches → "216.4 mm" style display string. */
export const formatInWithUnit = (inches: number, u: Unit, digits = defaultDigits(u)): string =>
  `${formatIn(inches, u, digits)} ${UNIT_LABEL_SHORT[u]}`;

/** Parse user input (English or Bengali digits) → number, NaN-safe. */
export const parseBn = (s: string): number => {
  const v = parseFloat(String(s ?? "").replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/,/g, ""));
  return Number.isFinite(v) ? v : NaN;
};

/** Round a display value back to a clean stored-inches string (max 4 decimals). */
export const toInStr = (v: number, u: Unit): string => {
  const inches = toIn(v, u);
  if (!Number.isFinite(inches)) return "";
  const s = inches.toFixed(4).replace(/\.?0+$/, "");
  return s === "" || s === "-" ? "0" : s;
};

const UNIT_KEY = "pf.unit";

/** Read the active unit outside React (PDF generators, lib formatters). */
export function readUnit(): Unit {
  if (typeof window === "undefined") return "in";
  const saved = localStorage.getItem(UNIT_KEY);
  return saved === "mm" || saved === "cm" || saved === "in" ? saved : "in";
}
