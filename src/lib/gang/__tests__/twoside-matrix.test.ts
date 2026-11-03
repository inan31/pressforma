// Run with: bun run src/lib/gang/__tests__/twoside-matrix.test.ts
// Two-sided printing check for Auto Layout and the hand-arranged gang:
// back-to-back (ব্যাক টু ব্যাক) = separate front + back plates; work-and-turn (জুরি) = one plate set,
// sheet turned, each plate prints sheets × 2. Also: the "all prices" boxes add up to the printing part.
import { autoPlans, type AutoState } from "../autoplan";
import { computeGang, type GangState } from "../compute";
import { groupPriceRows, productShares } from "../autoSummary";
import { printBlocks } from "@/lib/press/sides";

let bad = 0;
const fail = (m: string) => { bad++; console.log("FAIL", m); };
const M = [{ id: "gto", name: "GTO", w: 13, h: 19, plateRate: "300", printRate: "300", enabled: true }];
const base = (items: AutoState["items"], extra: Partial<AutoState> = {}): AutoState => ({ name: "", customer: "", sheetW: "23", sheetH: "36", paperPrice: "10", gripper: "0.5", spare: "0", items, ...extra });
const it = (id: string, w: string, h: string, qty: string, colors: string, sides: "1" | "2", back = "", extras?: AutoState["items"][number]["extras"]) =>
  ({ id, name: id, size: "", w, h, qty, colors, sides, back, extras });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const plans = (s: AutoState) => autoPlans(s, M as any);

/** Every group's plate/print numbers must follow the one shared rule. */
function checkGroups(name: string, s: AutoState) {
  const ps = plans(s);
  if (!ps.length) { fail(`${name}: no plan`); return ps; }
  for (const p of ps) for (const g of p.groups) {
    const f = g.colors, b = g.back;
    const wantPlates = g.mode === "single" ? f : g.mode === "b2b" ? f + b : Math.max(f, b);
    const wantPasses = g.mode === "single" ? g.runs : g.runs * 2;
    const perPlate = g.mode === "wt" ? g.runs * 2 : g.runs;
    if (g.plates !== wantPlates) fail(`${name}: ${g.mode} plates ${g.plates} want ${wantPlates}`);
    if (g.passes !== wantPasses) fail(`${name}: ${g.mode} passes ${g.passes} want ${wantPasses}`);
    if (g.impressions !== wantPlates * printBlocks(perPlate, 1000)) fail(`${name}: ${g.mode} impressions ${g.impressions}`);
    if (Math.abs(g.total - (g.paper + g.plate + g.printing)) > 0.01) fail(`${name}: group total`);
    if (g.mode !== "single" && !g.backLayout) fail(`${name}: two-sided group has no back picture`);
  }
  return ps;
}

// 1) All two-sided, same colours (4/4) — both methods valid, the cheaper one wins, the other is shown.
const same = checkGroups("4/4", base([it("a", "5.5", "8.5", "1000", "4", "2", "4"), it("b", "5.5", "8.5", "1000", "4", "2", "4")]));
const g1 = same[0]?.groups[0];
if (g1 && !g1.alt) fail("4/4: other method should be shown for comparison");
if (g1 && g1.alt && g1.alt.mode === g1.mode) fail("4/4: alt must be the other method");

// 2) Front 4, back 1 — back-to-back = 5 plates, work-and-turn = 4 plates.
checkGroups("4/1", base([it("a", "5.5", "8.5", "1000", "4", "2", "1")]));

// 3) Odd cell count in work-and-turn rounds up to even (each cell carries A and B).
const odd = checkGroups("odd", base([it("a", "8.5", "11", "1500", "4", "2", "4")]));
for (const p of odd) for (const g of p.groups) if (g.mode === "wt" && g.ups.a % 2) fail("odd: work-and-turn needs even cells");

