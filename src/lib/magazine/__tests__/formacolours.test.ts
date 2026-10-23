// Run with: bun run src/lib/magazine/__tests__/formacolours.test.ts
import { formaPlates } from "../imposition";
const eq = (a: number, b: number, m: string) => { if (a !== b) throw new Error(`${m}: ${a} !== ${b}`); };
eq(formaPlates(4, 1, "b2b-16"), 4, "same-plate B2B 4+1 = 4 plates");
eq(formaPlates(4, 1, "b2b-8"), 4, "same-plate B2B-8 4+1 = 4 plates");
eq(formaPlates(4, 1, "back-to-back"), 5, "ordinary 4+1 = 5 plates");
eq(formaPlates(1, 1, "back-to-back"), 2, "ordinary 1+1 = 2 plates");
eq(formaPlates(4, 1, "jury-8-8"), 5, "jury 4+1 = 5 plates");
console.log("formacolours ok");
