// Shop case: 7.5×10 (4 colour) + two 5.5×8.5 (1 colour), 2000 each, 23×36 → one GTO run on 11.5×18, 4 plates.
import { autoPlans } from "../autoplan";
const machines = [{ id: "gto", name: "GTO", w: 13, h: 19, plateRate: "800", printRate: "150", enabled: true }];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const s: any = { name: "", customer: "", sheetW: "23", sheetH: "36", paperPrice: "18", gripper: "0.4", spare: "0",
  items: [
    { id: "a", name: "A", size: "", w: "7.5", h: "10", qty: "2000", colors: "4", sides: "1" },
    { id: "b", name: "B", size: "", w: "5.5", h: "8.5", qty: "2000", colors: "1", sides: "1" },
    { id: "c", name: "C", size: "", w: "5.5", h: "8.5", qty: "2000", colors: "1", sides: "1" },
  ] };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ps = autoPlans(s, machines as any);
const p = ps[0];
console.log(ps.map((x) => `${x.groups.length} grp ${x.total.toFixed(0)}`).join(" | "));
if (!ps.some((x) => x.groups.length === 1) || !p || p.groups.length !== 1) { console.error("FAIL: expected one merged run"); process.exit(1); }
console.log("mix colour ok");

// Cash memo 5.5×8.5: 4 colour 200 + 1 colour 200 → one run, 4 plates (not 5).
const m3 = [{ id: "gto", name: "GTO", w: 13, h: 19, plateRate: "300", printRate: "300", enabled: true }];
const memo = (extra: Record<string, unknown> = {}, sides2 = false) => ({ sheetW: "23", sheetH: "36", paperPrice: "18", gripper: "0.4", spare: "0", items: [
  { id: "a", name: "4c", size: "", w: "5.5", h: "8.5", qty: "200", colors: "4", sides: sides2 ? "2" : "1", back: sides2 ? "4" : "" },
  { id: "b", name: "1c", size: "", w: "5.5", h: "8.5", qty: "200", colors: "1", sides: "1", ...extra }] });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const cm = autoPlans(memo() as any, m3 as any)[0];
if (cm.groups.length !== 1 || cm.groups[0].plates !== 4 || !cm.mergeNote?.merged) { console.error("FAIL: cash memo should be one run, 4 plates"); process.exit(1); }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sp = autoPlans(memo({ spot: true }) as any, m3 as any)[0];
if (sp.groups.length !== 2) { console.error("FAIL: special ink must not merge"); process.exit(1); }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const msAll = autoPlans(memo({}, true) as any, m3 as any), ms = msAll.find((p) => p.groups.length === 1) ?? msAll[0];
if (ms.groups.length !== 1 || ms.groups[0].mode !== "b2b") { console.error("FAIL: one-sided job should ride the two-sided sheet", ms.groups.length); process.exit(1); }
// Shop case: two 1-colour cash memos 5.5×8.5, 2000 each, one marked special ink → two separate runs.
const same = (a: boolean, b: boolean) => ({ sheetW: "23", sheetH: "36", paperPrice: "18", gripper: "0.4", spare: "0", items: [
  { id: "a", name: "m1", size: "", w: "5.5", h: "8.5", qty: "2000", colors: "1", sides: "1", spot: a },
  { id: "b", name: "m2", size: "", w: "5.5", h: "8.5", qty: "2000", colors: "1", sides: "1", spot: b }] });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
for (const [a, b] of [[false, true], [true, true]] as const) for (const p of autoPlans(same(a, b) as any, m3 as any)) if (p.groups.length !== 2) { console.error("FAIL: special ink shared a plate", a, b); process.exit(1); }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
if (autoPlans(same(false, false) as any, m3 as any)[0].groups.length !== 1) { console.error("FAIL: plain memos should share"); process.exit(1); }
console.log("cash memo / spot / mixed sides ok");
