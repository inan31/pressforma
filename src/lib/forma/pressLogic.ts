// Phase 1 — Bangladesh press costing brain for book / magazine work.
// Real-world rules confirmed by user:
//   • Forma = total pages ÷ (F+B pages per sheet for that machine)
//   • Plates per forma = 4 (front) + 4 (back) = 8 (full-color)
//   • Paper = formaCount × qty × wastage  (real consumption, no minimum)
//   • Impression chargeable per forma is min-capped at 1000 sheets — printing 200
//     copies or 1000 copies costs the same per-forma run charge.
//   • Smaller machine = cheaper setup but more forma; bigger machine = fewer forma.
//
// This module is PURE — no React, no settings store. UI passes rates in.

import type { Machine } from "@/lib/settings/v2/types";

export const A4_W_IN = 8.27;
export const A4_H_IN = 11.69;
export const A5_W_IN = 5.83;
export const A5_H_IN = 8.27;

export const IMPRESSION_MIN_SHEETS = 1000;
export const PLATES_PER_SIDE_FULL_COLOR = 4;

export type PageSize = { wIn: number; hIn: number; nameEn: string; nameBn: string };

export const PAGE_SIZES: Record<string, PageSize> = {
  A4:     { wIn: A4_W_IN, hIn: A4_H_IN, nameEn: "A4",     nameBn: "A4"     },
  A5:     { wIn: A5_W_IN, hIn: A5_H_IN, nameEn: "A5",     nameBn: "A5"     },
  Letter: { wIn: 8.5,     hIn: 11,      nameEn: "Letter", nameBn: "Letter" },
  Demy8vo:{ wIn: 5.5,     hIn: 8.5,     nameEn: "Demy 8vo (Boi)", nameBn: "ডেমাই ৮ভো (বই)" },
};

/** How many trim pages fit on one side of the machine's max sheet (try both orientations). */
export function pagesPerSide(machine: Pick<Machine, "maxWIn" | "maxHIn">, page: PageSize): number {
  const a = Math.floor(machine.maxWIn / page.wIn) * Math.floor(machine.maxHIn / page.hIn);
  const b = Math.floor(machine.maxWIn / page.hIn) * Math.floor(machine.maxHIn / page.wIn);
  return Math.max(a, b, 0);
}

/** Front + Back pages per sheet (2 passes). */
export function pagesPerSheetFB(machine: Pick<Machine, "maxWIn" | "maxHIn">, page: PageSize): number {
  return pagesPerSide(machine, page) * 2;
}

export type BookCostInput = {
  pages: number;             // total inner pages (cover excluded)
  qty: number;               // book copies
  page: PageSize;            // trim size
  machine: Machine;          // press machine (provides max sheet + plate + impression rates)
  paperPricePerSheet: number;// ৳ per actual press sheet at machine's max sheet size
  colorsPerSide: 1 | 2 | 4;  // 4 = full color (8 plates per forma)
  runWastagePct: number;     // e.g. 0.05
  makereadyPerForma: number; // wasted setup sheets per forma (typ. 20–30)
  cuttingPerCut: number;
  carrying: number;
  profitPct: number;         // 0..100
  vatPct: number;            // 0..100
  impressionMinSheets?: number; // default 1000
};

export type BookCostBreakdown = {
  // structure
  formaCount: number;
  pgPerSheetFB: number;
  plateCount: number;
  // sheets
  realSheets: number;        // formaCount × qty
  wastageSheets: number;
  makereadySheets: number;
  totalSheets: number;       // realSheets + wastage + makeready
  // billed impressions (with minimum)
  billedPerForma: number;    // max(qty, IMPRESSION_MIN_SHEETS)
  billedImpressions: number; // formaCount × billedPerForma × 2 (F+B)
  // costs
  paper: number;
  plate: number;
  impression: number;
  cutting: number;
  carrying: number;
  subtotal: number;
  profit: number;
  vat: number;
  grandTotal: number;
  perCopy: number;
  // warnings
  warnings: string[];
};

