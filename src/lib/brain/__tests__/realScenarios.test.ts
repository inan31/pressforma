// Real-life scenarios — 17 cases provided by the user (Nov 2025).
// These pin down the "smallest-machine-first" rule of the costing engine.
// Run with vitest once installed:  bunx vitest run
//
// Each case asserts:
//   • pickBestTier picks the expected tier
//   • the total matches the user's hand-calc (plate + print only)

import { describe, expect, it } from "vitest";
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
  // 1. Money Receipt — small piece, qty 1000 → GTO ৳430
  { name: "Money Receipt 5.5×8.5",      pieceWIn: 5.5,  pieceHIn: 8.5,  qty: 1000,  expectTier: "gto",          expectTotal: 430 },
  // 2. A4 Prescription pad — qty 2000 → GTO 180 + 500 = 680
  { name: "A4 Prescription 8.25×11.75", pieceWIn: 8.25, pieceHIn: 11.75, qty: 2000, expectTier: "gto",          expectTotal: 680 },
  // 3. Large Envelope 12×18 qty 3000 → GTO 180+750=930
  { name: "Large Envelope 12×18",       pieceWIn: 12,   pieceHIn: 18,   qty: 3000,  expectTier: "gto",          expectTotal: 930 },
  // 4. Shopping bag 16×22 qty 1000 → Demai 220+300=520
  { name: "Shopping Bag 16×22",         pieceWIn: 16,   pieceHIn: 22,   qty: 1000,  expectTier: "demai",        expectTotal: 520 },
  // 5. Product Box 19×24 qty 5000 → DC 300+2000=2300
  { name: "Product Box 19×24",          pieceWIn: 19,   pieceHIn: 24,   qty: 5000,  expectTier: "dc",           expectTotal: 2300 },
  // 6. Poster 22×34 qty 1000 → Double Demai 380+600=980
  { name: "Poster 22×34",               pieceWIn: 22,   pieceHIn: 34,   qty: 1000,  expectTier: "double-demai", expectTotal: 980 },
  // 7. Certificate 8×11 qty 10000 → GTO 180+2500=2680
  { name: "Certificate 8×11",           pieceWIn: 8,    pieceHIn: 11,   qty: 10000, expectTier: "gto",          expectTotal: 2680 },
  // 8. Cash Memo 5.5×8.5 qty 500 → GTO 180+250=430
  { name: "Cash Memo 5.5×8.5 qty 500",  pieceWIn: 5.5,  pieceHIn: 8.5,  qty: 500,   expectTier: "gto",          expectTotal: 430 },
  // 9. Visiting Card Sheet 12×18 qty 1000 → GTO 430
  { name: "Visiting Card Sheet 12×18",  pieceWIn: 12,   pieceHIn: 18,   qty: 1000,  expectTier: "gto",          expectTotal: 430 },
  // 10. Large Certificate 13×19 qty 1000 → GTO 430 (edge)
  { name: "Large Certificate 13×19",    pieceWIn: 13,   pieceHIn: 19,   qty: 1000,  expectTier: "gto",          expectTotal: 430 },
  // 11. Folder 15×20 qty 1000 → Demai 520 (GTO edge risky / doesn't fit comfortably)
  // Note: 15×20 + bleed > GTO max 14×20 → infeasible on GTO, picks Demai
  { name: "Folder 15×20",               pieceWIn: 15,   pieceHIn: 20,   qty: 1000,  expectTier: "demai",        expectTotal: 520 },
  // 12. Product Sleeve 18×22 qty 1000 → Demai 520
  { name: "Product Sleeve 18×22",       pieceWIn: 18,   pieceHIn: 22,   qty: 1000,  expectTier: "demai",        expectTotal: 520 },
  // 13. Big Product Box 20×28 qty 1000 → DC 700
  { name: "Big Product Box 20×28",      pieceWIn: 20,   pieceHIn: 28,   qty: 1000,  expectTier: "dc",           expectTotal: 700 },
  // 14. Election Poster 22×30 qty 5000 → DC 300+2000=2300
  { name: "Election Poster 22×30",      pieceWIn: 22,   pieceHIn: 30,   qty: 5000,  expectTier: "dc",           expectTotal: 2300 },
  // 15. Wall Poster 23×35 qty 1000 → Double Demai 980
  { name: "Wall Poster 23×35",          pieceWIn: 23,   pieceHIn: 35,   qty: 1000,  expectTier: "double-demai", expectTotal: 980 },
  // 16. ভুল decision check — 11×17 qty 1000 should still pick GTO not Demai
  { name: "Misleading 11×17",           pieceWIn: 11,   pieceHIn: 17,   qty: 1000,  expectTier: "gto",          expectTotal: 430 },
  // 17. 19×22 qty 2000 → Demai 220 + 600 = 820
  { name: "Mid 19×22 qty 2000",         pieceWIn: 19,   pieceHIn: 22,   qty: 2000,  expectTier: "demai",        expectTotal: 820 },
];

describe("pickBestTier — 17 real BD press scenarios", () => {
  for (const c of cases) {
    it(c.name, () => {
      const result = pickBestTier({
        pieceWMm: c.pieceWIn * MM,
        pieceHMm: c.pieceHIn * MM,
        qty: c.qty,
        colors: c.colors ?? "1/0",
        sides: c.sides ?? "single",
        bleedMm: 0,           // user's hand-calcs ignore bleed
        gripperMm: 0,         // and gripper — pure max-sheet fit
        rotate: true,
      });
      expect(result.best).not.toBeNull();
      expect(result.best!.tier.id).toBe(c.expectTier);
      expect(result.best!.total).toBe(c.expectTotal);
    });
  }
});
