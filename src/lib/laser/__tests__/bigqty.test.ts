import { computeSheets } from "../compute";
const ok = (c: boolean, m: string) => { if (!c) { console.error("FAIL", m); process.exit(1); } };
// Huge quantities: every item must be placed and priced (a 20,000-sheet loop cap used to drop item 1).
const r = computeSheets([
  { id: "a", name: "visi", w: "3.5", h: "2", qty: "500000", sides: "2" },
  { id: "b", name: "VASD", w: "3.58", h: "2", qty: "2000000", sides: "2" },
], { w: 13, h: 19, one: 10, two: 20 }, { margin: 0.2, gap: 0, wastePct: 0 }, "together");
const placed = (i: number) => r.forms!.reduce((a, f) => a + f.count * (f.items[i] || 0), 0);
ok(r.lines[0].cost > 0 && r.lines[1].cost > 0, "both items priced");
ok(placed(0) === 500000 && placed(1) === 2000000, `all placed ${placed(0)} ${placed(1)}`);
console.log("bigqty ok");
