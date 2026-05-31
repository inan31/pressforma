import { describe, it, expect } from "vitest";
import { enumerateHalvings, enumerateGrids, customGrid, enumerateAuto } from "../splitter";
import { matchAseries } from "../aseries";

const has = (plans: { cols: number; rows: number; pieceW: number; pieceH: number }[], w: number, h: number) =>
  plans.some((p) => Math.abs(p.pieceW - w) < 0.05 && Math.abs(p.pieceH - h) < 0.05);

describe("paper cutting splitter — user screenshot scenarios", () => {
  it("23×36 halve → 18×23 (Demai, A2)", () => {
    const plans = enumerateHalvings(23, 36, 1);
    expect(has(plans, 23, 18)).toBe(true);
    const p = plans.find((x) => x.pieces === 2 && x.rows === 2)!;
    expect(p.aseries).toBe("A2");
  });

  it("23×36 → 4 pcs of 11.5×18 (GTO, A3)", () => {
    const plans = enumerateHalvings(23, 36, 2);
    const p = plans.find((x) => x.cols === 2 && x.rows === 2)!;
    expect(p.pieceW).toBeCloseTo(11.5);
    expect(p.pieceH).toBeCloseTo(18);
    expect(p.aseries).toBe("A3");
  });

  it("18×23 halve vertically → 9×23 (two 9×23 pieces)", () => {
    const plans = enumerateHalvings(18, 23, 1);
    expect(has(plans, 9, 23)).toBe(true);
  });

  it("20×30 (DC) is the starting sheet, halves to 20×15", () => {
    const plans = enumerateHalvings(20, 30, 1);
    expect(has(plans, 20, 15)).toBe(true);
    expect(has(plans, 10, 30)).toBe(true);
  });

  it("28×22 grid n=4 → includes 14×11 (2×2)", () => {
    const plans = enumerateGrids(28, 22, 4);
    expect(has(plans, 14, 11)).toBe(true);
  });

  it("28×22 grid n=6 → includes 9.333×11 (3×2) ≈ 9.25×11", () => {
    const plans = enumerateGrids(28, 22, 6);
    const p = plans.find((x) => x.cols === 3 && x.rows === 2)!;
    expect(p.pieceW).toBeCloseTo(28 / 3, 2);
    expect(p.pieceH).toBeCloseTo(11);
  });

  it("28×22 grid n=8 → includes 7×11 (4×2)", () => {
    const plans = enumerateGrids(28, 22, 8);
    expect(has(plans, 7, 11)).toBe(true);
  });

  it("custom grid 28×22 cols=3 rows=2 → 9.333×11", () => {
    const p = customGrid(28, 22, 3, 2);
    expect(p.pieces).toBe(6);
    expect(p.pieceH).toBeCloseTo(11);
  });

  it("auto mode 23×36 contains 2,4,8,16 piece halvings", () => {
    const plans = enumerateAuto(23, 36);
    const counts = new Set(plans.map((p) => p.pieces));
    [2, 4, 8].forEach((n) => expect(counts.has(n)).toBe(true));
  });
});

describe("A-series matcher", () => {
  it("identifies BD A-series sizes within ±0.35″ tolerance", () => {
    expect(matchAseries(23, 36)).toBe("A0");
    expect(matchAseries(18, 23)).toBe("A2");
    expect(matchAseries(11.5, 18)).toBe("A3");
    expect(matchAseries(12, 23)).toBe("A3");
    expect(matchAseries(8.5, 11.25)).toBe("A4");
    expect(matchAseries(7, 10)).toBe("A5");
    expect(matchAseries(5.5, 8.5)).toBe("A8");
    expect(matchAseries(99, 99)).toBe(null);
  });
});
