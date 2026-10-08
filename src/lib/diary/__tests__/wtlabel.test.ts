// Run with: bun run src/lib/diary/__tests__/wtlabel.test.ts
import { compareDiary, emptyDiary, diaryCutText } from "../compute";
const expect = (v: unknown) => ({ toBe: (w: unknown) => { if (v !== w) throw new Error(`expected ${w}, got ${v}`); } });
const test = (_n: string, f: () => void) => { f(); console.log("pass"); };
const ms = [
  { id: "gto", name: "GTO", w: 13, h: 19, plateRate: "120", printRate: "250", enabled: true },
  { id: "demai", name: "Demai", w: 18, h: 23, plateRate: "220", printRate: "300", enabled: true },
];
test("diary 8 unique pages: text matches the priced layout", () => {
  const d = { ...emptyDiary(), pageW: "4", pageH: "7", pages: "50", copies: "100", unique: "8", sheetW: "23", sheetH: "36", sheetPrice: "5",
    innerFront: "4", innerBack: "4", uniFront: "4", uniBack: "4" } as any;
  const cards = compareDiary(d, ms as any);
  const dem = cards.find((c) => c.key.includes("demai"))!;
  const u = dem.unique!.lines[0];
  console.log(dem.total, diaryCutText(d, u, true));
  expect(u.wtForma?.piece.parts).toBe(2);
  expect(u.fullSheets).toBe(25);
  expect(u.total).toBe(2205);
  for (const c of cards) for (const l of [...(c.unique?.lines ?? []), ...(c.inner?.lines ?? [])]) {
    const pc = l.wtForma?.piece ?? l.forma?.piece;
    if (pc) expect(Math.ceil(l.pressSheets / pc.parts)).toBe(l.fullSheets);
  }
});
