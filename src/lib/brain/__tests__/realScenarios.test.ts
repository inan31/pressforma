// Real-life scenarios — 17 cases provided by the user (Nov 2025).
// These pin down the "smallest-machine-first" rule of the costing engine.
//
// This is a STANDALONE script (no test runner required). Run with:
//   bun run src/lib/brain/__tests__/realScenarios.test.ts
// It prints PASS/FAIL per case and exits non-zero on any failure.

import { pickBestTier, type PressTierId } from "../pressTiers";

const MM = 25.4;

type Case = {
  name: string;
  pieceWIn: number;
  pieceHIn: number;
  qty: number;
  expectTier: PressTierId;
  expectTotal: number;
  colors?: string;
  sides?: "single" | "both";
};

const cases: Case[] = [
  { name: "1. Money Receipt 5.5×8.5 qty 1000",       pieceWIn: 5.5,  pieceHIn: 8.5,   qty: 1000,  expectTier: "gto",          expectTotal: 430 },
  { name: "2. A4 Prescription 8.25×11.75 qty 2000",  pieceWIn: 8.25, pieceHIn: 11.75, qty: 2000,  expectTier: "gto",          expectTotal: 680 },
  { name: "3. Large Envelope 12×18 qty 3000",        pieceWIn: 12,   pieceHIn: 18,    qty: 3000,  expectTier: "gto",          expectTotal: 930 },
  { name: "4. Shopping Bag 16×22 qty 1000",          pieceWIn: 16,   pieceHIn: 22,    qty: 1000,  expectTier: "demai",        expectTotal: 520 },
  { name: "5. Product Box 19×24 qty 5000",           pieceWIn: 19,   pieceHIn: 24,    qty: 5000,  expectTier: "dc",           expectTotal: 2300 },
  { name: "6. Poster 22×34 qty 1000",                pieceWIn: 22,   pieceHIn: 34,    qty: 1000,  expectTier: "double-demai", expectTotal: 980 },
  { name: "7. Certificate 8×11 qty 10000",           pieceWIn: 8,    pieceHIn: 11,    qty: 10000, expectTier: "gto",          expectTotal: 2680 },
  { name: "8. Cash Memo 5.5×8.5 qty 500",            pieceWIn: 5.5,  pieceHIn: 8.5,   qty: 500,   expectTier: "gto",          expectTotal: 430 },
  { name: "9. Visiting Card Sheet 12×18 qty 1000",   pieceWIn: 12,   pieceHIn: 18,    qty: 1000,  expectTier: "gto",          expectTotal: 430 },
  { name: "10. Large Certificate 13×19 qty 1000",    pieceWIn: 13,   pieceHIn: 19,    qty: 1000,  expectTier: "gto",          expectTotal: 430 },
  { name: "11. Folder 15×20 qty 1000",               pieceWIn: 15,   pieceHIn: 20,    qty: 1000,  expectTier: "demai",        expectTotal: 520 },
  { name: "12. Product Sleeve 18×22 qty 1000",       pieceWIn: 18,   pieceHIn: 22,    qty: 1000,  expectTier: "demai",        expectTotal: 520 },
  { name: "13. Big Product Box 20×28 qty 1000",      pieceWIn: 20,   pieceHIn: 28,    qty: 1000,  expectTier: "dc",           expectTotal: 700 },
  { name: "14. Election Poster 22×30 qty 5000",      pieceWIn: 22,   pieceHIn: 30,    qty: 5000,  expectTier: "dc",           expectTotal: 2300 },
  { name: "15. Wall Poster 23×35 qty 1000",          pieceWIn: 23,   pieceHIn: 35,    qty: 1000,  expectTier: "double-demai", expectTotal: 980 },
  { name: "16. Misleading 11×17 qty 1000",           pieceWIn: 11,   pieceHIn: 17,    qty: 1000,  expectTier: "gto",          expectTotal: 430 },
  { name: "17. Mid 19×22 qty 2000",                  pieceWIn: 19,   pieceHIn: 22,    qty: 2000,  expectTier: "demai",        expectTotal: 820 },
];

export function runRealScenarios(): { passed: number; failed: number; failures: string[] } {
  let passed = 0;
  let failed = 0;
  const failures: string[] = [];
  for (const c of cases) {
    const result = pickBestTier({
      pieceWMm: c.pieceWIn * MM,
      pieceHMm: c.pieceHIn * MM,
      qty: c.qty,
      colors: c.colors ?? "1/0",
      sides: c.sides ?? "single",
      bleedMm: 0,
      gripperMm: 0,
      rotate: true,
    });
    if (!result.best) {
      failed++;
      failures.push(`${c.name} → expected ${c.expectTier}, got NO FIT`);
      continue;
    }
    const okTier = result.best.tier.id === c.expectTier;
    const okTotal = result.best.total === c.expectTotal;
    if (okTier && okTotal) {
      passed++;
    } else {
      failed++;
      failures.push(
        `${c.name} → expected ${c.expectTier} ৳${c.expectTotal}, got ${result.best.tier.id} ৳${result.best.total}`,
      );
    }
  }
  return { passed, failed, failures };
}

// Auto-run when invoked directly via bun (e.g. `bun run src/lib/brain/__tests__/realScenarios.test.ts`)
// We guard with `globalThis` so this file remains browser-safe (no `process` reference at compile time).
declare const globalThis: any;
const g: any = globalThis;
const isMain =
  typeof g.process !== "undefined" &&
  // @ts-ignore -- bun/node-only field
  g.process.argv?.[1]?.endsWith?.("realScenarios.test.ts");

if (isMain) {
  const r = runRealScenarios();
  // eslint-disable-next-line no-console
  console.log(`\nReal-Scenario Test Results: ${r.passed} passed, ${r.failed} failed\n`);
  for (const f of r.failures) console.log("  ✗ " + f);
  if (r.failed > 0) g.process.exit(1);
  else console.log("All scenarios match ✓");
}
