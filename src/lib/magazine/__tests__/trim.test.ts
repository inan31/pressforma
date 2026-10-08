// Run with: bun run src/lib/magazine/__tests__/trim.test.ts
import { magazinePlans, pieceCutText, type MagInput } from "../forma";
const base: MagInput = { pages: 16, pageW: 9.25, pageH: 12, copies: 100, sheetW: 22, sheetH: 28, sheetPrice: 5,
  machineW: 19, machineH: 25.5, front: 1, back: 1, plateRate: 220, printRate: 300, minImpr: 1000 };
const mo = magazinePlans(base).plan!;
const dd = magazinePlans({ ...base, machineW: 23, machineH: 36, plateRate: 300, printRate: 400 }).plan!;
console.log("MO", mo.label, mo.total, pieceCutText(mo.lines[0].piece), "| DD", dd.label, dd.total);
if (mo.size !== 8 || mo.total !== 3080) throw new Error("MO should be 8-page forma at 3080");
if (!(mo.total < dd.total) || dd.total !== 3800) throw new Error("DD should stay 3800 and MO cheaper");
console.log("pass");
