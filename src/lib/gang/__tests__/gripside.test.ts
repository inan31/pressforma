import { describe, expect, it } from "vitest";
import { autoPlans, emptyAuto, newOrderItem } from "../autoplan";

const machines = [
  { id: "gto", name: "GTO", w: 13, h: 19, enabled: true, plateRate: "150", printRate: "200" },
  { id: "demai", name: "ডিমাই", w: 18, h: 23, enabled: true, plateRate: "220", printRate: "300" },
  { id: "dd", name: "ডাবল ডিমাই", w: 23, h: 36, enabled: true, plateRate: "300", printRate: "400" },
] as never;

describe("auto gang gripper side", () => {
  it("9×7.5 leaflet ×5000, 4/4 on 23×36 ৳5: double demai fits 12, 417 sheets, cheapest", () => {
    const s = { ...emptyAuto(), paperPrice: "5", items: [{ ...newOrderItem(), name: "leaflet", size: "custom", w: "9", h: "7.5", qty: "5000", colors: "4", back: "4", sides: "2" as const }] };
    const best = autoPlans(s, machines)[0];
    const g = best.groups[0];
    expect(g.machine.id).toBe("dd");
    expect(g.fullSheets).toBe(417);
    expect(Math.round(g.total)).toBe(4885);
  });
});
