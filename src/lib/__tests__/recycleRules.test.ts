import { describe, it, expect } from "bun:test";
import { canRestore, remainingDays, RETENTION_DAYS } from "../recycleRules";
describe("quotation retention", () => {
  const deleted = "2026-01-01T00:00:00Z";
  it("retains for exactly 30 days", () => {
    expect(RETENTION_DAYS).toBe(30);
    expect(canRestore(deleted, Date.parse("2026-01-30T23:59:59Z"))).toBe(true);
    expect(canRestore(deleted, Date.parse("2026-01-31T00:00:00Z"))).toBe(false);
  });
  it("shows remaining days without negative values", () => {
    expect(remainingDays(deleted, Date.parse(deleted))).toBe(30);
    expect(remainingDays(deleted, Date.parse("2026-02-01T00:00:00Z"))).toBe(0);
  });
});