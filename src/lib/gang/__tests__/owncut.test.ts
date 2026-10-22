// Own cut size 15×18 on a 23×36 sheet must be used (Demai), not silently replaced by GTO's normal cut.
import { autoPlans } from "../autoplan";
const machines = [
  { id: "gto", name: "GTO", w: 13, h: 19, plateRate: "300", printRate: "250", enabled: true },
  { id: "demai", name: "Demai", w: 18, h: 23, plateRate: "450", printRate: "350", enabled: true },
];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const s: any = { name: "", customer: "", sheetW: "23", sheetH: "36", paperPrice: "18", gripper: "0.4", spare: "50", cutW: "15", cutH: "18",
  items: [{ id: "a", name: "A", size: "", w: "5", h: "8", qty: "1000", colors: "4", sides: "1" }] };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const p = autoPlans(s, machines as any)[0];
const g = p?.groups[0];
if (!g || g.machine.id !== "demai" || !((g.pieceW === 15 && g.pieceH === 18) || (g.pieceW === 18 && g.pieceH === 15))) { console.error("FAIL", g?.machine.id, g?.pieceW, g?.pieceH); process.exit(1); }
console.log("own cut ok");
