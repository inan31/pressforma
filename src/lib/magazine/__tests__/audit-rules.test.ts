// Run with: bun run src/lib/magazine/__tests__/audit-rules.test.ts
// Rules verified during the Magazine international audit:
// 1. Work-and-Tumble (b2b-16) deducts TWO gripper edges, whereas Work-and-Turn (b2b-8) & Sheetwise deduct ONE.
// 2. Same-plate printing charges bill 2 passes per press sheet (perForma × 2 → 1000-blocks).
import { costLine, type MagInput } from "../forma";
import { printBlocks, printCharge } from "../../press/sides";

const eq = (v: unknown, w: unknown, m: string) => {
  if (v !== w) throw new Error(`${m}: expected ${w}, got ${v}`);
  console.log("pass", m);
};

// 1) 4x4 block of 5.5 x 8.5 = 22 x 34 on 23 x 36.
// With 1.25" gripper: 1-gripper gives 36 - 1.25 = 34.75 (34 <= 34.75*1.06 = 36.83 → fits);
// 2-gripper (b2b-16 Work-and-Tumble) gives 36 - 2.5 = 33.5 (still within 1.06 TOL),
// while 2.5" gripper gives 36 - 5.0 = 31.0 (31*1.06 = 32.86 < 34 → MUST NOT FIT b2b-16, while 1-gripper 36 - 2.5 = 33.5*1.06 = 35.51 STILL FITS Sheetwise 32!).
const tight: MagInput = {
  pages: 32, pageW: 5.5, pageH: 8.5, copies: 1000,
  sheetW: 23, sheetH: 36, sheetPrice: 8, machineW: 23, machineH: 36,
  front: 4, back: 4, plateRate: 500, printRate: 700, minImpr: 1000,
};
eq(!!costLine({ ...tight, formaStyle: "jury-16-16", gripper: 2.5 }, 32, 1), true, "Sheetwise 32 (1 gripper) still fits with 2.5in gripper");
eq(costLine({ ...tight, formaStyle: "b2b-16", gripper: 2.5 }, 16, 1), null, "Work-and-Tumble b2b-16 (2 grippers) rejects tight 2.5in gripper");
eq(!!costLine({ ...tight, formaStyle: "b2b-16", gripper: 0.5 }, 16, 1), true, "Work-and-Tumble b2b-16 fits normal 0.5in gripper (1in total)");

// 2) Same-plate 2000 copies: 1000 press sheets × 2 passes = 2000 impressions/plate → 2 blocks (not 1!).
const run2000 = costLine({ ...tight, pages: 16, copies: 2000, formaStyle: "b2b-16" }, 16, 1)!;
eq(run2000.pressSheets, 1000, "b2b-16 2000 copies = 1000 press sheets (2 copies/sheet)");
eq(run2000.plates, 4, "b2b-16 4+4 = 4 plates");
eq(run2000.printCost, printCharge(4, printBlocks(2000, 1000), 700), "b2b-16 2000 copies bills 4 plates × 2 blocks × 700 = 5600");
eq(run2000.printCost, 5600, "exact 5600 printing cost");

// 3) Asymmetric colours 4+1 on 1000 copies: Sheetwise 5 plates × 1 block vs b2b-16 4 plates × 1 block.
const asymSw = costLine({ ...tight, pages: 16, copies: 1000, front: 4, back: 1, formaStyle: "jury-8-8" }, 16, 1)!;
const asymWt = costLine({ ...tight, pages: 16, copies: 1000, front: 4, back: 1, formaStyle: "b2b-16" }, 16, 1)!;
eq(asymSw.plates, 5, "Sheetwise 4+1 = 5 plates");
eq(asymWt.plates, 4, "Work-and-Tumble 4+1 = max(4,1) = 4 plates");
console.log("Magazine audit rules passed");