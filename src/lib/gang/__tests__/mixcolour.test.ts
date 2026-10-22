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
