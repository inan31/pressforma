// Run with: bun run src/lib/gang/__tests__/parity.test.ts
// One product on one machine must give the same cutting plan on the Job page
// (splitOptions) and on the Gang page (pressPieces/computeGang).
import { splitOptions, cutCandidates } from "../../press/engine";
import { pressPieces, computeGang, type GangState } from "../compute";

let bad = 0;
const fail = (m: string) => { bad++; console.log("FAIL", m); };

// 1) Same candidate pieces on both pages (equal cuts + machine strips + min-feed rule).
const cases: [number, number, number, number][] = [
  [22, 28, 13, 19],   // visiting-card sheet on GTO
  [22, 28, 19, 25.5], // MO machine
  [23, 36, 23, 36],   // double demai, full sheet
  [25, 38, 18, 23],   // demai
];
for (const [sw, sh, mw, mh] of cases) {
  const g = pressPieces(sw, sh, mw, mh);
  const c = cutCandidates(sw, sh, mw, mh);
  if (g.length !== c.length) fail(`candidate count ${sw}x${sh} on ${mw}x${mh}: gang ${g.length} vs job ${c.length}`);
  for (let i = 0; i < Math.min(g.length, c.length); i++) {
    if (g[i].w !== c[i].w || g[i].h !== c[i].h || g[i].parts !== c[i].parts)
      fail(`candidate ${i} ${sw}x${sh} on ${mw}x${mh}: gang ${g[i].w}x${g[i].h} vs job ${c[i].w}x${c[i].h}`);
  }
  // Exact cuts must come before trimmed ones.
  const firstTrim = g.findIndex((p) => p.trimmed);
  if (firstTrim > -1 && g.slice(0, firstTrim).some((p) => p.trimmed)) fail(`trim order ${sw}x${sh}`);
}

// 2) Visiting card: 3.5×2, 500 pcs, 22×28 sheet, GTO 13×19 — Job's best option and
//    Gang's result must need the same full sheets.
const job = splitOptions({ sheetW: 22, sheetH: 28, machineW: 13, machineH: 19, prodW: 3.5, prodH: 2, gripper: 0.4, margin: 0.1, gap: 0 });
const jobBest = job[0];
const gangState: GangState = {
  name: "", customer: "", sheetW: "22", sheetH: "28", machineW: "13", machineH: "19",
  gripper: "0.4", margin: "0.1", gap: "0", runs: "", parts: "", paperPrice: "0", spare: "0",
  plates: "", plateRate: "0", printRate: "0", printCount: "", lines: [], alt: 0,
  items: [{ id: "a", name: "card", size: "", w: "3.5", h: "2", need: "500", ups: "", rotate: true }],
};
const g = computeGang(gangState);
const jobFull = Math.ceil(Math.ceil(500 / jobBest.upsPerPiece) / jobBest.parts);
if (g.requiredFullSheets !== jobFull)
  fail(`visiting card full sheets: job ${jobFull} (${jobBest.pieceW}x${jobBest.pieceH}, ${jobBest.upsPerPiece}/pc) vs gang ${g.requiredFullSheets}`);

// 3) Settings min feed applies to gang too: a sliver-only cut is dropped when min W/H set.
const withMin = pressPieces(22, 28, 13, 19, 8, 12);
if (withMin.some((p) => Math.min(p.w, p.h) < 8 - 0.01 || Math.max(p.w, p.h) < 12 - 0.01))
  fail("gang ignored settings min feed");

console.log(bad ? `${bad} failures` : "parity pass");
if (bad) throw new Error("parity failed");
