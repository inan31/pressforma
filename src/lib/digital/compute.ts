import { clampInput } from "@/lib/inputLimits";
// Digital (roll) printing — banner, PVC, vinyl / inkjet sticker — priced per square foot.
// Pure engine, all lengths in INCHES internally. Never touches offset/press engines.

export type DigitalMedia = {
  id: string;
  name: string;
  kind: string;      // PVC, Vinyl, Clear …
  widthFt: number;   // roll width
  lengthFt: number;  // roll length (usually 164 ft)
  buyRate: number;   // ৳ per sq ft (media cost)
  sellRate: number;  // ৳ per sq ft (customer price)
};

export type DigitalItem = { id: string; name: string; w: string; h: string; unit: "in" | "ft"; qty: string; joinLong?: boolean };

export type DigitalWaste = {
  startFt: number;   // machine load waste at the start of the job
  sideIn: number;    // blank margin on each roll edge
  gapIn: number;     // gap between pieces (cutting)
  overlapIn: number; // extra overlap per joint when a piece is wider than the roll
};

export const DEFAULT_WASTE: DigitalWaste = { startFt: 1, sideIn: 1, gapIn: 0.25, overlapIn: 1 };

const bnDigits = (s: string) => String(s ?? "").replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));

/** Parse a length typed by the shop: "4", "3'6", "3 ফুট 6 ইঞ্চি", "24\"", "24 in", "২.৫". Returns inches. */
export function parseLength(raw: string, unit: "in" | "ft"): number {
  const s = bnDigits(raw).replace(/,/g, "").trim().toLowerCase();
  if (!s) return 0;
  const num = "(\\d+(?:\\.\\d+)?)";
  const ftIn = s.match(new RegExp(`^${num}\\s*(?:'|ft|feet|ফুট|ফিট)\\s*(?:${num}\\s*(?:"|in|inch|ইঞ্চি)?)?$`));
  if (ftIn) return Number(ftIn[1]) * 12 + (ftIn[2] ? Number(ftIn[2]) : 0);
  const inch = s.match(new RegExp(`^${num}\\s*(?:"|in|inch|ইঞ্চি)$`));
  if (inch) return Number(inch[1]);
  const v = parseFloat(s);
  if (!Number.isFinite(v) || v < 0) return 0;
  return unit === "ft" ? v * 12 : v;
}

export const parseNum = (s: string) => {
  const v = parseFloat(bnDigits(s).replace(/,/g, ""));
  return Number.isFinite(v) && v > 0 ? clampInput(v) : 0;
};

export type ItemPlan = {
  id: string;
  name: string;
  wIn: number;
  hIn: number;
  qty: number;
  sqftEach: number;
  sqft: number;          // billed area (customer)
  sell: number;
  across: number;        // pieces side by side across the roll
  rows: number;          // rows down the roll
  turned: boolean;       // piece turned 90° on the roll
  panels: number;        // >1 when wider than the roll (joined)
  segs: number;          // >1 when a piece is longer than one roll (joined lengthwise)
  maxDownIn: number;     // longest single print the roll allows (roll − start waste)
  needsJoin: boolean;    // longer than the roll and the shop has not yet allowed joining
  lengthIn: number;      // roll length used by this item (incl. gaps)
  fits: boolean;
};

export type DigitalResult = {
  items: ItemPlan[];
  totalSqft: number;
  sell: number;
  usedLengthIn: number;  // incl. start waste
  usedLengthFt: number;
  mediaSqft: number;
  wasteSqft: number;
  wastePct: number;
  rolls: number;         // rolls needed (fractional rounded up)
  mediaCost: number;
  joints: boolean;
  needsJoin: boolean;    // some piece is longer than the roll → ask before laying out
};

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Best way to lay `qty` pieces a×b (inches) on a roll with usable width U and longest single print maxDown. */
function layOut(a: number, b: number, qty: number, U: number, maxDown: number, w: DigitalWaste) {
  let best: { across: number; rows: number; turned: boolean; panels: number; segs: number; lengthIn: number } | null = null;
  for (const [x, y, turned] of [[a, b, false], [b, a, true]] as const) {
    let across = Math.floor((U + w.gapIn) / (x + w.gapIn));
    let panels = 1;
    if (across < 1) {
      // Wider than the roll: split into panels that overlap at each joint.
      const step = U - w.overlapIn;
      if (step <= 0) continue;
      panels = Math.max(2, Math.ceil((x - w.overlapIn) / step));
      across = 1;
    }
    let segs = 1;
    if (y > maxDown + 1e-9) {
      // Longer than one roll: split lengthwise, each piece overlaps at the joint.
      const step = maxDown - w.overlapIn;
      if (step <= 0) continue;
      segs = Math.max(2, Math.ceil((y - w.overlapIn) / step - 1e-9));
    }
    const rows = Math.ceil(qty / across) * panels;
    const lengthIn = rows * (y + (segs - 1) * w.overlapIn + segs * w.gapIn);
    const joints = panels * segs;
    const bestJoints = best ? best.panels * best.segs : Infinity;
    // A joint-free layout always wins; among equals the shorter roll length.
    if (!best || joints < bestJoints || (joints === bestJoints && lengthIn < best.lengthIn - 1e-9))
      best = { across, rows, turned, panels, segs, lengthIn };
  }
  return best;
}

