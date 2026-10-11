// Run with: bun run src/lib/magazine/__tests__/imposition.test.ts
import { formaImposition, samePlateImposition } from "../imposition";

const eq = (a: unknown, b: unknown, message: string) => {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${message}: ${JSON.stringify(a)} !== ${JSON.stringify(b)}`);
};

const flatten = (size: number, style: "back-to-back" | "b2b-8" | "b2b-16" | "jury-8-8" | "jury-16-16" = "back-to-back", start = 1) => {
  const x = formaImposition(size, start, style);
  return [...x.front.flat(), ...x.back.flat()];
};

for (const size of [4, 8, 16]) {
  const cells = flatten(size);
  eq(cells.map((x) => x.page).sort((a, b) => a - b), Array.from({ length: size }, (_, i) => i + 1), `${size}-page forma uses every page exactly once`);
  eq(cells.every((x) => ["up", "down", "left", "right"].includes(x.head)), true, `${size}-page forma gives every page a head direction`);
}

eq(
  formaImposition(4),
  { front: [[{ page: 4, head: "down" }, { page: 1, head: "down" }]], back: [[{ page: 2, head: "up" }, { page: 3, head: "up" }]] },
  "4-page physical page pair",
);
eq(
  formaImposition(8).front.map((r) => r.map((x) => x.page)),
  [[6, 3], [2, 7]],
  "8-page supplied front reference",
);
eq(
  formaImposition(8).back.map((r) => r.map((x) => x.page)),
  [[5, 4], [8, 1]],
  "8-page supplied back reference",
);
eq(flatten(16, "jury-8-8").map((x) => x.page).sort((a, b) => a - b), Array.from({ length: 16 }, (_, i) => i + 1), "8+8 Juri uses all 16 pages once");
eq(flatten(32, "jury-16-16").map((x) => x.page).sort((a, b) => a - b), Array.from({ length: 32 }, (_, i) => i + 1), "16+16 Juri uses all 32 pages once");
eq(flatten(8, "back-to-back", 17).map((x) => x.page).sort((a, b) => a - b), Array.from({ length: 8 }, (_, i) => i + 17), "later forma page offset");

const b2b8 = samePlateImposition(8);
eq(b2b8.plate.map((r) => r.map((x) => x.page)), [[6, 3, 5, 4], [2, 7, 8, 1]], "8-page B2B uses one full 4x2 plate");
eq([b2b8.plate.length, b2b8.plate[0]?.length], [2, 4], "8-page B2B plate dimensions");
eq(b2b8.plate.flat().map((x) => x.page).sort((a, b) => a - b), Array.from({ length: 8 }, (_, i) => i + 1), "8-page B2B plate uses every page once");
eq(b2b8.turned.map((r) => r.map((x) => x.page)), [[4, 5, 3, 6], [1, 8, 7, 2]], "8-page B2B second pass turns the sheet side-to-side");

const b2b16 = samePlateImposition(16);
eq([b2b16.plate.length, b2b16.plate[0]?.length], [4, 4], "16-page B2B uses one full 4x4 plate");
eq(b2b16.plate.flat().map((x) => x.page).sort((a, b) => a - b), Array.from({ length: 16 }, (_, i) => i + 1), "16-page B2B plate uses every page once");
eq(b2b16.turned[0]?.map((x) => x.page), b2b16.plate[3]?.map((x) => x.page), "16-page B2B second pass turns the sheet end-to-end");

console.log("Magazine imposition cases passed");