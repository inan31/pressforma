// Run with bun run src/lib/gang/__tests__/jobphase2.test.ts
import { emptyGang } from "../compute";
import { computeSegment, newSegment, normalizeSegment } from "@/lib/press/segment";
import { quotationLinesFromGang } from "@/lib/quotation/fromJob";
const g = emptyGang();
Object.assign(g, { sheetW: "11.5", sheetH: "18", plateRate: "150", printRate: "250", front: "4", sheetPrice: "10" });
g.items = [["a", "4", "2"], ["b", "4", "2"], ["c", "2", "4"], ["d", "5", "3"]].map(([id, w, h]) => ({ id, name: id, size: "", w, h, need: "100", ups: "", rotate: true }));
const seg = { ...newSegment("", undefined, "gang"), gang: g };
const r = computeSegment(seg);
// save → load round trip keeps the same price
const back = normalizeSegment(JSON.parse(JSON.stringify(seg)));
if (computeSegment(back).cost?.grandTotal !== r.cost?.grandTotal) throw new Error("round trip");
if (!r.cost?.steps.length) throw new Error("no PDF price rows");
// one quotation line per job, adding up to the gang total
const lines = quotationLinesFromGang(r.gang!);
if (lines.length !== 4) throw new Error(`lines ${lines.length}`);
const sum = lines.reduce((a, l) => a + l.qty * l.unitPrice, 0);
if (Math.abs(sum - r.gang!.cost.total) > 2) throw new Error(`sum ${sum} vs ${r.gang!.cost.total}`);
console.log("phase 2 ok", r.gang!.cost.total, sum);
