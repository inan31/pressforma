// Run with: bun run src/lib/gang/__tests__/autoplan-golden.test.ts   (add RECORD=1 to save current results)
// Guards the Auto Layout engine: results must stay exactly identical to the recorded ones.
import { readFileSync, writeFileSync, existsSync } from "fs";
import { autoPlans, unfitJobs } from "../autoplan";
import { CASES, MACHINES } from "./autoplanCases";

const FILE = new URL("./autoplan-golden.json", import.meta.url).pathname;
const out: Record<string, unknown> = {};
for (const [name, s] of Object.entries(CASES)) {
  const t = performance.now();
  const r = { plans: autoPlans(s, MACHINES), gto: autoPlans(s, MACHINES, "gto"), unfit: unfitJobs(s, MACHINES) };
  console.log(name, Math.round(performance.now() - t) + "ms", "plans:", r.plans.length);
  out[name] = JSON.parse(JSON.stringify(r, (k, v) => (k === "mergeNote" ? undefined : v)));
}
if (process.env.RECORD || !existsSync(FILE)) { writeFileSync(FILE, JSON.stringify(out)); console.log("recorded"); }
else {
  const want = JSON.parse(readFileSync(FILE, "utf8"));
  for (const k of Object.keys(want)) if (JSON.stringify(want[k]) !== JSON.stringify(out[k])) throw new Error("Auto Layout result changed: " + k);
  console.log("autoplan golden passed");
}
