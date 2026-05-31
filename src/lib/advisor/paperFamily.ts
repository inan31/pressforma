// Map PaperKey → paper-family catalog entry → allowed sheet sizes (in inches).
// Uses the user's editable customPaperCatalog from Settings when available.

import type { PaperKey, Rates } from "@/lib/brain/rates";
import type { PaperCatalogEntry, PaperSize } from "@/lib/brain/paperCatalog";

/** Resolve a PaperKey ("offset-80", "art-card-230") to a catalog family id. */
export function paperKeyToFamilyId(key: PaperKey): string {
  if (key.startsWith("offset")) return "offset";
  if (key.startsWith("art-card")) return "art-card";
  if (key.startsWith("art-")) return "art-paper";
  if (key.startsWith("board")) return "duplex-board";
  return "offset";
}

export function getFamilyEntry(rates: Rates, key: PaperKey): PaperCatalogEntry | undefined {
  const famId = paperKeyToFamilyId(key);
  return rates.customPaperCatalog.find((p) => p.id === famId);
}

/** Sheets allowed for a paper key, in inches. Falls back to standard set. */
export function getSheetsForPaper(rates: Rates, key: PaperKey): PaperSize[] {
  const fam = getFamilyEntry(rates, key);
  if (fam && fam.sizes.length > 0) return fam.sizes;
  // Sensible fallback
  return [
    { wIn: 23, hIn: 36, label: "DD" },
    { wIn: 20, hIn: 30, label: "DC" },
  ];
}
