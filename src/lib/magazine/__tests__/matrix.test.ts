// Run with: bun run src/lib/magazine/__tests__/matrix.test.ts
import { FORMA_SIZES, magazinePlans, mixedPlans, pieceCutText, type MagInput, type MachineIn } from "../forma";
import { printBlocks, printCharge } from "../../press/sides";

const ok = (v: unknown, message: string) => { if (!v) throw new Error(message); };
const machines: MachineIn[] = [
  { id: "gto", name: "GTO", w: 13, h: 19, plateRate: 120, printRate: 250 },
  { id: "demai", name: "Demai", w: 18, h: 23, plateRate: 220, printRate: 300 },
  { id: "dd", name: "Double Demai", w: 23, h: 36, plateRate: 300, printRate: 400 },
  { id: "mo", name: "MO", w: 19, h: 25.5, plateRate: 200, printRate: 280 },
];
const sheets = [[22, 28], [23, 36], [25, 38]] as const;
const pages = [4, 8, 12, 16, 20, 24, 32, 64];
const copies = [100, 1000, 2500];

for (const m of machines) for (const [sheetW, sheetH] of sheets) for (const p of pages) for (const qty of copies) {
  const i: MagInput = { pages: p, pageW: 5, pageH: 7, copies: qty, sheetW, sheetH, sheetPrice: 5, machineW: m.w, machineH: m.h, front: 1, back: 1, plateRate: m.plateRate, printRate: m.printRate, minImpr: 1000 };
  const plans = magazinePlans(i).plans;
  ok(plans.length > 0, `${m.name} ${sheetW}x${sheetH}, ${p} pages has a plan`);
  for (const plan of plans) {
    ok(plan.lines.reduce((s, l) => s + l.size * l.count, 0) === p, `${plan.key}: page total`);
    ok(plan.lines.every((l) => FORMA_SIZES.includes(l.size as 4 | 8 | 16)), `${plan.key}: legal forma sizes`);
    ok(plan.lines.every((l) => Math.ceil(l.pressSheets / l.piece.parts) === l.fullSheets), `${plan.key}: press/full-sheet invariant`);
    ok(plan.lines.every((l) => l.printCost === printCharge(l.plates, printBlocks(l.pressSheets / l.count), l.printRate)), `${plan.key}: printing rule`);
    ok(plan.lines.every((l) => pieceCutText(l.piece, false).length > 0), `${plan.key}: English cut instruction`);
    ok(plan.lines.every((l) => pieceCutText(l.piece, true).length > 0), `${plan.key}: Bangla cut instruction`);
  }
}

// Mixed-machine plans, when available, must really use 2+ machines and remain arithmetically complete.
const mixBase: MagInput = { pages: 28, pageW: 5, pageH: 7, copies: 2000, sheetW: 23, sheetH: 36, sheetPrice: 5, machineW: 0, machineH: 0, front: 4, back: 4, plateRate: 0, printRate: 0, minImpr: 1000 };
for (const plan of mixedPlans(mixBase, machines)) {
  ok(new Set(plan.lines.map((l) => l.machineId)).size > 1, `${plan.key}: mixed plan uses multiple machines`);
  ok(plan.lines.reduce((s, l) => s + l.size * l.count, 0) === 28, `${plan.key}: mixed page total`);
  ok(plan.total === plan.paper + plan.plateCost + plan.printCost, `${plan.key}: mixed cost total`);
}

console.log("Magazine machine, forma, cut and costing matrix passed");