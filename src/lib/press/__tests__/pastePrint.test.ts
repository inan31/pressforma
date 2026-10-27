import { describe, it, expect } from "vitest";
import { pasteRows, newSegment } from "../segment";
import { newPasteLayer } from "../pasting";

const base = () => ({ ...newSegment("x"), sheetW: "23", sheetH: "36", sheetPrice: "10", machineW: "18", machineH: "23", prodW: "8", prodH: "10", qty: "1000", colorsFront: "4", plateRate: "220", printRate: "320" } as any);
const sum = (rows: { id: string; amount: number }[], pre: string) => rows.filter(r => r.id.startsWith(pre)).reduce((a, r) => a + r.amount, 0);

describe("paste printed layers", () => {
  it("same-paper unprinted (legacy) adds only paper", () => {
    const s = { ...base(), paste: { on: true, rate: "", extras: [], layers: [{ ...newPasteLayer(), same: true, printed: true }] } };
    const r = pasteRows(s, 100);
    expect(r.map(x => x.id.slice(0, 3))).toEqual(["pl-"]);
    expect(r[0].amount).toBe(1000);
  });
  it("same design reuses plates: printing only", () => {
    const s = { ...base(), paste: { on: true, rate: "", extras: [], layers: [{ ...newPasteLayer(), same: true, printed: true, design: "same" }] } };
    const r = pasteRows(s, 100);
    expect(sum(r, "pp-")).toBe(0);
    expect(sum(r, "pr-")).toBeGreaterThan(0);
  });
  it("different design gets its own plates", () => {
    const s = { ...base(), paste: { on: true, rate: "", extras: [], layers: [{ ...newPasteLayer(), same: true, printed: true, design: "different", colors: "4" }] } };
    const r = pasteRows(s, 100);
    expect(sum(r, "pp-")).toBeGreaterThan(0);
    expect(sum(r, "pr-")).toBeGreaterThan(0);
  });
});
