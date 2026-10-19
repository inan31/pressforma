// Fixed Auto Layout inputs used to record and compare exact results (golden test + speed check).
import type { AutoState, OrderItem } from "../autoplan";
import type { Machine } from "../../magazine/machines";

export const MACHINES: Machine[] = [
  { id: "gto", name: "GTO", w: 13, h: 19, plateRate: "300", printRate: "250", enabled: true },
  { id: "demai", name: "Demai", w: 18, h: 23, plateRate: "450", printRate: "350", enabled: true },
  { id: "dd", name: "DD", w: 23, h: 36, plateRate: "800", printRate: "600", enabled: true },
];
const SIZES = [["3.5", "2"], ["8.27", "11.69"], ["5.83", "8.27"], ["4", "6"], ["7", "10"], ["2.5", "3"], ["9", "12"], ["6", "4"], ["3", "3"], ["5", "7"]];
const QTY = ["500", "1000", "2000", "300", "1500", "800", "5000", "250", "1200", "3000"];
const item = (i: number, sides: "1" | "2", colors = "4"): OrderItem => ({ id: "i" + i, name: "Job " + i, size: "", w: SIZES[i][0], h: SIZES[i][1], qty: QTY[i], colors, back: sides === "2" ? colors : "", sides });
const base = (items: OrderItem[], extra: Partial<AutoState> = {}): AutoState => ({ name: "", customer: "", items, sheetW: "23", sheetH: "36", paperPrice: "18", gripper: "0.5", spare: "50", ...extra });

export const CASES: Record<string, AutoState> = {
  three_single: base([0, 1, 2].map((i) => item(i, "1"))),
  five_single: base([0, 1, 2, 3, 4].map((i) => item(i, "1"))),
  four_two_sided: base([0, 3, 5, 8].map((i) => item(i, "2"))),
  four_shared_back: base([0, 3, 5, 8].map((i) => item(i, "2")), { sharedBack: true }),
  six_mixed: base([0, 1, 2, 3, 4, 5].map((i) => item(i, i % 2 ? "2" : "1", i % 3 ? "4" : "1"))),
  eight_single: base([0, 1, 2, 3, 4, 5, 6, 7].map((i) => item(i, "1"))),
  gap_margin: base([0, 2, 5].map((i) => item(i, "1")), { gap: "0.125", margin: "0.25", sheetW: "20", sheetH: "30" }),
};
