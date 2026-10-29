// Run: bun ./src/lib/__tests__/inputLimits.test.ts
import { clampInput, isOverLimit, MAX_INPUT } from "../inputLimits";
import { num } from "../press/segment";
const eq = (a: unknown, b: unknown, m: string) => { if (a !== b) throw new Error(`${m}: ${a} !== ${b}`); };
eq(MAX_INPUT, 10_000_000, "cap is 1 crore");
eq(clampInput(1e12), 10_000_000, "huge clamps");
eq(clampInput(3_000_000), 3_000_000, "30 lakh kept");
eq(num("100000000000"), 10_000_000, "job parser clamps");
eq(isOverLimit("10000001"), true, "over flagged");
eq(isOverLimit("10000000"), false, "limit allowed");
console.log("input limits ok");

import { limitForLabel, exceeds } from "../inputLimits";
import { test as t2, expect as e2 } from "vitest";
t2("pages max 10,000", () => { e2(limitForLabel("মোট পৃষ্ঠা")).toBe(10000); e2(exceeds("10001", 10000)).toBe(true); });
t2("sizes max 999", () => { e2(limitForLabel("ফুল কাগজের চওড়া")).toBe(999); e2(limitForLabel("মেশিনে কাগজ ঢোকার সর্বনিম্ন প্রস্থ")).toBe(999); });
t2("copies max 1 crore", () => { e2(limitForLabel("কপি")).toBe(10000000); e2(exceeds("10000000", 10000000)).toBe(false); });
