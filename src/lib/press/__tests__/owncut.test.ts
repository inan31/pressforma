import { describe, it, expect } from "vitest";
import { computeSegment, newSegment } from "@/lib/press/segment";

const base = () => { const s = newSegment(""); Object.assign(s, { prodW: "3.5", prodH: "2", qty: "1000", sheetW: "20", sheetH: "30", sheetPrice: "10", machineW: "13", machineH: "19", colorsFront: "4", gripper: "0.5", margin: "0", gap: "0" }); return s; };

describe("own cut size", () => {
  it("11x14 on 20x30 for GTO is used", () => {
    const r = computeSegment({ ...base(), cutW: "11", cutH: "14" });
    expect(r.customCut).toBe("ok");
    expect(r.picked?.parts).toBe(2);
    expect([r.picked?.pieceW, r.picked?.pieceH].sort()).toEqual([11, 14].sort());
  });
  it("too big for the machine falls back to the best cut", () => {
    const auto = computeSegment(base());
    const r = computeSegment({ ...base(), cutW: "15", cutH: "20" });
    expect(r.customCut).toBe("machine");
    expect(r.totalSheets).toBe(auto.totalSheets);
  });
});
