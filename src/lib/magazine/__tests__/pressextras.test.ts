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
eq(costLine({ ...tight, gripper: 1.5 }, 16, 1), null, "gripper stops a too-tight forma");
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
