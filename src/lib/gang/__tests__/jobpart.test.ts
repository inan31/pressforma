// Run with bun run src/lib/gang/__tests__/jobpart.test.ts
import { computeGang, emptyGang } from "../compute";
import { computeSegment, newSegment, grandTotals } from "@/lib/press/segment";
const g = emptyGang();
Object.assign(g, { sheetW: "11.5", sheetH: "18", plateRate: "150", printRate: "250", front: "4", sheetPrice: "10" });
g.items = [["a", "4", "2"], ["b", "4", "2"], ["c", "2", "4"], ["d", "5", "3"]].map(([id, w, h]) => ({ id, name: id, size: "", w, h, need: "100", ups: "", rotate: true }));
const seg = { ...newSegment("", undefined, "gang"), gang: g };
const r = computeSegment(seg), direct = computeGang(g);
if (r.cost?.grandTotal !== direct.cost.total) throw new Error(`total ${r.cost?.grandTotal} != ${direct.cost.total}`);
if (r.cost?.cutPieces !== 25) throw new Error("runs");
if (grandTotals([seg], [r], 0).grandTotal !== direct.cost.total) throw new Error("grand");
console.log("job gang part matches gang engine", direct.cost.total);
