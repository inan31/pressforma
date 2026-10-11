// Run with: bun run src/lib/diary/__tests__/sameplate.test.ts
import { compareDiary, emptyDiary } from "../compute";
const eq = (v: unknown, w: unknown, m: string) => { if (v !== w) throw new Error(`${m}: expected ${w}, got ${v}`); console.log("pass", m); };
const ms = [{ id: "dd", name: "Double Demai", w: 23, h: 36, plateRate: "300", printRate: "400", enabled: true }];
const d = { ...emptyDiary(), pageW: "8.5", pageH: "11", unit: "leaves", total: "72", copies: "200", binding: "forma",
  sheetW: "23", sheetH: "36", sheetPrice: "6.4", innerFront: "1", innerBack: "1" } as any;
const c = compareDiary(d, ms as any)[0];
const l = c.inner!.lines[0];
eq(l.plates, 1, "sewn identical inner 1+1 = 1 plate");
eq(l.plateCost, 300, "plate cost");
eq(l.printCost, 1600, "printing 1 plate x 4 thousand x 400");
eq(c.total, 13420, "total");

const modes = ["pair", "cycle", "sections", "unique"] as const;
for (const designMode of modes) {
  const x = compareDiary({ ...d, designMode, cycleCount: 4 }, ms as any)[0].inner!.lines[0];
  eq(x.plates, designMode === "unique" ? 18 : designMode === "pair" ? 1 : 2, `${designMode} plate rule`);
}
const numbered = compareDiary({ ...d, designMode: "same", pageNumbers: true }, ms as any)[0].inner!.lines[0];
eq(numbered.plates, 18, "page numbers force unique forma plates");

const loosePair = compareDiary({ ...d, binding: "loose", designMode: "pair" }, ms as any)[0].inner!;
eq(loosePair.lines.reduce((a, x) => a + x.plates, 0), 4, "loose facing pair uses two reusable front/back sets");
const looseUnique = compareDiary({ ...d, binding: "loose", designMode: "unique" }, ms as any)[0].inner!;
eq(looseUnique.lines.reduce((a, x) => a + x.plates, 0), 144, "loose numbered leaves use unique front/back sets");
