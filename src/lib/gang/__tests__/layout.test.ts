// Run with bun run src/lib/gang/__tests__/layout.test.ts
import { computeGang, emptyGang, itemSize, pack, type GangItem } from "../compute";
import { twoSidedLayouts } from "../pairgrid";
import { autoPlans, emptyAuto, normalizeAutoState, orderNeed, parseOrderText } from "../autoplan";

const assert = {
  equal(actual: unknown, expected: unknown, message = "values differ") { if (actual !== expected) throw new Error(`${message}: ${actual} !== ${expected}`); },
  ok(value: unknown, message = "assertion failed") { if (!value) throw new Error(message); },
  deepEqual(actual: unknown, expected: unknown, message = "values differ") { if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(message); },
};

for (const [sw, sh] of [[12, 18], [13, 19], [23, 36]]) {
  const s = emptyGang();
  Object.assign(s, { sheetW: String(sw), sheetH: String(sh), machineW: "13", machineH: "19", runs: "1000" });
  s.items = Array.from({ length: 4 }, (_, i) => ({ id: String(i), name: `job ${i}`, size: "", w: "5.5", h: "8.5", need: "1000", ups: "1", rotate: true }));
  for (const mode of ["single", "b2b"] as const) {
    s.mode = mode;
    const r = computeGang(s);
    assert.equal(r.layout?.placed.length, 4, `${sw}×${sh} ${mode}`);
    assert.equal(r.layout?.missing, 0);
    assert.ok(r.layout?.placed.every((p) => p.w === 5.5 && p.h === 8.5));
  }
  s.mode = "wt";
  s.items = [{ ...s.items[0], ups: "4" }];
  const wt = computeGang(s);
  assert.equal(wt.layout?.placed.length, 4);
  assert.equal(wt.backLayout?.placed.length, 4);
  assert.equal(wt.layout?.missing, 0);
}

const gap = pack(12, 18, Array.from({ length: 4 }, (_, i) => ({ itemId: String(i), w: 5.5, h: 8.5, rotate: true })), 1.1, true);
assert.ok(gap.missing > 0, "gaps beyond the available inch really consume paper");
const paired = twoSidedLayouts(12, 18, [{ id: "a", w: 5.5, h: 8.5 }], { a: 4 }, "b2b", 1.1);
assert.equal(paired, null, "two-sided printing must also respect gaps");

const saved: GangItem = { id: "saved", name: "old", size: "A4", w: "5.5", h: "8.5", need: "1000", ups: "1", rotate: true };
assert.deepEqual(itemSize(saved), { w: 8.5, h: 11.25 }, "legacy presets remain readable");
const auto = emptyAuto();
Object.assign(auto, { sheetW: "12", sheetH: "18", gripper: "0", items: [{ id: "a", name: "test", size: "", w: "5.5", h: "8.5", books: "", pages: "", qty: "4000", colors: "1", back: "", sides: "1" }] });
const machines = [{ id: "gto", name: "GTO", w: 13, h: 19, enabled: true, plateRate: "150", printRate: "200", minImp: "1000" }];
assert.equal(autoPlans(auto, machines)[0]?.groups[0]?.layout.placed.length, 4, "auto planner uses the full four-up grid");
const legacy = { ...auto, items: [{ ...auto.items[0], books: "10", pages: "1000", qty: "25" }] };
const converted = normalizeAutoState(legacy);
assert.equal(converted.items[0].qty, "10000", "legacy save uses book × pages, not stale qty");
assert.equal(orderNeed(converted.items[0]), 10000);
assert.equal(autoPlans(converted, machines)[0]?.groups[0]?.jobs[0]?.need, 10000);
assert.equal(normalizeAutoState(converted).items[0].qty, "10000", "conversion is repeatable");
const incomplete = normalizeAutoState({ ...auto, items: [{ ...auto.items[0], books: "10", pages: "", qty: "25" }] });
assert.equal(incomplete.items[0].qty, "", "incomplete old book count must not turn into stale copies");
assert.equal(orderNeed({ ...converted.items[0], qty: "500" }), 500, "editing total pieces controls the order");
assert.equal(parseOrderText("1. Memo\nSize: A4\nQuantity: 10 Books\nPages: 1,000 Pages / Book")[0]?.qty, "10000");
assert.equal(parseOrderText("1. Memo\nSize: A4\nQuantity: 2000")[0]?.qty, "2000");
assert.equal(parseOrderText("1. Memo\nSize: A4\nQuantity: 10 Books")[0]?.qty, "");

const cut = emptyGang();
Object.assign(cut, { sheetW: "23", sheetH: "36", machineW: "13", machineH: "19", runs: "1000", spare: "50", parts: "99" });
cut.items = [{ id: "cut", name: "cut", size: "", w: "5.5", h: "8.5", need: "4000", ups: "4", rotate: true }];
const cutResult = computeGang(cut);
assert.equal(cutResult.press.parts, 4, "23×36 is cut into four 11.5×18 press sheets");
assert.equal(cutResult.press.cutsX * cutResult.press.cutsY, 4);
assert.equal(cutResult.requiredFullSheets, 250);
assert.equal(cutResult.fullSheets, 300, "spoilage is added after required sheets");
console.log("Gang orientation and paired-layout cases passed");
// ── Shop printing rule: per plate per 1000, below 1000 = full 1000 (GTO 1 colour = ৳250) ──
{
  const { calcSides, printBlocks, printCharge } = await import("@/lib/press/sides");
  const cases: [number, number, number][] = [[500, 1, 250], [1000, 1, 250], [2000, 1, 500], [500, 4, 1000], [1000, 4, 1000], [1001, 1, 500]];
  for (const [sheets, colors, expected] of cases) {
    const sd = calcSides({ mode: "single", front: colors, back: 0, pressSheets: sheets, upsPerPiece: 1 });
    assert.equal(sd.impressions * 250, expected, `${sheets} sheets ${colors} colour`);
    assert.equal(printCharge(colors, printBlocks(sheets), 250), expected, `helper ${sheets}×${colors}`);
  }
  // back-to-back 500 sheets 4+4: 8 plates × 1 thousand; work-and-turn: 4 plates × 1 thousand
  assert.equal(calcSides({ mode: "b2b", front: 4, back: 4, pressSheets: 500, upsPerPiece: 2 }).impressions, 8);
  assert.equal(calcSides({ mode: "wt", front: 4, back: 4, pressSheets: 500, upsPerPiece: 2 }).impressions, 4);

  // Manual gang: only plate count typed (no colours) must still bill per 1000.
  const g = emptyGang();
  Object.assign(g, { sheetW: "13", sheetH: "19", runs: "2000", plates: "1", printRate: "250", printCount: "1" });
  g.items = [{ id: "p", name: "p", size: "", w: "5", h: "8", need: "", ups: "1", rotate: true }];
  const gr = computeGang(g);
  assert.equal(gr.cost.printing, 500, "manual gang 2000 sheets × 1 plate = ৳500 (old printCount ignored)");
  const g4 = { ...g, runs: "500", plates: "", front: "4" };
  assert.equal(computeGang(g4).cost.printing, 1000, "manual gang 500 sheets 4 colour = ৳1000");
}
console.log("print-rule tests passed");
