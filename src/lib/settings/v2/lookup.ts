// Stage 4 — v2 settings lookup helpers for /spine and /forma cost panels.
import type { PaperRow, BoardRow } from "./types";

export function findPaper(papers: PaperRow[], idOrName: string, gsm?: number): PaperRow | undefined {
  const lc = idOrName.toLowerCase();
  const matchByName = papers.filter(
    (p) => p.id === idOrName || p.nameEn.toLowerCase().includes(lc) || p.nameBn.includes(idOrName),
  );
  if (matchByName.length === 0) return undefined;
  if (gsm == null) return matchByName[0];
  // Closest gsm wins.
  return matchByName.slice().sort((a, b) => Math.abs(a.gsm - gsm) - Math.abs(b.gsm - gsm))[0];
}

export function findBoard(boards: BoardRow[], idOrName: string, gsm?: number): BoardRow | undefined {
  const lc = idOrName.toLowerCase();
  const matchByName = boards.filter(
    (b) => b.id === idOrName || b.nameEn.toLowerCase().includes(lc) || b.nameBn.includes(idOrName),
  );
  if (matchByName.length === 0) return undefined;
  if (gsm == null) return matchByName[0];
  return matchByName.slice().sort((a, b) => Math.abs(a.gsm - gsm) - Math.abs(b.gsm - gsm))[0];
}

/** ৳ per single sheet at a given size, derived from rim price (500 sheets × 23×36 reference). */
export function paperPricePerSheet(p: PaperRow, wIn: number, hIn: number): number {
  const refArea = 23 * 36;
  return (p.pricePerRim / 500) * ((wIn * hIn) / refArea);
}
