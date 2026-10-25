// Run with: bun run src/lib/diary/__tests__/designturns.test.ts
// "Designs take turns" with 2 designs (stored as pair) prices like 2-design cycle.
import { compareDiaryRaw, designSectionRanges, diaryFacts, emptyDiary } from "../compute";
const eq = (v: unknown, w: unknown, m: string) => { if (JSON.stringify(v) !== JSON.stringify(w)) throw new Error(`${m}: expected ${JSON.stringify(w)}, got ${JSON.stringify(v)}`); console.log("pass", m); };
const ms = [{ id: "dd", name: "Demai", w: 18, h: 23, plateRate: "300", printRate: "400", enabled: true }];
for (const binding of ["loose", "forma"] as const) {
  const base = { ...emptyDiary(), sheetW: "23", sheetH: "36", pageW: "8.5", pageH: "11", total: "96", copies: "500", sheetPrice: "8", innerFront: "1", innerBack: "1", binding };
  const pair = compareDiaryRaw({ ...base, designMode: "pair" }, ms as any)[0];
  const cyc = compareDiaryRaw({ ...base, designMode: "cycle", cycleCount: 2 }, ms as any)[0];
  const plates = (c: any) => [c.inner, c.unique].reduce((a: number, p: any) => a + (p?.lines.reduce((x: number, l: any) => x + l.plates, 0) ?? 0), 0);
  eq(plates(pair), plates(cyc), `${binding}: 2 designs pair = cycle plates`);
  eq(Math.round(pair.total), Math.round(cyc.total), `${binding}: 2 designs pair = cycle price`);
}

const sectioned = { ...emptyDiary(), sheetW: "23", sheetH: "36", pageW: "6", pageH: "9", total: "96", copies: "500", sheetPrice: "8", innerFront: "1", innerBack: "1", binding: "loose" as const, designMode: "sections" as const, designSections: [{ name: "শুরুর তথ্য", pages: "8" }, { name: "লাইন পাতা", pages: "80" }, { name: "শেষের হিসাব", pages: "8" }] };
eq(diaryFacts(sectioned).innerPages, 96, "section pages make the exact inner-page total");
eq(designSectionRanges(sectioned).map((x) => [x.code, x.from, x.to]), [["A", 1, 8], ["B", 9, 88], ["C", 89, 96]], "8+80+8 section ranges");
const sectionCard = compareDiaryRaw(sectioned, ms as any)[0];
eq(sectionCard.inner?.lines.map((x) => x.label), ["A: শুরুর তথ্য (8 পৃষ্ঠা)", "B: লাইন পাতা (80 পৃষ্ঠা)", "C: শেষের হিসাব (8 পৃষ্ঠা)"], "loose sections keep their exact unequal page counts");
