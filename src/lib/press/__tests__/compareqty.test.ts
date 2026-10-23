// Run with: bun run src/lib/press/__tests__/compareqty.test.ts
import { printQtyFor } from "../compareQty";
const eq = (a: number, b: number, m: string) => { if (a !== b) throw new Error(`${m}: ${a} !== ${b}`); };
eq(printQtyFor(4000, 2000, 1000), 8000, "2000 prints = 1000 bags → 4000 bags = 8000 prints");
eq(printQtyFor(1000, 2000, 1000), 2000, "order row 1000 copies = 2000 prints");
eq(printQtyFor(5000, 2000, 0), 5000, "no copy count → same qty");
console.log("compareqty ok");
