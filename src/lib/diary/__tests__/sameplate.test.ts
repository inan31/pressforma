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