export function computeDigital(items: DigitalItem[], media: Pick<DigitalMedia, "widthFt" | "lengthFt" | "buyRate">, sellRate: number, waste: DigitalWaste = DEFAULT_WASTE): DigitalResult {
  const W = media.widthFt * 12;
  const U = Math.max(0, W - 2 * waste.sideIn);
  const rollIn = media.lengthFt * 12;
  const maxDown = rollIn > 0 ? Math.max(0, rollIn - waste.startFt * 12) : Infinity;
  const plans: ItemPlan[] = [];
  for (const it of items) {
    const wIn = parseLength(it.w, it.unit), hIn = parseLength(it.h, it.unit), qty = Math.round(parseNum(it.qty));
    if (!(wIn > 0 && hIn > 0 && qty > 0)) continue;
    const sqftEach = (wIn * hIn) / 144;
    const sqft = sqftEach * qty;
    const lay = U > 0 ? layOut(wIn, hIn, qty, U, maxDown, waste) : null;
    const needsJoin = !!lay && lay.segs > 1 && !it.joinLong;
    plans.push({
      id: it.id, name: it.name, wIn, hIn, qty,
      sqftEach: r2(sqftEach), sqft: r2(sqft), sell: r2(sqft * sellRate),
      across: lay?.across ?? 0, rows: lay?.rows ?? 0, turned: lay?.turned ?? false,
      panels: lay?.panels ?? 0, segs: lay?.segs ?? 0, maxDownIn: Number.isFinite(maxDown) ? maxDown : 0, needsJoin,
      lengthIn: lay?.lengthIn ?? 0, fits: !!lay && !needsJoin,
    });
  }
  const totalSqft = plans.reduce((s, p) => s + p.sqft, 0);
  const itemLen = plans.reduce((s, p) => s + p.lengthIn, 0);
  const usedLengthIn = plans.length ? itemLen + waste.startFt * 12 : 0;
  const mediaSqft = (usedLengthIn * W) / 144;
  const wasteSqft = Math.max(0, mediaSqft - totalSqft);
  return {
    items: plans,
    totalSqft: r2(totalSqft),
    sell: r2(totalSqft * sellRate),
    usedLengthIn: r2(usedLengthIn),
    usedLengthFt: r2(usedLengthIn / 12),
    mediaSqft: r2(mediaSqft),
    wasteSqft: r2(wasteSqft),
    wastePct: mediaSqft > 0 ? r2((wasteSqft / mediaSqft) * 100) : 0,
    rolls: rollIn > 0 && usedLengthIn > 0 ? Math.ceil(usedLengthIn / rollIn - 1e-9) : 0,
    mediaCost: r2(mediaSqft * media.buyRate),
    joints: plans.some((p) => p.panels > 1 || p.segs > 1),
    needsJoin: plans.some((p) => p.needsJoin),
  };
}

/** Whole-roll area, e.g. 3.25 × 164 = 533 sq ft. */
export const rollSqft = (m: Pick<DigitalMedia, "widthFt" | "lengthFt">) => r2(m.widthFt * m.lengthFt);

export const sqftText = (n: number) => `${r2(n).toLocaleString("en-US", { maximumFractionDigits: 2 })} sq ft`;

/** Inches → "3 ft 6 in" / "24 in" for display. */
export function lenText(inches: number, bn: boolean): string {
  const ft = Math.floor(inches / 12 + 1e-9), rest = r2(inches - ft * 12);
  if (ft <= 0) return `${r2(inches)} ${bn ? "ইঞ্চি" : "in"}`;
  return rest > 0.01 ? `${ft} ${bn ? "ফুট" : "ft"} ${rest} ${bn ? "ইঞ্চি" : "in"}` : `${ft} ${bn ? "ফুট" : "ft"}`;
}
