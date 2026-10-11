// "Same back for all" (সবার পেছন এক ডিজাইন): work-and-turn keeps odd cell counts because
// the right half of the plate is the one common back design. Old saves without the flag
// keep the even-cells rule.
import { describe, expect, it } from "vitest";
import { twoSidedLayouts } from "@/lib/gang/pairgrid";
import { computeGang, type GangState } from "@/lib/gang/compute";
import { costGroupFixed, type Job } from "@/lib/gang/autoplan";
import type { Machine } from "@/lib/magazine/machines";

const job: Job = { id: "a", name: "A", w: 4, h: 4, need: 900, colors: 1, back: 1, sides: 2 };
const machine: Machine = { id: "x", name: "X", w: 13, h: 19, plateRate: "100", printRate: "500", enabled: true };

describe("pairgrid shared back", () => {
  it("rejects odd ups without the flag, allows them with it", () => {
    expect(twoSidedLayouts(12, 18, [{ id: "a", w: 4, h: 4 }], { a: 3 }, "wt")).toBeNull();
    const L = twoSidedLayouts(12, 18, [{ id: "a", w: 4, h: 4 }], { a: 3 }, "wt", 0, true);
    expect(L).not.toBeNull();
    expect(L!.front.placed.length).toBe(6); // 3 A cells + 3 mirrored back cells
  });

  it("keeps even-ups rule for old saves (no flag)", () => {
    const r = computeGang(gangState(false));
    expect(r.rows[0].ups).toBe(4); // 3 bumped to the next even number
  });

  it("keeps odd ups with the shared-back flag and still lays out the sheet", () => {
    const r = computeGang(gangState(true));
    expect(r.rows[0].ups).toBe(3);
    expect(r.backLayout).not.toBeNull();
    expect(r.backLayout!.placed.length).toBe(6);
  });

  it("auto planner honours an odd hand-set cell count with the flag", () => {
    const s = { name: "", customer: "", items: [], sheetW: "13", sheetH: "19", paperPrice: "10", gripper: "0.5", spare: "", sharedBack: true };
    const g = costGroupFixed([job], machine, s as never, { a: 3 }, "wt");
    expect(g).not.toBeNull();
    expect(g!.ups.a).toBe(3);
  });
});

function gangState(sharedBack: boolean): GangState {
  return {
    name: "", customer: "", sheetW: "13", sheetH: "19", machineW: "13", machineH: "19",
    gripper: "0.5", margin: "0", gap: "0", runs: "", parts: "1", paperPrice: "10", spare: "",
    plates: "", plateRate: "100", printRate: "500", printCount: "", lines: [], alt: 0,
    mode: "wt", front: "1", back: "1", sharedBack,
    items: [{ id: "a", name: "A", size: "", w: "4", h: "4", need: "900", ups: "3", rotate: true }],
  };
}
