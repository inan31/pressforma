// Run with: bun run src/lib/digital/__tests__/compute.test.ts
import { computeDigital, parseLength, rollSqft, DEFAULT_WASTE } from "../compute";

const same = (actual: unknown, expected: unknown, msg = "") => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`${msg} expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
};
const noWaste = { startFt: 0, sideIn: 0, gapIn: 0, overlapIn: 1 };

// Whole roll: 3.25 × 164 ≈ 533 sq ft, × ৳7.20 ≈ 3837
same(Math.round(rollSqft({ widthFt: 3.25, lengthFt: 164 })), 533, "roll sqft");
same(Math.floor(rollSqft({ widthFt: 3.25, lengthFt: 164 }) * 7.2), 3837, "roll price");

// Units: feet, inches, ft+in, Bengali digits
same(parseLength("4", "ft"), 48);
same(parseLength("24", "in"), 24);
same(parseLength("3'6", "in"), 42);
same(parseLength("৩ ফুট ৬ ইঞ্চি", "in"), 42);
same(parseLength('24"', "ft"), 24);

// 4×10 ft banner = 40 sq ft billed
const banner = computeDigital([{ id: "b", name: "Banner", w: "4", h: "10", unit: "ft", qty: "1" }], { widthFt: 5.25, lengthFt: 164, buyRate: 7.2 }, 20, DEFAULT_WASTE);
same(banner.totalSqft, 40);
same(banner.sell, 800);
same(banner.items[0].panels, 1);

// 2×2 in stickers ×1000 on a 3 ft roll without waste: 18 across, 56 rows → 112 in
const st = computeDigital([{ id: "s", name: "S", w: "2", h: "2", unit: "in", qty: "1000" }], { widthFt: 3, lengthFt: 164, buyRate: 0 }, 0, noWaste);
same(st.items[0].across, 18);
same(st.items[0].lengthIn, 112);

// 10×15 ft banner on a 5.25 ft roll must be joined
const big = computeDigital([{ id: "x", name: "X", w: "10", h: "15", unit: "ft", qty: "1" }], { widthFt: 5.25, lengthFt: 164, buyRate: 0 }, 0, DEFAULT_WASTE);
same(big.joints, true);
same(big.items[0].panels > 1, true);

// Start waste of 1 ft is added to the used length
const w = computeDigital([{ id: "b", name: "B", w: "3", h: "5", unit: "ft", qty: "1" }], { widthFt: 3.25, lengthFt: 164, buyRate: 1 }, 1, { ...noWaste, startFt: 1 });
same(w.usedLengthIn, 72);
console.log("pass");

// Piece longer than the 164 ft roll: blocked until joining is allowed.
const longOne = { id: "L", name: "L", w: "3", h: "1000", unit: "ft" as const, qty: "1" };
const blocked = computeDigital([longOne], { widthFt: 5.25, lengthFt: 164, buyRate: 0 }, 0, DEFAULT_WASTE);
same(blocked.needsJoin, true, "1000 ft on 164 ft roll needs join");
same(blocked.items[0].fits, false, "layout off until allowed");
const joined = computeDigital([{ ...longOne, joinLong: true }], { widthFt: 5.25, lengthFt: 164, buyRate: 0 }, 0, DEFAULT_WASTE);
same(joined.needsJoin, false, "allowed");
same(joined.items[0].segs, 7, "1000 ft split into 7 pieces (163 ft max each)");
// Exactly fits: 163 ft piece + 1 ft start waste on a 164 ft roll needs no join.
same(computeDigital([{ ...longOne, h: "163" }], { widthFt: 5.25, lengthFt: 164, buyRate: 0 }, 0, DEFAULT_WASTE).needsJoin, false, "163 ft fits");