// 4) Shared back design.
checkGroups("shared back", base([it("a", "5.5", "8.5", "1000", "4", "2", "1"), it("b", "5.5", "8.5", "1000", "4", "2", "1")], { sharedBack: true }));

// 5) Shop case: two one-sided cash memos + a two-sided prescription pad.
const shop = base([
  it("CASH MEMO 1", "5.5", "8.5", "1000", "4", "1", "", [{ id: "x1", label: "BINDING", amount: "400" }]),
  it("CASH MEMO 2", "5.5", "8.5", "1000", "4", "1", "", [{ id: "x2", label: "", amount: "400" }]),
  it("PAD", "8.5", "11.25", "1000", "4", "2", "4", [{ id: "x3", label: "BINDING", amount: "800" }]),
]);
const sp = checkGroups("mixed sides", shop);
for (const p of sp) for (const g of p.groups) if (new Set(g.jobs.map((j) => j.sides)).size > 1 && g.mode !== "b2b") fail("mixed sides must be back-to-back");

// 6) "All prices" boxes: paper + plate + printing + each product's own cost = full printing part.
const own = (x: AutoState["items"][number]) => (x.extras ?? []).reduce((a, e) => a + Number(e.amount || 0), 0);
for (const lines of [0, 300]) {
  const p = sp[0];
  if (!p) break;
  const sum = p.groups.reduce((a, _, gi) => a + groupPriceRows(shop.items, p, gi, lines, own).total, 0);
  const want = p.total + 1600 + lines;
  if (Math.abs(sum - want) > 0.01) fail(`summary box total ${sum} want ${want}`);
  const rows = p.groups.flatMap((_, gi) => groupPriceRows(shop.items, p, gi, lines, own).rows);
  if (!rows.some((r) => r.label === "PAD — নিজের খরচ" && r.amount === 800)) fail("own cost row must carry the product name");
  if (lines > 0 && !rows.some((r) => r.label === "সব কাজের জন্য খরচ")) fail("all-job cost row missing");
  const per = [...productShares(shop.items, p, lines, own).values()].reduce((a, x) => a + x.total, 0);
  if (Math.abs(per - want) > 0.01) fail(`per-product total ${per} want ${want}`);
}

// 7) Two groups never count the all-job cost twice.
const two = base([it("big", "11", "17", "1000", "4", "1"), it("spot", "5.5", "8.5", "1000", "1", "1")]);
two.items[1].spot = true;
const tp = plans(two)[0];
if (tp && tp.groups.length === 2) {
  const per = [...productShares(two.items, tp, 500, () => 0).values()].reduce((a, x) => a + x.total, 0);
  if (Math.abs(per - (tp.total + 500)) > 0.01) fail(`two groups shared cost counted ${per - tp.total}`);
} else fail("two groups case did not give two groups");

// 8) Hand-arranged gang: same rule for both methods.
const mg = (mode: "b2b" | "wt"): GangState => ({
  name: "", customer: "", sheetW: "23", sheetH: "36", machineW: "13", machineH: "19", gripper: "0.5", margin: "0", gap: "0",
  runs: "", parts: "", paperPrice: "10", spare: "0", plates: "", plateRate: "300", printRate: "300", printCount: "", lines: [], alt: 0,
  mode, colors: "4", back: "1",
  items: [{ id: "a", name: "a", size: "", w: "5.5", h: "8.5", need: "1000", ups: "", rotate: true }],
} as unknown as GangState);
for (const mode of ["b2b", "wt"] as const) {
  const r = computeGang(mg(mode));
  const want = mode === "b2b" ? 5 : 4;
  if (r.sides?.plates !== want) fail(`manual ${mode} plates ${r.sides?.plates} want ${want}`);
  if (r.sides?.passes !== r.runs * 2) fail(`manual ${mode} passes`);
  if (!r.backLayout) fail(`manual ${mode} back picture missing`);
}

if (bad) { console.log(bad, "failed"); process.exit(1); }
console.log("two-side matrix ok");
