// Run with: bun run src/lib/gang/__tests__/sharedlines.test.ts
// Shared all-job cost lines: legacy {label, amount} lines keep the exact same total;
// universal box lines multiply filled boxes; both land in `others` and the grand total.
import { computeGang, type GangState } from "../compute";

let bad = 0;
const fail = (m: string) => { bad++; console.log("FAIL", m); };

const base: GangState = {
  name: "", customer: "", sheetW: "22", sheetH: "28", machineW: "13", machineH: "19",
  gripper: "0.4", margin: "0.1", gap: "0", runs: "", parts: "", paperPrice: "100", spare: "0",
  plates: "", plateRate: "200", printRate: "50", printCount: "", lines: [], alt: 0,
  items: [{ id: "a", name: "card", size: "", w: "3.5", h: "2", need: "500", ups: "", rotate: true }],
};

const noLines = computeGang(base);

// 1) Legacy line (only amount) — same total as before the universal box.
const legacy = computeGang({ ...base, lines: [{ id: "l1", label: "কাটিং", amount: "300" }] });
if (legacy.cost.others !== 300) fail(`legacy others ${legacy.cost.others}`);
if (legacy.cost.total !== noLines.cost.total + 300) fail(`legacy total ${legacy.cost.total} vs ${noLines.cost.total}+300`);

// 2) Universal box line: 2 × 150 = 300 must equal the legacy 300.
const box = computeGang({ ...base, lines: [{ id: "l2", label: "কাটিং", amount: "", f: ["2", "150", "", ""] }] });
if (box.cost.others !== 300) fail(`box others ${box.cost.others}`);
if (box.cost.total !== legacy.cost.total) fail(`box total ${box.cost.total} vs legacy ${legacy.cost.total}`);

// 3) Total-only box line (no multipliers) counts the typed total.
const totOnly = computeGang({ ...base, lines: [{ id: "l3", label: "কর", amount: "", f: ["", "", "", ""], total: "120" }] });
if (totOnly.cost.others !== 120) fail(`total-only others ${totOnly.cost.others}`);

// 4) Shared cost reaches every product's share (one product gets it all).
if (Math.abs(legacy.cost.shares[0].shared - (noLines.cost.shares[0].shared + 300)) > 0.01)
  fail(`share split ${legacy.cost.shares[0].shared}`);

console.log(bad ? `${bad} failures` : "shared-lines pass");
if (bad) throw new Error("shared lines failed");
