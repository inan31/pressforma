import { describe, it, expect } from "vitest";
import { emptyGang, newItem } from "@/lib/gang/compute";
import { newSegment, computeSegment, normalizeSegment } from "@/lib/press/segment";
import { quotationLinesFromGang } from "@/lib/quotation/fromJob";

function sticker() {
  const s = newSegment("", undefined, "gang");
  const g = { ...emptyGang(), sheetW: "11.5", sheetH: "18", machineW: "11.5", machineH: "18", paperPrice: "10", plateRate: "300", printRate: "300", plates: "1" };
  g.items = [["A", 4, 2.5], ["B", 4, 2.5], ["C", 4, 2.5], ["D", 5.5, 3.5]].map(([n, w, h]) => ({ ...newItem(), name: String(n), w: String(w), h: String(h), qty: "100" }));
  return { ...s, gang: g };
}

describe("job gang part phase 2", () => {
  it("survives a save/load round trip with the same price", () => {
    const s = sticker();
    const back = normalizeSegment(JSON.parse(JSON.stringify(s)));
    expect(computeSegment(back).cost?.grandTotal).toBe(computeSegment(s).cost?.grandTotal);
    expect(computeSegment(s).cost?.steps.length).toBeGreaterThan(0);
  });
  it("quotation lines add up to the gang total", () => {
    const r = computeSegment(sticker()).gang!;
    const lines = quotationLinesFromGang(r);
    expect(lines.length).toBe(4);
    const sum = lines.reduce((a, l) => a + l.qty * l.unitPrice, 0);
    expect(Math.abs(sum - r.cost.total)).toBeLessThan(2);
  });
});
