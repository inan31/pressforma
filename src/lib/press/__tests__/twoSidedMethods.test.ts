// Run with: bun src/lib/press/__tests__/twoSidedMethods.test.ts
// International two-sided printing rules:
//   Sheetwise (b2b)        : separate front & back plates, 1 gripper edge, any cols x rows
//   Work-and-Turn (wt)     : 1 plate set, flip side-to-side, 1 gripper edge, needs cols >= 2 (odd middle col blank)
//   Work-and-Tumble (wtumble / 2-Gripper): 1 plate set, flip top-to-bottom, 2x gripper edges, needs rows >= 2 (odd middle row blank)
import { calcSides, effectiveUpsForMode, gripperCountForMode } from "../sides";
import { fitOnPiece } from "../engine";
import { computeSegment, newSegment } from "../segment";
import { twoSidedLayouts } from "@/lib/gang/pairgrid";
import { computeGang, emptyGang } from "@/lib/gang/compute";
import { autoPlans, costGroupFixed, type AutoState } from "@/lib/gang/autoplan";

const eq = (v: unknown, w: unknown, m: string) => {
  if (v !== w) throw new Error(`${m}: expected ${JSON.stringify(w)}, got ${JSON.stringify(v)}`);
};

// 1. effectiveUpsForMode: 1 col x 2 rows is IMPOSSIBLE in Work-and-Turn, VALID in Work-and-Tumble!
eq(effectiveUpsForMode("b2b", 2, 1, 2), 2, "Sheetwise 1x2 = 2");
eq(effectiveUpsForMode("wt", 2, 1, 2), 0, "Work-and-Turn 1x2 = 0 (cannot pair top/bottom by side-flip)");
eq(effectiveUpsForMode("wtumble", 2, 1, 2), 2, "Work-and-Tumble 1x2 = 2 (pairs top/bottom)");

// 2 cols x 1 row is VALID in Work-and-Turn, IMPOSSIBLE in Work-and-Tumble!
eq(effectiveUpsForMode("wt", 2, 2, 1), 2, "Work-and-Turn 2x1 = 2");
eq(effectiveUpsForMode("wtumble", 2, 2, 1), 0, "Work-and-Tumble 2x1 = 0 (cannot pair left/right by top-bottom tumble)");

// Odd middle column vs odd middle row
eq(effectiveUpsForMode("wt", 6, 3, 2), 4, "Work-and-Turn 3x2 drops middle column → 4");
eq(effectiveUpsForMode("wtumble", 6, 3, 2), 6, "Work-and-Tumble 3x2 keeps all 6 (2 even rows)");
eq(effectiveUpsForMode("wtumble", 6, 2, 3), 4, "Work-and-Tumble 2x3 drops middle row → 4");
eq(effectiveUpsForMode("wt", 6, 2, 3), 6, "Work-and-Turn 2x3 keeps all 6 (2 even cols)");

// 2. Double gripper allowance for Work-and-Tumble (2-Gripper)
eq(gripperCountForMode("b2b"), 1, "Sheetwise uses 1 gripper");
eq(gripperCountForMode("wt"), 1, "Work-and-Turn uses 1 gripper");
eq(gripperCountForMode("wtumble"), 2, "Work-and-Tumble uses 2 grippers");

// Sheet 14x22 with 0.5" gripper: 1 gripper usable H = 21.5; 2 grippers usable H = 21.0
// Product 13.5 x 10.6 fits 1x2 with 1 gripper (21.2 <= 21.5), DOES NOT fit 1x2 with 2 grippers (21.2 > 21.0)!
const oneG = fitOnPiece({ pieceW: 14, pieceH: 22, prodW: 13.5, prodH: 10.6, gripper: 0.5, gripperEdges: 1, margin: 0, gap: 0 }, "straight");
const twoG = fitOnPiece({ pieceW: 14, pieceH: 22, prodW: 13.5, prodH: 10.6, gripper: 0.5, gripperEdges: 2, margin: 0, gap: 0 }, "straight");
eq(oneG.rows, 2, "1 gripper fits 2 rows of 10.6 in 22");
eq(twoG.rows, 1, "2 grippers (1\" total) only fits 1 row of 10.6 in 22");

// Product 13.5 x 10.5 fits 1x2 with 2 grippers (21.0 <= 21.0)!
const twoGOk = fitOnPiece({ pieceW: 14, pieceH: 22, prodW: 13.5, prodH: 10.5, gripper: 0.5, gripperEdges: 2, margin: 0, gap: 0 }, "straight");
eq(twoGOk.rows, 2, "2 grippers fits 2 rows of 10.5 in 22");

// 3. Plate & impression math: Sheetwise vs Work-and-Turn vs Work-and-Tumble
const sB2b = calcSides({ mode: "b2b", front: 4, back: 4, pressSheets: 500, upsPerPiece: 4, cols: 2, rows: 2 });
const sWt = calcSides({ mode: "wt", front: 4, back: 4, pressSheets: 500, upsPerPiece: 4, cols: 2, rows: 2 });
const sTmb = calcSides({ mode: "wtumble", front: 4, back: 4, pressSheets: 500, upsPerPiece: 4, cols: 2, rows: 2 });
eq(sB2b.plates, 8, "Sheetwise 4+4 = 8 plates");
eq(sWt.plates, 4, "Work-and-Turn 4+4 = 4 plates");
eq(sTmb.plates, 4, "Work-and-Tumble 4+4 = 4 plates");
eq(sTmb.perPlate, 1000, "Work-and-Tumble 500 sheets = 1000 per plate");
eq(sTmb.blocks, 1, "Work-and-Tumble 500 sheets = 1 thousand-block");
eq(sTmb.passes, 1000, "Work-and-Tumble 500 sheets = 1000 press passes");

