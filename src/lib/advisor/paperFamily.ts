// Resolve PaperKey to its catalog family entry + sheet sizes.
// SSoT: family lookup lives in rates.ts; this file just adds catalog helpers.

import { paperKeyToFamilyId, type PaperKey, type Rates } from "@/lib/brain/rates";
import type { PaperCatalogEntry, PaperSize } from "@/lib/brain/paperCatalog";

export { paperKeyToFamilyId };

export function getFamilyEntry(rates: Rates, key: PaperKey): PaperCatalogEntry | undefined {
  const famId = paperKeyToFamilyId(key);
  return rates.customPaperCatalog.find((p) => p.id === famId);
}

/** Sheets allowed for a paper key, in inches. Falls back to standard set. */
export function getSheetsForPaper(rates: Rates, key: PaperKey): PaperSize[] {
  const fam = getFamilyEntry(rates, key);
  if (fam && fam.sizes.length > 0) return fam.sizes;
  return [
    { wIn: 23, hIn: 36, label: "DD" },
    { wIn: 20, hIn: 30, label: "DC" },
  ];
}
