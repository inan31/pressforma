import { toInStr, formatIn, parseBn, type Unit } from "../units";
const eq = (a: unknown, b: unknown) => { if (a !== b) throw new Error(`Expected ${b}, got ${a}`); };
// 23×36 inch paper shown in cm → mm → inch keeps its size.
for (const v of [23, 36]) {
  let stored = String(v);
  for (const u of ["cm", "mm", "in"] as Unit[]) stored = toInStr(parseBn(formatIn(parseFloat(stored), u)), u);
  eq(Math.round(parseFloat(stored) * 100) / 100, v);
}
eq(formatIn(23, "cm"), "58.42");
eq(formatIn(toIn22(), "in"), "8.66");
function toIn22() { return parseFloat(toInStr(22, "cm")); }
console.log("Unit round-trip rules passed");