// 4. Single Job segment: wide product 12 x 8.5 on 13 x 19 press sheet (only fits 1 col x 2 rows!)
// Work-and-Turn MUST fail (wtImpossible = true); Work-and-Tumble (2-Gripper) MUST succeed with 2 grippers!
const baseSeg = {
  ...newSegment("Wide voucher"),
  qty: "1000", prodW: "12", prodH: "8.5",
  sheetW: "13", sheetH: "19", sheetPrice: "10",
  machineW: "13", machineH: "19",
  gripper: "0.5", margin: "0", gap: "0",
  colorsFront: "4", colorsBack: "4", plateRate: "300", printRate: "300",
};
const rWt = computeSegment({ ...baseSeg, printMode: "wt" });
const rTmb = computeSegment({ ...baseSeg, printMode: "wtumble" });
const rSw = computeSegment({ ...baseSeg, printMode: "b2b" });
eq(rWt.wtImpossible, true, "12x8.5 on 13x19 cannot do Work-and-Turn (only 1 col fits)");
eq(rTmb.wtImpossible, false, "12x8.5 on 13x19 succeeds in Work-and-Tumble (1 col x 2 rows, 17 <= 18 usable H)");
eq(rTmb.effectiveUpsPerPiece, 2, "Work-and-Tumble yields 2 pcs/sheet");
eq(rTmb.sides?.plates, 4, "Work-and-Tumble uses 4 plates vs 8 for Sheetwise");
eq(rSw.sides?.plates, 8, "Sheetwise uses 8 plates");
eq(rSw.compare?.wt.possible, false, "compare shows Work-and-Turn N/A");
eq(rSw.compare?.wtumble.possible, true, "compare shows Work-and-Tumble possible");

// 5. Pairgrid & Manual Gang Work-and-Tumble (top/bottom mirror with double gripper)
const lay = twoSidedLayouts(13, 18, [{ id: "a", w: 12, h: 8.5 }], { a: 2 }, "wtumble", 0, false);
if (!lay) throw new Error("twoSidedLayouts wtumble should place 12x8.5 2-up top/bottom");
eq(lay.front.placed.length, 2, "wtumble places 2 cells");
eq(lay.front.placed[0].side, "A", "top cell is A");
eq(lay.front.placed[1].side, "B", "bottom cell is B");
eq(lay.front.placed[1].tumbled, true, "bottom cell B is rotated 180 deg");
eq(lay.front.placed[0].y + lay.front.placed[0].h <= lay.front.placed[1].y + 1e-6, true, "no vertical overlap");

const mg = computeGang({
  ...emptyGang(),
  sheetW: "13", sheetH: "19", machineW: "13", machineH: "19",
  gripper: "0.5", margin: "0", gap: "0", paperPrice: "10",
  plateRate: "300", printRate: "300", mode: "wtumble", front: "4", back: "4",
  items: [{ id: "v", name: "Voucher", size: "", w: "12", h: "8.5", need: "1000", ups: "", rotate: true }],
});
eq(mg.area.h, 18, "Manual gang wtumble deducts 2x gripper (19 - 1 = 18)");
eq(mg.sides?.plates, 4, "Manual gang wtumble uses 4 plates");
eq(mg.layout?.missing, 0, "Manual gang wtumble places all cells");

// 6. Auto Gang: automatically chooses Work-and-Tumble (4 plates) over Sheetwise (8 plates) when Work-and-Turn doesn't fit,
//    AND keeps full piece dimensions when margin > 0!
//    12.2 x 8.5 on 13 x 19 with 0.5" gripper & 0.25" margin:
//    - landscape (19 x 13): usableH = 13 - 0.5 - 0.5 = 12.0 < 12.2 → does not fit Work-and-Turn
//    - portrait (13 x 19): usableW = 12.5 (1 col), usableH with 2 grippers = 17.5 (2 rows of 8.5) → Work-and-Tumble fits!
const machines = [{ id: "gto", name: "GTO", w: 13, h: 19, plateRate: "300", printRate: "300", enabled: true }];
const autoState: AutoState = {
  name: "", customer: "", sheetW: "13", sheetH: "19", paperPrice: "10", gripper: "0.5", margin: "0.25", spare: "0",
  items: [{ id: "v", name: "Voucher", size: "", w: "12.2", h: "8.5", qty: "1000", colors: "4", back: "4", sides: "2" }],
};
const aps = autoPlans(autoState, machines);
eq(aps.length > 0, true, "Auto gang finds plan");
eq(aps[0].groups[0].mode, "wtumble", "Auto gang picks Work-and-Tumble when Work-and-Turn cannot fit and Sheetwise costs more");
eq(aps[0].groups[0].plates, 4, "Auto gang Work-and-Tumble uses 4 plates");
eq(aps[0].groups[0].pieceW, 13, "Auto gang preserves full pieceW even with margin");
eq(aps[0].groups[0].pieceH, 19, "Auto gang preserves full pieceH even with margin and double gripper");

// costGroupFixed works across all cuts (not just first cut)
const fixedG = costGroupFixed(aps[0].groups[0].jobs, machines[0], autoState, { v: 2 }, "wtumble");
eq(!!fixedG && fixedG.mode === "wtumble", true, "costGroupFixed supports wtumble");

console.log("twoSidedMethods ok");