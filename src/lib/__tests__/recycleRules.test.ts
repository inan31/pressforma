import { canRestore, remainingDays, RETENTION_DAYS } from "../recycleRules";
const same = (actual: unknown, expected: unknown) => {
  if (actual !== expected) throw new Error(`Expected ${expected}, got ${actual}`);
};
const deleted = "2026-01-01T00:00:00Z";
same(RETENTION_DAYS, 30);
same(canRestore(deleted, Date.parse("2026-01-30T23:59:59Z")), true);
same(canRestore(deleted, Date.parse("2026-01-31T00:00:00Z")), false);
same(remainingDays(deleted, Date.parse(deleted)), 30);
same(remainingDays(deleted, Date.parse("2026-02-01T00:00:00Z")), 0);
console.log("Retention boundary tests passed");