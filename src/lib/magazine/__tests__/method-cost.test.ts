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