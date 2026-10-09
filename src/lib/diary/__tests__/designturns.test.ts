// Run with: bun run src/lib/diary/__tests__/designturns.test.ts
// "Designs take turns" with 2 designs (stored as pair) prices like 2-design cycle.
import { compareDiaryRaw, emptyDiary } from "../compute";
const eq = (v: unknown, w: unknown, m: string) => { if (v !== w) throw new Error(`${m}: expected ${w}, got ${v}`); console.log("pass", m); };
const ms = [{ id: "dd", name: "Demai", w: 18, h: 23, plateRate: "300", printRate: "400", enabled: true }];
for (const binding of ["loose", "forma"] as const) {
  const base = { ...emptyDiary(), pageW: "8.5", pageH: "11", total: "96", copies: "500", sheetPrice: "8", innerFront: "1", innerBack: "1", binding };
  const pair = compareDiaryRaw({ ...base, designMode: "pair" }, ms as any)[0];
  const cyc = compareDiaryRaw({ ...base, designMode: "cycle", cycleCount: 2 }, ms as any)[0];
  const plates = (c: any) => [c.inner, c.unique].reduce((a: number, p: any) => a + (p?.lines.reduce((x: number, l: any) => x + l.plates, 0) ?? 0), 0);
  eq(plates(pair), plates(cyc), `${binding}: 2 designs pair = cycle plates`);
  eq(Math.round(pair.total), Math.round(cyc.total), `${binding}: 2 designs pair = cycle price`);
}
