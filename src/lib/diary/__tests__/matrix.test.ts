// Run with: bun run src/lib/diary/__tests__/matrix.test.ts
import { applyBook, bookOrderText, bookRanges, compareDiary, computeInserts, diaryCutText, diaryFacts, emptyDiary, type DiaryState } from "../compute";

const ok = (v: unknown, message: string) => { if (!v) throw new Error(message); };
const eq = (a: unknown, b: unknown, message: string) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${message}: ${JSON.stringify(a)} !== ${JSON.stringify(b)}`); };
const machines = [
  { id: "gto", name: "GTO", w: 13, h: 19, plateRate: "120", printRate: "250", enabled: true },
  { id: "demai", name: "Demai", w: 18, h: 23, plateRate: "220", printRate: "300", enabled: true },
  { id: "dd", name: "Double Demai", w: 23, h: 36, plateRate: "300", printRate: "400", enabled: true },
];

for (const binding of ["loose", "forma"] as const) {
  for (const designMode of ["same", "pair", "cycle", "sections", "unique"] as const) {
    for (const total of [4, 50, 96]) {
      const d: DiaryState = { ...emptyDiary(), pageW: "4", pageH: "7", total: String(total), copies: "250", binding, unique: "8", sheetW: "23", sheetH: "36", sheetPrice: "5", innerFront: "1", innerBack: "1", uniFront: "4", uniBack: "4", designMode, cycleCount: 3 };
      const cards = compareDiary(d, machines as any);
      ok(cards.some((c) => c.ok), `${binding}/${designMode}/${total}: at least one machine fits`);
      for (const c of cards.filter((x) => x.ok)) for (const l of [...(c.inner?.lines ?? []), ...(c.unique?.lines ?? [])]) {
        const pc = l.wtForma?.piece ?? l.forma?.piece;
        if (pc) eq(Math.ceil(l.pressSheets / pc.parts), l.fullSheets, `${c.label}/${l.label}: full-sheet invariant`);
        ok(diaryCutText(d, l, true).length > 0 && diaryCutText(d, l, false).length > 0, `${c.label}/${l.label}: bilingual instructions`);
      }
    }
  }
}

const book: DiaryState = {
  ...emptyDiary(), pageW: "5.5", pageH: "8.5", total: "70", copies: "500", binding: "forma", unique: "8", sheetPrice: "6",
  inserts: [
    { name: "Art", pages: "8", at: "", sheetW: "23", sheetH: "36", sheetPrice: "10", front: "4", back: "4", distinct: true },
    { name: "Colour", pages: "4", at: "", sheetW: "20", sheetH: "30", sheetPrice: "8", front: "2", back: "2", distinct: false },
  ],
  book: [
    { paper: -1, pages: "40" }, { paper: 0, pages: "4" }, { paper: -1, pages: "30" }, { paper: 1, pages: "4" }, { paper: 0, pages: "4" },
  ],
};
const applied = applyBook(book);
eq(applied.total, "70", "main paper parts combine");
eq(applied.inserts?.map((x) => x.pages), ["8", "4"], "insert paper parts combine");
eq(bookRanges(book).map((x) => [x.paper, x.from, x.to]), [[-2, 1, 8], [-1, 9, 48], [0, 49, 52], [-1, 53, 82], [1, 83, 86], [0, 87, 90]], "reading-order ranges");
ok(bookOrderText(book, false).includes("p.87-90"), "PDF binding order includes final insert range");
const inserts = computeInserts(book, machines as any);
eq(inserts.length, 2, "both insert papers are priced");
ok(inserts.every((x) => x.card && x.total > 0 && x.lines.length > 0), "each insert has its own valid layout and cost");
eq(diaryFacts(applied).innerPages, 72, "forma binding rounds 70 main pages to 72");
eq(diaryFacts(applied).blankPages, 2, "forma binding reports the 2 blank pages");

console.log("Diary binding, design, paper-order and layout matrix passed");