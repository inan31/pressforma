// Run with: bun run src/lib/press/__tests__/ownCutCheck.test.ts
import { quickOwnCut } from "../ownCutCheck";

const M = [{ w: 13, h: 19, enabled: true }, { w: 18, h: 23, enabled: true }];
const eq = (name: string, a: unknown, b: unknown) => { if (a !== b) { console.error("FAIL", name, a, b); process.exit(1); } console.log("ok", name); };
eq("blank = no message", quickOwnCut(0, 0, 20, 30, M), undefined);
eq("bigger than full sheet", quickOwnCut(25, 31, 20, 30, M), "sheet");
eq("fits sheet but no machine", quickOwnCut(19, 29, 20, 30, M), "machine");
eq("turned size still fits", quickOwnCut(14, 11, 20, 30, M), "ok");
