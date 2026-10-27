// Run with: bun run src/lib/press/__tests__/pastePrint.test.ts
// Pasted printed layers: same design reuses plates, different design gets its own, legacy same-paper stays paper-only.
import { pasteRows, newSegment, type SegmentState } from "../segment";
import { newPasteLayer, type PasteLayer } from "../pasting";

let bad = 0;
const check = (ok: boolean, m: string) => { if (!ok) { bad++; console.log("FAIL", m); } };
const seg = (layer: Partial<PasteLayer>): SegmentState => ({ ...newSegment("x"), sheetW: "23", sheetH: "36", sheetPrice: "10", machineW: "18", machineH: "23",
  prodW: "8", prodH: "10", qty: "1000", colorsFront: "4", plateRate: "220", printRate: "320",
  paste: { on: true, rate: "", extras: [], layers: [{ ...newPasteLayer(), same: true, ...layer }] } } as SegmentState);
const sum = (rows: { id: string; amount: number }[], pre: string) => rows.filter(r => r.id.startsWith(pre)).reduce((a, r) => a + r.amount, 0);

const legacy = pasteRows(seg({ printed: true }), 100);
check(legacy.length === 1 && legacy[0].amount === 1000, "legacy same-paper layer stays paper only (100 × 10)");
const same = pasteRows(seg({ printed: true, design: "same" }), 100);
check(sum(same, "pp-") === 0 && sum(same, "pr-") > 0, "same design: no new plates, printing charged");
const diff = pasteRows(seg({ printed: true, design: "different", colors: "4" }), 100);
check(sum(diff, "pp-") > 0 && sum(diff, "pr-") > 0, "different design: own plates and printing");
if (bad) process.exit(1);
console.log("paste printed layer rules passed");
