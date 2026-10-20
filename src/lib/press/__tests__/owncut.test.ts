// Run with: bun run src/lib/press/__tests__/owncut.test.ts
import { computeSegment, newSegment } from "../segment";

let bad = 0;
const fail = (m: string) => { bad++; console.log("FAIL", m); };
const base = () => Object.assign(newSegment(""), { prodW: "3.5", prodH: "2", qty: "1000", sheetW: "20", sheetH: "30", sheetPrice: "10", machineW: "13", machineH: "19", colorsFront: "4", gripper: "0.5", margin: "0", gap: "0" });

const r = computeSegment({ ...base(), cutW: "11", cutH: "14" });
if (r.customCut !== "ok") fail("11x14 should be used, got " + r.customCut);
if (r.picked?.parts !== 2) fail("11x14 from 20x30 should be 2 parts, got " + r.picked?.parts);
const auto = computeSegment(base());
const big = computeSegment({ ...base(), cutW: "15", cutH: "20" });
if (big.customCut !== "machine") fail("15x20 should not fit GTO");
if (big.totalSheets !== auto.totalSheets) fail("fallback should equal best cut");
if (auto.customCut !== undefined) fail("blank own size must stay automatic");
console.log(bad ? `${bad} failed` : "owncut passed");
if (bad) process.exit(1);