export function calcBookCost(input: BookCostInput): BookCostBreakdown {
  const warnings: string[] = [];
  const pgPerSheetFB = pagesPerSheetFB(input.machine, input.page);

  if (pgPerSheetFB <= 0) {
    warnings.push(`${input.page.nameEn} page এই মেশিনে fit হচ্ছে না।`);
  }

  const formaCount = pgPerSheetFB > 0 ? Math.ceil(input.pages / pgPerSheetFB) : 0;
  const plateCount = formaCount * input.colorsPerSide * 2; // F + B

  const realSheets = formaCount * input.qty;
  const wastageSheets = Math.ceil(realSheets * input.runWastagePct);
  const makereadySheets = formaCount * input.makereadyPerForma;
  const totalSheets = realSheets + wastageSheets + makereadySheets;

  const minSheets = input.impressionMinSheets ?? IMPRESSION_MIN_SHEETS;
  const billedPerForma = Math.max(input.qty, minSheets);
  const billedImpressions = formaCount * billedPerForma * 2;

  const paper = totalSheets * input.paperPricePerSheet;
  const plate = plateCount * input.machine.platePrice;
  const impressionRaw = (billedImpressions / 1000) * input.machine.per1000Impression;
  const impression = Math.max(impressionRaw, formaCount * input.machine.minRunCharge);

  if (input.qty < minSheets && formaCount > 0) {
    warnings.push(
      `কপি ${input.qty} < ${minSheets} — প্রতি ফর্মার ইম্প্রেশন ${minSheets} শিটের রেটে চার্জ হবে (press rule)।`,
    );
  }

  const cuts = Math.max(2, Math.ceil(totalSheets / 100) + 2);
  const cutting = cuts * input.cuttingPerCut;

  const subtotal = paper + plate + impression + cutting + input.carrying;
  const profit = subtotal * (input.profitPct / 100);
  const vat = (subtotal + profit) * (input.vatPct / 100);
  const grandTotal = subtotal + profit + vat;
  const perCopy = input.qty > 0 ? grandTotal / input.qty : 0;

  return {
    formaCount, pgPerSheetFB, plateCount,
    realSheets, wastageSheets, makereadySheets, totalSheets,
    billedPerForma, billedImpressions,
    paper, plate, impression, cutting, carrying: input.carrying,
    subtotal, profit, vat, grandTotal, perCopy,
    warnings,
  };
}

/** Recommend the most economic machine for a given book + qty among the provided machines. */
export function pickBestMachine(
  machines: Machine[],
  page: PageSize,
  pages: number,
  qty: number,
): { machine: Machine; pgPerSheetFB: number; formaCount: number } | null {
  const candidates = machines
    .map((m) => {
      const fb = pagesPerSheetFB(m, page);
      const formaCount = fb > 0 ? Math.ceil(pages / fb) : Infinity;
      return { machine: m, pgPerSheetFB: fb, formaCount };
    })
    .filter((c) => c.pgPerSheetFB > 0);

  if (candidates.length === 0) return null;

  // Rough heuristic: small qty → least plates (smallest machine = most forma but cheapest setup);
  // big qty → fewest forma (biggest machine).
  if (qty >= 2000) {
    return candidates.sort((a, b) => a.formaCount - b.formaCount)[0];
  }
  if (qty < 500) {
    return candidates.sort((a, b) => b.formaCount - a.formaCount)[0];
  }
  // mid-range — pick middle machine (median forma count)
  const sorted = candidates.sort((a, b) => a.formaCount - b.formaCount);
  return sorted[Math.floor(sorted.length / 2)];
}

/** Quick economic minimum: the qty where per-copy cost stops dropping sharply. */
export function economicMinQty(impressionMinSheets = IMPRESSION_MIN_SHEETS): number {
  return impressionMinSheets;
}
