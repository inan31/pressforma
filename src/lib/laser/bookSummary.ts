import type { computeBook } from "./compute";

/** Read-only totals from the selected plan, not a second pricing engine. */
export function bookSummary(result: ReturnType<typeof computeBook>, fold: boolean, duplex: boolean) {
  const selected = result.rep ? result.rep.forms : result.plan.sheets;
  const planned = result.rep != null || fold || !result.plan.unknown;
  const multiplier = result.rep ? result.rep.perForm : result.copies;
  return {
    pages: result.pages,
    leaves: result.leaves,
    sections: fold ? Math.ceil(result.pages / (duplex ? 4 : 2)) : 0,
    pagesPerSection: duplex ? 4 : 2,
    sheets: result.rep ? result.rep.sheets : result.innerSheets,
    colorSheets: planned ? selected.filter(s => s.color).length * multiplier : result.colorSheets,
    bwOnlySheets: planned ? selected.filter(s => s.bw && !s.color).length * multiplier : result.bwSheets,
  };
}