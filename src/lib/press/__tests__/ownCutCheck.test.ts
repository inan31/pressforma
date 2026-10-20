import { expect, test } from "bun:test";
import { quickOwnCut } from "../ownCutCheck";

const M = [{ w: 13, h: 19, enabled: true }, { w: 18, h: 23, enabled: true }];
test("blank = no message", () => expect(quickOwnCut(0, 0, 20, 30, M)).toBeUndefined());
test("bigger than full sheet", () => expect(quickOwnCut(25, 31, 20, 30, M)).toBe("sheet"));
test("fits sheet but no machine", () => expect(quickOwnCut(19, 29, 20, 30, M)).toBe("machine"));
test("turned size still fits", () => expect(quickOwnCut(14, 11, 20, 30, M)).toBe("ok"));
