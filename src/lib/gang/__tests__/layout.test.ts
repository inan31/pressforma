// Run with bun run src/lib/gang/__tests__/layout.test.ts
import { computeGang, emptyGang, itemSize, pack, type GangItem } from "../compute";
import { twoSidedLayouts } from "../pairgrid";
import { autoPlans, emptyAuto } from "../autoplan";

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
console.log("Gang orientation and paired-layout cases passed");