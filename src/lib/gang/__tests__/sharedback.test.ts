// "Same back for all" (সবার পেছন এক ডিজাইন): work-and-turn keeps odd cell counts because
// the right half of the plate is the one common back design. Old saves without the flag
// keep the even-cells rule.
import { twoSidedLayouts } from "@/lib/gang/pairgrid";
import { computeGang, type GangState } from "@/lib/gang/compute";
import { costGroupFixed, type Job } from "@/lib/gang/autoplan";
import type { Machine } from "@/lib/magazine/machines";

const job: Job = { id: "a", name: "A", w: 4, h: 4, need: 900, colors: 1, back: 1, sides: 2 };
const machine: Machine = { id: "x", name: "X", w: 13, h: 19, plateRate: "100", printRate: "500", enabled: true };
const ok = (v: unknown, m: string) => { if (!v) throw new Error(m); };
const eq = (v: unknown, w: unknown, m: string) => { if (v !== w) throw new Error(`${m}: expected ${w}, got ${v}`); };

eq(twoSidedLayouts(12, 18, [{ id: "a", w: 4, h: 4 }], { a: 3 }, "wt"), null, "odd ups rejected without shared back");
const L = twoSidedLayouts(12, 18, [{ id: "a", w: 4, h: 4 }], { a: 3 }, "wt", 0, true);
ok(L, "shared-back layout exists");
eq(L?.front.placed.length, 6, "shared-back cells"); // 3 A cells + 3 mirrored back cells

const old = computeGang(gangState(false));
eq(old.rows[0].ups, 4, "old saves keep even ups"); // 3 bumped to the next even number

const shared = computeGang(gangState(true));
eq(shared.rows[0].ups, 3, "shared back keeps odd ups");
ok(shared.backLayout, "shared back layout exists");
eq(shared.backLayout?.placed.length, 6, "shared back layout cells");

const s = { name: "", customer: "", items: [], sheetW: "13", sheetH: "19", paperPrice: "10", gripper: "0.5", spare: "", sharedBack: true };
const g = costGroupFixed([job], machine, s as never, { a: 3 }, "wt");
ok(g, "auto shared-back plan exists");
eq(g?.ups.a, 3, "auto plan keeps odd ups");
console.log("pass shared-back rules");

function gangState(sharedBack: boolean): GangState {
  return {
    name: "", customer: "", sheetW: "13", sheetH: "19", machineW: "13", machineH: "19",
    gripper: "0.5", margin: "0", gap: "0", runs: "", parts: "1", paperPrice: "10", spare: "",
    plates: "", plateRate: "100", printRate: "500", printCount: "", lines: [], alt: 0,
    mode: "wt", front: "1", back: "1", sharedBack,
    items: [{ id: "a", name: "A", size: "", w: "4", h: "4", need: "900", ups: "3", rotate: true }],
  };
}
