// Canonical internal unit is millimeters (mm).
// All calculator state stays in mm — UI converts on display + input.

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

export const toMm = (v: number, u: Unit): number => {
  if (!Number.isFinite(v)) return 0;
  return u === "mm" ? v : u === "cm" ? v * 10 : v * 25.4;
};

export const fromMm = (mm: number, u: Unit): number => {
  if (!Number.isFinite(mm)) return 0;
  return u === "mm" ? mm : u === "cm" ? mm / 10 : mm / 25.4;
};

/** Default display digits per unit — mm coarse, cm/in finer. */
export const defaultDigits = (u: Unit): number => (u === "mm" ? 1 : 2);

/** Pretty value for display (no unit suffix). */
export const formatU = (mm: number, u: Unit, digits = defaultDigits(u)): string =>
  fromMm(mm, u).toFixed(digits);

/** Value + unit suffix, e.g. "584.2 mm" or "23.00 in". */
export const formatUWithUnit = (mm: number, u: Unit, digits = defaultDigits(u)): string =>
  `${formatU(mm, u, digits)} ${UNIT_LABEL_SHORT[u]}`;
