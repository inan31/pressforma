// Run with bun run src/lib/gang/__tests__/gripside.test.ts
import { autoPlans, emptyAuto, newOrderItem } from "../autoplan";

const machines = [
  { id: "gto", name: "GTO", w: 13, h: 19, enabled: true, plateRate: "150", printRate: "200" },
  { id: "demai", name: "ডিমাই", w: 18, h: 23, enabled: true, plateRate: "220", printRate: "300" },
  { id: "dd", name: "ডাবল ডিমাই", w: 23, h: 36, enabled: true, plateRate: "300", printRate: "400" },
] as never;
const eq = (a: unknown, b: unknown, m: string) => { if (a !== b) throw new Error(`${m}: ${a} !== ${b}`); };

// 9×7.5 leaflet ×5000, 4/4 on 23×36 at ৳5: double demai fits 12 → 417 sheets, ৳4,885, cheapest
const s = { ...emptyAuto(), sheetW: "23", sheetH: "36", paperPrice: "5", items: [{ ...newOrderItem(), name: "leaflet", size: "custom", w: "9", h: "7.5", qty: "5000", colors: "4", back: "4", sides: "2" as const }] };
const g = autoPlans(s, machines)[0].groups[0];
eq(g.machine.id, "dd", "cheapest machine");
eq(g.fullSheets, 417, "full sheets");
eq(Math.round(g.total), 4885, "total");
console.log("gripper-side test passed");
