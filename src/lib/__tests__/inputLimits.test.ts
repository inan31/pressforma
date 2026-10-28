import { describe, it, expect } from "vitest";
import { clampInput, isOverLimit, MAX_INPUT } from "../inputLimits";
import { num } from "../press/segment";

describe("input limits", () => {
  it("caps at 1 crore", () => {
    expect(MAX_INPUT).toBe(10_000_000);
    expect(clampInput(1e12)).toBe(10_000_000);
    expect(clampInput(3_000_000)).toBe(3_000_000);
  });
  it("job parser clamps huge copies", () => expect(num("100000000000")).toBe(10_000_000));
  it("flags over-limit text", () => {
    expect(isOverLimit("10000001")).toBe(true);
    expect(isOverLimit("10000000")).toBe(false);
  });
});
