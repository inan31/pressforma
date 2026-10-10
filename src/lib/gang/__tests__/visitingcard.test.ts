// Run with: bun run src/lib/gang/__tests__/visitingcard.test.ts
// 6 visiting cards 3.5×2, 500 each, back-to-back, 22×28 on GTO 13×19 → designer gets 42 full sheets.
import { computeGang, emptyGang } from "../compute";
import { effectiveUpsForMode } from "../../press/sides";
const g: any = { ...emptyGang(), sheetW: "22", sheetH: "28", machineW: "13", machineH: "19", mode: "wt", front: "4", back: "4",
  items: Array.from({ length: 6 }, (_, i) => ({ size: "", id: "v" + i, name: "Visa " + (i + 1), w: "3.5", h: "2", need: "500" })) };
const r = computeGang(g);
if (r.requiredFullSheets !== 42 || r.runs !== 250 || r.press.parts !== 6) throw new Error(`expected 42/250/6, got ${r.requiredFullSheets}/${r.runs}/${r.press.parts}`);
// Work-and-turn: an odd middle column cannot pair, so 3×8 cells sell only 16.
if (effectiveUpsForMode("wt", 24, 3, 8) !== 16 || effectiveUpsForMode("wt", 24, 4, 6) !== 24) throw new Error("wt middle column");
console.log("visiting card case passed");
// Job: 22×48 on GTO, wt — odd-column cuts also get a turned option with even columns.
import { splitOptions } from "../../press/engine";
const jo = splitOptions({ sheetW: 22, sheetH: 48, machineW: 13, machineH: 19, prodW: 3.5, prodH: 2, gripper: 0.4, margin: 0.1, gap: 0 });
const bestWt = Math.max(...jo.map((x) => effectiveUpsForMode("wt", x.upsPerPiece, x.cols, x.rows) * x.parts));
if (bestWt < 126) throw new Error("wt turned option missing " + bestWt);
console.log("job wt orientation case passed");
