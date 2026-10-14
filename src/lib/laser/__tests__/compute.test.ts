import { fitCount, computeSheets, computeBook, comparePapers } from "../compute";
const eq = (a: unknown, b: unknown, m: string) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`); };

// visiting card 3.5×2 on 13×19 → 5×6=30 straight vs 3×9=27 turned... take more
eq(fitCount(13, 19, 3.5, 2).ups, 30, "card ups");
// turned wins: 4×12 piece on 12×4 sheet
eq(fitCount(12, 4, 4, 12).turned, true, "turned");
// 1000 cards, both sides, 13×19 art 45/55 → 34 sheets × 55
const s = computeSheets([{ id: "a", name: "card", w: "3.5", h: "2", qty: "1000", sides: "2" }], { w: 13, h: 19, one: 45, two: 55 }, { margin: 0, gap: 0, wastePct: 0 });
eq([s.sheets, s.cost], [34, 1870], "sheet cost duplex");
// waste % adds sheets
eq(computeSheets([{ id: "a", name: "", w: "3.5", h: "2", qty: "1000", sides: "1" }], { w: 13, h: 19, one: 45, two: 55 }, { margin: 0, gap: 0, wastePct: 10 }).sheets, 38, "waste");
// 30 pages A4 colour duplex on A4 10/15 → 15 sheets × 15 = 225
const b = computeBook({ pages: 30, bookW: 8.27, bookH: 11.69, copies: 1, duplex: true, mode: "color", colorPages: 0, inner: { w: 8.27, h: 11.69, one: 10, two: 15 }, bwOne: 2, bwTwo: 3, bindingRate: 0 });
eq([b.leaves, b.colorSheetsEach, b.innerEach], [15, 15, 225], "30 page book");
// A5 book on A4 sheet → 2 pages per side; 30 pages duplex → 15 faces → 8 sheets (7 two-side + 1 one-side)
const a5 = computeBook({ pages: 30, bookW: 5.83, bookH: 8.27, copies: 1, duplex: true, mode: "color", colorPages: 0, inner: { w: 8.27, h: 11.69, one: 10, two: 15 }, bwOne: 2, bwTwo: 3, bindingRate: 0 });
eq([a5.ups, a5.colorSheetsEach, a5.innerEach], [2, 8, 115], "A5 on A4");
// mixed: 6 colour + 24 bw, duplex, A4 → colour 3×15, bw 12×3
const mx = computeBook({ pages: 30, bookW: 8.27, bookH: 11.69, copies: 2, duplex: true, mode: "mixed", colorPages: 6, inner: { w: 8.27, h: 11.69, one: 10, two: 15 }, bwOne: 2, bwTwo: 3, bindingRate: 40 });
eq([mx.innerEach, mx.binding, mx.total], [81, 80, 242], "mixed + binding");
// cheapest paper among same kind
const cmp = comparePapers([{ id: "a", name: "", w: "3.5", h: "2", qty: "1000", sides: "1" }], [
  { id: "x", name: "A4", kind: "art", w: 8.27, h: 11.69, one: 20, two: 30 },
  { id: "y", name: "13x19", kind: "art", w: 13, h: 19, one: 45, two: 55 },
], "art", { margin: 0, gap: 0, wastePct: 0 });
eq(cmp[0].paper.id, "y", "cheapest");
console.log("laser pass");
