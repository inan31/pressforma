// Run with: bun run src/lib/magazine/__tests__/speed-golden.test.ts   (add RECORD=1 to save current results)
// Guards the speed work: magazine, notebook and calendar prices must stay exactly identical.
import { readFileSync, writeFileSync, existsSync } from "fs";
import { createHash } from "crypto";
import { magazinePlans, mixedPlans, onMachine, type MagInput } from "../forma";
import type { FormaStyle } from "../imposition";
import { compareDiary, emptyDiary, emptyInsert } from "../../diary/compute";

const FILE = new URL("./speed-golden.json", import.meta.url).pathname;
const MS = [
  { id: "gto", name: "GTO", w: 13, h: 19, plateRate: 250, printRate: 300 },
  { id: "demai", name: "Demai", w: 18, h: 23, plateRate: 300, printRate: 400 },
  { id: "dd", name: "Double Demai", w: 23, h: 36, plateRate: 500, printRate: 700 },
];
const DMS = MS.map((m) => ({ ...m, plateRate: String(m.plateRate), printRate: String(m.printRate), enabled: true }));
const out: Record<string, string> = {};
// Each case is stored as a fingerprint of its full result (random segment ids ignored), so any changed taka, plate or layout fails.
const h = (v: unknown) => createHash("sha256").update(JSON.stringify(v, (k, x) => (k === "id" ? undefined : x))).digest("hex");
const t0 = performance.now();

const styles: (FormaStyle | undefined)[] = [undefined, "auto", "back-to-back", "b2b-8", "b2b-16", "jury-8-8"];
const pages = [8, 16, 24, 36, 64, 100, 164, 212, 300];
const pagesFor = (st: FormaStyle | undefined) => (st === "auto" || st === undefined ? [...pages, 500] : pages);
for (const st of styles) for (const p of pagesFor(st)) for (const [pw, ph, cp, f, b, gr] of [[5.5, 8.5, 1000, 4, 4, 0], [8.5, 11, 300, 1, 1, 0.4], [4, 6, 2000, 2, 0, 0]] as const) {
  const base: MagInput = { pages: p, pageW: pw, pageH: ph, copies: cp, sheetW: 23, sheetH: 36, sheetPrice: 6, machineW: 0, machineH: 0,
    front: f, back: b, plateRate: 0, printRate: 0, minImpr: 1000, formaStyle: st, gripper: gr, margin: gr ? 0.2 : 0, spare: gr ? 20 : 0 };
  const key = `mag|${st}|${p}|${pw}x${ph}|${cp}`;
  out[key] = h({
    per: MS.map((m) => magazinePlans(onMachine(base, m))),
    chosen: magazinePlans(onMachine(base, MS[2]), "16×2 + 4×1"),
    legacy: magazinePlans({ ...onMachine(base, MS[1]), forma: 8 }),
    mixed: mixedPlans(base, MS),
  });
}

const nb = { ...emptyDiary(), pageW: "5.5", pageH: "8.5", copies: "1000", binding: "forma", innerOnly: true, unit: "pages", total: "100",
  sheetW: "23", sheetH: "36", sheetPrice: "6", innerFront: "1", innerBack: "1", designMode: "same" } as any;
const art = { ...emptyInsert(nb), name: "art", sheetPrice: "12", front: "4", back: "4", distinct: false, pages: "8" };
const cal = { ...emptyDiary(), pageW: "6", pageH: "9.5", copies: "1000", sheetW: "23", sheetH: "36", sheetPrice: "8", uniFront: "4", uniBack: "4" } as any;
const diaries: Record<string, unknown> = {
  nb100: nb, nb300u: { ...nb, total: "300", designMode: "unique" }, nbLoose: { ...nb, binding: "loose" }, nbIns: { ...nb, inserts: [art] },
  nbPair: { ...nb, designMode: "pair" }, nbCycle: { ...nb, designMode: "cycle", cycleCount: 3 },
  desk13: { ...cal, calendar: { kind: "desk", leaves: "13", sides: "both", top: "none", deskFormat: "single-month-13" } },
  desk7: { ...cal, copies: "500", calendar: { kind: "desk", leaves: "7", sides: "both", top: "none", deskFormat: "two-month-7" } },
  wall12: { ...cal, pageW: "15", pageH: "20", calendar: { kind: "wall", leaves: "12", sides: "one", top: "one" } },
};
for (const [k, d] of Object.entries(diaries)) out[`diary|${k}`] = h(compareDiary(d as any, DMS as any));

console.log("cases", Object.keys(out).length, Math.round(performance.now() - t0) + "ms");
if (process.env.RECORD || !existsSync(FILE)) { writeFileSync(FILE, JSON.stringify(out)); console.log("recorded"); }
else {
  const want = JSON.parse(readFileSync(FILE, "utf8"));
  const bad = Object.keys(want).filter((k) => want[k] !== out[k]);
  if (bad.length || Object.keys(want).length !== Object.keys(out).length) throw new Error("Price result changed: " + bad.slice(0, 5).join(", "));
  console.log("speed golden passed");
}
