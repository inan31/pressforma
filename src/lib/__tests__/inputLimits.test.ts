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
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
ok(limitForLabel("মোট পৃষ্ঠা") === 10000 && exceeds("10001", 10000), "pages max 10,000");
ok(limitForLabel("ফুল কাগজের চওড়া") === 999 && limitForLabel("মেশিনে কাগজ ঢোকার সর্বনিম্ন প্রস্থ") === 999, "sizes max 999");
ok(limitForLabel("কপি") === 10000000 && !exceeds("10000000", 10000000), "copies max 1 crore");
console.log("limit rules ok");
