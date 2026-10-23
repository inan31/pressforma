import { describe, expect, it } from "bun:test";
import { printQtyFor } from "../compareQty";

describe("comparison in real copies", () => {
  it("2000 prints = 1000 bags → 4000 bags needs 8000 prints", () => {
    expect(printQtyFor(4000, 2000, 1000)).toBe(8000);
  });
  it("your order row: 1000 copies = 2000 prints", () => {
    expect(printQtyFor(1000, 2000, 1000)).toBe(2000);
  });
  it("no per-copy count given → same quantity", () => {
    expect(printQtyFor(5000, 2000, 0)).toBe(5000);
  });
});
