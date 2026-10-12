// Run with: bun run src/lib/magazine/__tests__/method-cost.test.ts
import { costLine, type MagInput } from "../forma";

const base: MagInput = {
  pages: 16, pageW: 2, pageH: 3, copies: 500,
  sheetW: 20, sheetH: 20, sheetPrice: 0,
  machineW: 20, machineH: 20,
  front: 4, back: 1, plateRate: 100, printRate: 50, minImpr: 1000,
};

const legacy = costLine(base, 16, 1);
const samePlate = costLine({ ...base, formaStyle: "b2b-16" }, 16, 1);
const jury = costLine({ ...base, formaStyle: "jury-8-8" }, 16, 1);

if (!legacy || !samePlate || !jury) throw new Error("Expected all test methods to fit");
if (legacy.plates !== 5) throw new Error(`Legacy must keep front+back plates, got ${legacy.plates}`);
if (samePlate.plates !== 4) throw new Error(`Same-plate B2B must use max(front, back), got ${samePlate.plates}`);
if (samePlate.printCost !== 200) throw new Error(`Same-plate B2B must bill 4 plates × one 1000 block, got ${samePlate.printCost}`);
if (jury.plates !== 5) throw new Error(`Jury must use separate front+back plates, got ${jury.plates}`);
if (jury.printCost !== 250) throw new Error(`Jury must bill 5 plates × one 1000 block, got ${jury.printCost}`);

console.log("Magazine method cost cases passed");
// Regression: same-plate back-to-back gives 2 copies per sheet (cut down the middle).
import { costLine as cl2 } from "../forma";
{
  const i: any = { pageW: 5.5, pageH: 8.5, sheetW: 23, sheetH: 36, machineW: 18, machineH: 23, sheetPrice: 6, plateRate: 220, printRate: 300, front: 4, back: 4, copies: 100, pages: 16, minImpr: 1000 };
  const b = cl2({ ...i, formaStyle: "b2b-8" }, 8, 2)!, j = cl2({ ...i, formaStyle: "jury-8-8" }, 16, 1)!;
  if (b.pressSheets !== 100 || b.fullSheets !== 50) throw new Error(`b2b-8 sheets wrong: ${b.pressSheets}/${b.fullSheets}`);
  if (b.total !== j.total) throw new Error("b2b-8 and jury should tie here");
  const a = cl2({ ...i, formaStyle: "auto" }, 16, 1)!;
  if (a.style !== "jury-8-8") throw new Error("tie must choose Jury, got " + a.style);
  console.log("b2b two-copies regression passed");
}
