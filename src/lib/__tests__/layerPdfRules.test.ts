import { describe, it, expect } from "bun:test";
import { computeSegment } from "@/lib/press/segment";
import { pickShopHeader } from "@/lib/shopHeader";
import { latinSafe } from "@/lib/quotation/pdfText";

describe("material with an empty layer", () => {
  it("still uses the sheet price: 556 sheets × 240", () => {
    const base: any = { id: "m", kind: "material", name: "FOAM", qty: "10000", prodW: "9", prodH: "12", sheetW: "32", sheetH: "72", sheetPrice: "240", gap: "", extras: [], charges: [],
      layers: [{ id: "l", name: "", packPrice: "", packQty: "", sheetPrice: "", count: "" }] };
    const c = computeSegment(base).cost!;
    expect(c.totalSheets).toBe(556);
    expect(c.paper).toBe(133440);
  });
});
describe("pdf header", () => {
  it("cash memo wins, then profile, then email", () => {
    expect(pickShopHeader({ name: "Rahim Press", address: "A", phone: "1" }, { company: "X" }, "e@x").name).toBe("Rahim Press");
    expect(pickShopHeader(null, { company: "X Press", phone: "2" }, "e@x").name).toBe("X Press");
    expect(pickShopHeader({ name: "PressForma" }, null, "e@x").name).toBe("e@x");
  });
  it("no broken symbols", () => {
    expect(latinSafe("1000 ÷ 20 = 50 → 50 ÷ 4 = 13")).toBe("1000 ÷ 20 = 50, 50 ÷ 4 = 13");
    expect(latinSafe("৳120 × 4")).toBe("Tk 120 × 4");
  });
});
