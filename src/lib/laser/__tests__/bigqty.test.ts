import { test, expect } from "bun:test";
import { computeSheets } from "../compute";
test("huge quantities: every item gets sheets and cost", () => {
  const r = computeSheets([
    { id: "a", name: "visi", w: "3.5", h: "2", qty: "500000", sides: "2" },
    { id: "b", name: "VASD", w: "3.58", h: "2", qty: "2000000", sides: "2" },
  ], { w: 13, h: 19, one: 10, two: 20 }, { margin: 0.2, gap: 0, wastePct: 0 }, "together");
  expect(r.lines[0].cost).toBeGreaterThan(0);
  expect(r.lines[1].cost).toBeGreaterThan(0);
  const placed = (i: number) => r.forms!.reduce((a, f) => a + f.count * (f.items[i] || 0), 0);
  expect(placed(0)).toBeGreaterThanOrEqual(500000);
  expect(placed(1)).toBeGreaterThanOrEqual(2000000);
});
