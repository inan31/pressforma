// Run with: bun run src/lib/magazine/__tests__/pressextras.test.ts
// Spare sheets per forma, gripper/margin shrink the forma area, gap never affects a forma.
import { costLine, type MagInput } from "../forma";
import { compareDiary, emptyDiary } from "../../diary/compute";
const eq = (v: unknown, w: unknown, m: string) => { if (v !== w) throw new Error(`${m}: expected ${w}, got ${v}`); console.log("pass", m); };
const base: MagInput = { pages: 48, pageW: 5.5, pageH: 8.5, copies: 1000, sheetW: 23, sheetH: 36, sheetPrice: 5,
  machineW: 23, machineH: 36, front: 4, back: 4, plateRate: 300, printRate: 400, minImpr: 1000, formaStyle: "back-to-back" };
const a = costLine(base, 16, 3)!, b = costLine({ ...base, spare: 5 }, 16, 3)!;
eq(b.fullSheets - a.fullSheets, 15, "magazine: 3 formas × 5 spare = 15 sheets");
eq(Math.round((b.paper - a.paper) * 100) / 100, 75, "magazine: spare paper cost");
eq(costLine({ ...base, gap: 1 }, 16, 3)!.total, a.total, "magazine: gap ignored for forma");
// 4×2 pages of 5.5×8.5 = 22×17 on a 23×18 piece: exact; a 1" gripper no longer fits that piece
const tight: MagInput = { ...base, sheetW: 23, sheetH: 18, machineW: 23, machineH: 18 };
eq(!!costLine(tight, 16, 1), true, "fits without gripper");
eq(costLine({ ...tight, gripper: 3 }, 16, 1), null, "gripper stops a too-tight forma");
eq(costLine({ ...tight, gripper: 0.5 }, 16, 1) !== null, true, "small gripper still fits");

const ms = [{ id: "dd", name: "DD", w: 23, h: 36, plateRate: "300", printRate: "400", enabled: true }];
const d = { ...emptyDiary(), pageW: "8.5", pageH: "11", unit: "leaves", total: "72", copies: "200", binding: "forma",
  sheetW: "23", sheetH: "36", sheetPrice: "6.4", innerFront: "1", innerBack: "1" } as any;
const c0 = compareDiary(d, ms as any)[0], c1 = compareDiary({ ...d, spare: "5" }, ms as any)[0];
const forms = c0.inner!.lines.reduce((x, l) => x + ((l.wtForma ?? l.forma)?.count ?? 1), 0);
eq(c1.inner!.lines.reduce((x, l) => x + l.fullSheets, 0) - c0.inner!.lines.reduce((x, l) => x + l.fullSheets, 0), 5 * forms, "diary forma: spare per forma");
eq(compareDiary({ ...d, gap: "1" }, ms as any)[0].total, c0.total, "diary forma: gap ignored");
const loose = { ...d, binding: "loose" };
const l0 = compareDiary(loose, ms as any)[0], lg = compareDiary({ ...loose, gap: "1" }, ms as any)[0];
eq(lg.total > l0.total, true, "spiral/loose: gap reduces leaves per sheet");
eq(compareDiary({ ...loose, spare: "5" }, ms as any)[0].inner!.lines[0].fullSheets, l0.inner!.lines[0].fullSheets + 5, "loose: spare added");
console.log("pressextras pass");

// Calendar: cut leaves → gap + gripper work; spare added per printed sheet kind.
const cal = { ...emptyDiary(), pageW: "6", pageH: "9.5", copies: "1000", sheetW: "23", sheetH: "36", sheetPrice: "8", uniFront: "4", uniBack: "4",
  calendar: { kind: "desk", leaves: "7", sides: "both", top: "none", deskFormat: "two-month-7" } } as any;
const k0 = compareDiary(cal, ms as any)[0];
const kg = compareDiary({ ...cal, gap: "0.5", gripper: "0.5" }, ms as any)[0];
eq(kg.total >= k0.total, true, "calendar: gap/gripper never make it cheaper");
const ks = compareDiary({ ...cal, spare: "5" }, ms as any).find((c) => c.key === k0.key)!;
const sh = (c: any) => c.unique.lines.reduce((x: number, l: any) => x + l.fullSheets, 0);
const kinds = k0.unique!.lines.reduce((x, l) => x + ((l.wtForma ?? l.forma)?.count ?? 1), 0);
eq(sh(ks) - sh(k0), 5 * kinds, "calendar: spare per sheet kind");
const wall = { ...cal, pageW: "11", pageH: "17", calendar: { kind: "wall", leaves: "6", sides: "front", top: "none" } } as any;
const w0 = compareDiary(wall, ms as any)[0], wg = compareDiary({ ...wall, pageW: "11.5", pageH: "18", gap: "3" }, ms as any)[0];
const wn = compareDiary({ ...wall, pageW: "11.5", pageH: "18" }, ms as any)[0];
eq(!!w0 && !!wn, true, "wall calendar priced");
eq(!wg?.ok || wg.total > wn.total, true, "wall calendar: big gap costs more (fewer leaves per sheet)");
console.log("calendar pass");
// One-sided wall calendar printed as separate leaves: every leaf is its own plate run → spare per leaf.
const w1 = { ...cal, pageW: "11", pageH: "17", calendar: { kind: "wall", leaves: "6", sides: "one", top: "none" } } as any;
const a1 = compareDiary(w1, ms as any)[0], b1 = compareDiary({ ...w1, spare: "5" }, ms as any).find((c) => c.key === a1.key)!;
eq(sh(b1) - sh(a1), 30, "wall 6 one-sided: 6 leaves × 5 spare = 30 sheets");
