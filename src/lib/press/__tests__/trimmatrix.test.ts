// Run with: bun run src/lib/press/__tests__/trimmatrix.test.ts
// Trim-to-machine across every machine × common sheet, for Magazine, Job and Gang.
import { pieces } from "../../magazine/forma";
import { splitOptions } from "../engine";
import { pressPiece } from "../../gang/compute";

const machines = [[13, 19], [18, 23], [23, 36], [19, 25.5], [20, 28]];
const sheets = [[22, 28], [23, 36], [20, 30], [25, 36], [25, 38], [18, 23]];
let bad = 0;
const fail = (m: string) => { bad++; console.log("FAIL", m); };
const inM = (w: number, h: number, M: number[]) => (w <= M[0] + 0.01 && h <= M[1] + 0.01) || (h <= M[0] + 0.01 && w <= M[1] + 0.01);

for (const M of machines) for (const S of sheets) {
  const tag = `${S.join("x")} on ${M.join("x")}`;
  // Magazine: every piece must go into the machine; trimmed piece never bigger than the raw cut
  for (const p of pieces({ pages: 16, pageW: 5, pageH: 7, copies: 100, sheetW: S[0], sheetH: S[1], sheetPrice: 5, machineW: M[0], machineH: M[1], front: 1, back: 1, plateRate: 1, printRate: 1, minImpr: 1000 })) {
    if (!inM(p.pieceW, p.pieceH, M)) fail(`mag piece ${p.pieceW}x${p.pieceH} ${tag}`);
    if (p.trimmed && (p.pieceW * p.pieceH > p.rawW! * p.rawH! + 0.01)) fail(`mag trim grew ${tag}`);
  }
  // Job: options all fit the machine and the sheet; a machine-size piece is always offered when sheet is bigger
  const o = splitOptions({ sheetW: S[0], sheetH: S[1], machineW: M[0], machineH: M[1], prodW: 4, prodH: 6, gripper: 0.4, margin: 0.1, gap: 0 });
  if (!o.length) fail(`job no option ${tag}`);
  for (const x of o) {
    if (!inM(x.pieceW, x.pieceH, M)) fail(`job piece ${tag}`);
    if (x.cutsX * x.pieceW > S[0] + 0.02 || x.cutsY * x.pieceH > S[1] + 0.02) fail(`job overflow ${tag}`);
  }
  // Gang: piece fits machine; exact cuts unchanged when possible
  const g = pressPiece(S[0], S[1], M[0], M[1]);
  if (g.fits && !inM(g.w, g.h, M)) fail(`gang piece ${tag}`);
  if (g.fits && g.w * g.h > g.rawW * g.rawH + 0.01) fail(`gang trim grew ${tag}`);
}
// Real case: 22×28 on MO 19×25.5 — gang used to cut 2 parts (22×14); still exact, not trimmed
const mo = pressPiece(22, 28, 19, 25.5);
if (mo.trimmed || mo.parts !== 2) fail(`MO gang ${JSON.stringify(mo)}`);
// Job: 22×28 on MO offers the full 19×25.5 press-size piece with a trim note
const jo = splitOptions({ sheetW: 22, sheetH: 28, machineW: 19, machineH: 25.5, prodW: 9, prodH: 12, gripper: 0.4, margin: 0.1, gap: 0 });
if (!jo.some((x) => x.parts === 1 && x.pieceW === 19 && x.pieceH === 25.5)) fail("job MO press-size piece missing");
console.log(bad ? `${bad} failures` : "pass");
if (bad) throw new Error("trim matrix failed");
