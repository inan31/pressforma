// Run with: bun run src/lib/magazine/__tests__/auto-method.test.ts
import { magazinePlans, type MagInput } from "../forma";

const base: MagInput = {
  pages: 48, pageW: 5.5, pageH: 8.5, copies: 1000,
  sheetW: 23, sheetH: 36, sheetPrice: 10,
  machineW: 23, machineH: 36,
  front: 1, back: 1, plateRate: 300, printRate: 200, minImpr: 1000,
};

for (const pages of [40, 48, 56]) {
  const i = { ...base, pages };
  const auto = magazinePlans({ ...i, formaStyle: "auto" }).plan;
  if (!auto) throw new Error(`${pages}: auto must find a plan`);
  const covered = auto.lines.reduce((a, l) => a + l.size * l.count, 0);
  if (covered !== pages) throw new Error(`${pages}: every page once, got ${covered}`);
  for (const st of ["back-to-back", "b2b-8", "b2b-16", "jury-8-8", "jury-16-16"] as const) {
    const one = magazinePlans({ ...i, formaStyle: st }).plan;
    if (one && one.total < auto.total) throw new Error(`${pages}: auto ${auto.total} dearer than ${st} ${one.total}`);
  }
  if (auto.lines.some((l) => !l.style || l.style === "auto")) throw new Error(`${pages}: each line must carry its real method`);
}
console.log("Magazine auto method cases passed");
