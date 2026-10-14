import { repeatBook, computeBook, rankBookOptions } from "../compute";
const assert = { equal: (a: unknown, b: unknown) => { if (a !== b) throw new Error(`${String(a)} != ${String(b)}`); } };
const base: any = { pages: 32, bookW: 8.27, bookH: 11.69, copies: 10, duplex: true, mode: "color", colorPages: 0, inner: { w: 19, h: 25, one: 40, two: 60 }, bwOne: 2, bwTwo: 3, cover: null, bindingRate: 0, arrangement: "fold", packing: "repeat" };
const r = repeatBook(base);
assert.equal(r.forms.length, 8); // 32 pages fold duplex = 8 forms of 4 pages
assert.equal(r.forms[0].pagesText, "1-2-31-32");
assert.equal(r.fit.ups, 2); assert.equal(r.perForm, 5); assert.equal(r.sheets, 40);
assert.equal(computeBook(base).inner, 40 * 60);
const c = computeBook({ ...base, crease: { on: true, cost: 5, per: "copy" } }), j = computeBook({ ...base, crease: { on: true, cost: 50, per: "job" } });
assert.equal(c.crease, 50); assert.equal(j.crease, 50);
assert.equal(computeBook({ ...base, packing: undefined }).rep, null); // legacy stays sequential
const opts = rankBookOptions(base, [{ id: "a", name: "A", kind: "offset", w: 19, h: 25, one: 40, two: 60 }, { id: "b", name: "B", kind: "offset", w: 19, h: 25, one: 30, two: 45 }]);
assert.equal(opts[0].paper.id, "b");
console.log("laser repeat tests passed");
