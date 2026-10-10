// Run with: bun run src/lib/press/__tests__/fold.test.ts
import { foldLayout } from "../fold";

const same = (actual: unknown, expected: unknown) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
};

same(foldLayout("bifold", 8).outside, ["4 · Back cover", "1 · Front cover"]);
same(foldLayout("bifold", 8).inside, ["2 · Inside left", "3 · Inside right"]);
same(foldLayout("fourfold8", 16).outside, ["6", "7", "8", "1"]);
same(foldLayout("fourfold8", 16).inside, ["2", "3", "4", "5"]);
same(foldLayout("fourfold8", 16, "roll", 0.12).widths, [3.91, 4.03, 4.03, 4.03]);
console.log("pass");