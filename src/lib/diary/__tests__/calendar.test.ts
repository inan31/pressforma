// Run with: bun run src/lib/diary/__tests__/calendar.test.ts
import { calendarApply, calendarCutText, calendarMethodLabel, calendarPrintBatches, calendarPressGuide, deskCalendarFormat, deskCalendarSides, deskSheetCount, compareDiary, compareDiaryRaw, pickedCard, diaryFacts, emptyDiary } from "../compute";
const eq = (v: unknown, w: unknown, m: string) => { if (v !== w) throw new Error(`${m}: expected ${w}, got ${v}`); console.log("pass", m); };
const ms = [{ id: "dd", name: "Double Demai", w: 23, h: 36, plateRate: "300", printRate: "400", enabled: true }];
const base = { ...emptyDiary(), pageW: "6", pageH: "9.5", copies: "1000", sheetW: "23", sheetH: "36", sheetPrice: "8", uniFront: "4", uniBack: "4" };

// Bangladesh 7-sheet desk calendar: each two-month design appears on both viewing sides.
const both = { ...base, calendar: { kind: "desk", leaves: "7", sides: "both", top: "none", deskFormat: "two-month-7" } } as any;
eq(diaryFacts(both).uniqueLeaves, 7, "7-sheet desk calendar = 7 physical sheets");
eq(diaryFacts(both).uniquePages, 14, "7-sheet desk calendar = 14 printed sides");
eq(deskCalendarSides(both.calendar).length, 14, "7-sheet desk order has 14 sides");
eq(deskCalendarSides(both.calendar).filter((x) => x.key === "pair-1").length, 2, "January-February design appears twice");
const deskCard = compareDiaryRaw(both, ms as any)[0];
const deskLines = deskCard.unique?.lines ?? [];
if (!deskLines.length) throw new Error("desk calendar needs a priced layout line");
const deskBatches = deskLines.flatMap((line) => calendarPrintBatches(both, line));
eq(deskBatches.length, deskLines.reduce((sum, line) => sum + (line.forma?.count ?? 6), 0), "desk list has one batch per priced sheet kind");
eq(deskBatches.reduce((sum, batch) => sum + batch.front.length + batch.back.length, 0), 14, "desk batches list all 14 printed sides once");

const thirteen = { ...base, calendar: { kind: "desk", leaves: "13", sides: "both", top: "none", deskFormat: "single-month-13" } } as any;
eq(diaryFacts(thirteen).uniqueLeaves, 13, "13-sheet desk calendar = 13 physical sheets");
eq(diaryFacts(thirteen).uniquePages, 26, "13-sheet desk calendar = 26 printed sides");
eq(deskCalendarSides(thirteen.calendar).filter((x) => x.key === "month-1").length, 2, "January appears twice");
eq(deskCalendarSides(thirteen.calendar)[0].key, "cover", "first side is cover");
eq(deskCalendarSides(thirteen.calendar)[25].key, "year", "last side is year overview");
eq(deskCalendarSides(thirteen.calendar)[23].key, "month-12", "sheet 12 back is December");
eq(deskCalendarSides(thirteen.calendar)[24].key, "month-12", "sheet 13 front is December");
eq(deskCalendarSides(thirteen.calendar)[25].key, "year", "sheet 13 back is next-year calendar");
eq(deskCalendarFormat({ kind: "desk", leaves: "6", sides: "both", top: "none" }), "months", "old 6-leaf desk save keeps month layout");

const backToBack = { ...thirteen, calendar: { ...thirteen.calendar, printMethod: "back-to-back" } } as any;
const juri = { ...thirteen, calendar: { ...thirteen.calendar, printMethod: "juri" } } as any;
const backToBackCard = compareDiaryRaw(backToBack, ms as any)[0];
const juriCard = compareDiaryRaw(juri, ms as any)[0];
eq(backToBackCard.unique!.lines.every((line) => line.plates % 4 === 0 && !!line.wtForma), true, "4+4 back-to-back uses 4-plate sets with front+back on one plate");
// 6x9.5, 13 sheets, 1000 copies, GTO 4+4 -> 28 plates, every plate billed 1 thousand.
const gtoM = [{ id: "gto", name: "GTO", w: 13, h: 19, plateRate: "250", printRate: "300", enabled: true }];
for (const pm of ["juri", "back-to-back"]) {
  const g = compareDiaryRaw({ ...thirteen, calendar: { ...thirteen.calendar, printMethod: pm } } as any, gtoM as any)[0].unique!;
  eq(g.lines.reduce((a, l) => a + l.plates, 0), 28, `GTO 13-sheet ${pm} = 28 plates`);
  eq(g.lines.reduce((a, l) => a + l.printCost, 0), 28 * 300, `GTO 13-sheet ${pm} = 28 plate-thousands`);
}
const mixedMachines = [
  ...gtoM,
  { id: "demai", name: "Demai", w: 18, h: 23, plateRate: "300", printRate: "400", enabled: true },
  { id: "dd", name: "Double Demai", w: 23, h: 36, plateRate: "500", printRate: "700", enabled: true },
];
const fiveHundred = { ...thirteen, copies: "500", picked: "" } as any;
const mixedCard = compareDiary(fiveHundred, mixedMachines as any).find((card) => card.mixed && card.method === "back-to-back");
if (!mixedCard?.unique) throw new Error("13-sheet desk calendar needs a mixed-machine option");
eq(new Set(mixedCard.unique.lines.map((line) => line.machine.id)).size > 1, true, "desk calendar can split priced groups across machines");
const finalLine = mixedCard.unique.lines.find((line) => line.startPage === 25);
eq(finalLine?.calendarRepeatPages, 2, "final December/year pair repeats into empty plate cells");
const finalBatch = finalLine ? calendarPrintBatches(fiveHundred, finalLine)[0] : undefined;
eq(finalBatch?.front.length, 2, "final plate front has no false blank cell");
eq(finalBatch?.back.length, 2, "final plate back has no false blank cell");
eq(juriCard.unique!.lines.every((line) => line.wtForma || line.plates === 8 * (line.forma?.count ?? 1)), true, "4+4 Juri uses 8 separate front/back plates per sheet kind");
eq(calendarMethodLabel(juri.calendar, false), "Sheetwise — separate front & back plates", "Sheetwise method is explicit in PDF wording");
eq(calendarPressGuide(backToBack.calendar, false).includes("same gripper edge"), true, "back-to-back guide keeps the same gripper edge");

// top sheet on the same paper adds one leaf (12-page + top = 13)
const top = { ...base, calendar: { kind: "wall", leaves: "12", sides: "one", top: "same" } } as any;
eq(diaryFacts(top).uniqueLeaves, 13, "12 leaves + same-paper top sheet = 13 leaves");
eq(calendarApply(top).uniBack, "0", "one-sided calendar has no back colours");

// one-sided leaves: every leaf its own front-only plate set (4 colours each)
const one = { ...base, calendar: { kind: "wall", leaves: "3", sides: "one", top: "none" } } as any;
const c = compareDiaryRaw(one, ms as any)[0];
eq(c.unique!.method, "leaflet", "one-sided calendar priced leaf by leaf");
eq(c.unique!.lines[0].plates, 12, "3 one-sided 4-colour leaves = 12 plates");
const oneBatches = calendarPrintBatches(one, c.unique!.lines[0]);
eq(oneBatches.every((batch) => batch.back.length === 0), true, "one-sided desk list keeps every back blank");

// Real wall-calendar case: 6 front-only 18x23 leaves on 23x36 paper.
const wall = { ...base, pageW: "18", pageH: "23", calendar: { kind: "wall", leaves: "6", sides: "one", top: "none", printMethod: "back-to-back" } } as any;
const wallLine = compareDiaryRaw(wall, ms as any)[0].unique!.lines[0];
eq(wallLine.fullSheets, 3000, "6 front-only wall leaves use 3000 full sheets at 2-up");
eq(wallLine.plates, 24, "6 front-only 4-colour wall leaves use 24 plates");
eq(wallLine.seg?.printMode, "single", "front-only wall layout is single-side");
const wallCut = calendarCutText(wall, wallLine, true);
eq(wallCut.includes("কাগজ ঘোরাবেন না"), true, "front-only cut text says not to turn the sheet");
eq(wallCut.includes("Work-and-Turn"), false, "front-only cut text never says Work-and-Turn");
const twoSidedWall = { ...wall, calendar: { ...wall.calendar, sides: "both", printMethod: "back-to-back" } } as any;
const twoSidedWallLine = compareDiaryRaw(twoSidedWall, ms as any)[0].unique!.lines[0];
eq(calendarCutText(twoSidedWall, twoSidedWallLine, true).includes("Work-and-Turn"), true, "two-sided wall cut text keeps its selected method");

// top sheet on other paper: empty back colour = front only = 1 plate for 1 colour
import { computeInserts, emptyInsert } from "../compute";
const withTop = { ...base, calendar: { kind: "wall", leaves: "6", sides: "both", top: "other" } } as any;
withTop.inserts = [{ ...emptyInsert(withTop), name: "Top", pages: "1", front: "1", back: "", sheetPrice: "7.4", distinct: false }];
const t = computeInserts(withTop, ms as any)[0];
eq(t.lines.reduce((a, l) => a + l.plates, 0), 1, "front-only 1-colour top sheet = 1 plate");
eq(t.lines[0].seg?.printMode, "single", "front-only top-sheet layout is single-side");
eq(calendarCutText({ ...withTop, calendar: undefined }, t.lines[0], true).includes("কাগজ ঘোরাবেন না"), true, "front-only top-sheet text says not to turn the sheet");
withTop.inserts[0].back = "1";
const t2 = computeInserts(withTop, ms as any)[0];
eq(t2.lines.reduce((a, l) => a + l.plates, 0) >= 1, true, "two-sided top sheet still priced");

// Any desk sheet count works; 13/7 are only month-labelled presets.
const ten = { ...base, pageW: "6", pageH: "9.5", copies: "1000", calendar: { kind: "desk", leaves: "6", deskSheets: "10", sides: "both", top: "none" } } as any;
eq(diaryFacts(ten).uniqueLeaves, 10, "10-sheet desk calendar = 10 physical sheets");
eq(deskCalendarSides(ten.calendar).length, 20, "10-sheet desk calendar = 20 printed sides");
eq(deskCalendarFormat(ten.calendar), "custom", "10 sheets uses plain sheet labels");
eq(deskCalendarSides(ten.calendar)[5].en, "Sheet 3 — back", "custom labels name sheet and side");
const tenCard = compareDiaryRaw(ten, ms as any)[0];
if (!tenCard || !(tenCard.total > 0)) throw new Error("10-sheet desk calendar must be priced");
console.log("pass 10-sheet desk calendar priced", Math.round(tenCard.total));
eq(deskCalendarFormat({ kind: "desk", leaves: "6", deskSheets: "13", sides: "both", top: "none" } as any), "months", "13 typed sheets keep month layout");

// Months per side decides the sheet count: cover + each group twice + year page.
for (const [m, sheets, sides] of [[1, 13, 26], [2, 7, 14], [3, 5, 10], [4, 4, 8], [6, 3, 6]] as const) {
  const cal = { kind: "desk", leaves: "0", sides: "both", top: "none", deskMonths: String(m) } as any;
  eq(deskCalendarSides(cal).length, sides, `${m} months/side = ${sides} printed sides`);
  eq(deskSheetCount(cal), sheets, `${m} months/side = ${sheets} sheets`);
}
const three = { kind: "desk", leaves: "0", sides: "both", top: "none", deskMonths: "3" } as any;
eq(deskCalendarSides(three)[1].en, "January–March", "3 months/side groups Jan–Mar");
eq(deskCalendarSides(three)[2].en, "January–March", "each group appears twice");
eq(deskCalendarSides({ ...three, deskCover: false, deskYear: false }).length, 8, "no cover/year removes two sides");
eq(deskCalendarSides({ ...three, deskCover: false }).length, 9, "odd sides: last back blank");
eq(deskSheetCount({ ...three, deskCover: false }), 5, "9 sides = 5 sheets");

// Legacy 13-sheet price parity with the new month-per-side format.
const new13 = { ...thirteen, calendar: { kind: "desk", leaves: "0", sides: "both", top: "none", deskMonths: "1" } } as any;
eq(Math.round(compareDiaryRaw(new13, gtoM as any)[0].total), Math.round(compareDiaryRaw(thirteen, gtoM as any)[0].total), "1 month/side prices like old 13-sheet");

// Two-sided calendars: both methods priced per machine, cheapest picked automatically.
const both3 = [...gtoM, ...ms];
const auto = compareDiary({ ...thirteen, picked: "" }, both3 as any);
eq(auto.every((c) => !!c.method), true, "every calendar card names its method");
eq(new Set(auto.map((c) => c.key)).size, auto.length, "card keys are unique");
const okAuto = auto.filter((c) => c.ok);
eq(okAuto.every((c, i) => i === 0 || c.total >= okAuto[i - 1].total), true, "cards sorted cheapest first");
eq(pickedCard({ ...thirteen, picked: "" }, auto)?.key, okAuto[0].key, "no pick = cheapest card");
const legacyPick = pickedCard({ ...thirteen, picked: "gto", calendar: { ...thirteen.calendar, printMethod: "juri" } }, auto);
eq(legacyPick?.machineLabel, "GTO", "old machine-id pick still opens on its machine");
eq(auto.some((c) => /designer|ডিজাইনার/i.test(c.label + (c.methodNote ?? ""))), false, "no designer wording on cards");

// Wall calendar matrix: arbitrary leaf counts, front-only/two-sided, and every top-sheet mode.
for (const leaves of [1, 3, 4, 6, 12, 17]) for (const sides of ["one", "both"] as const) for (const topMode of ["none", "same", "other"] as const) {
  const x = { ...base, calendar: { kind: "wall", leaves: String(leaves), sides, top: topMode } } as any;
  if (topMode === "other") x.inserts = [{ ...emptyInsert(x), name: "Top", pages: "1", front: "4", back: "0", sheetPrice: "9" }];
  const applied = calendarApply(x);
  const expectedLeaves = leaves + (topMode === "same" ? 1 : 0);
  eq(diaryFacts(x).uniqueLeaves, expectedLeaves, `${leaves}/${sides}/${topMode}: physical leaves`);
  eq(applied.uniBack === "0", sides === "one", `${leaves}/${sides}/${topMode}: blank-back state`);
  const cards = compareDiary(x, both3 as any).filter((card) => card.ok);
  eq(cards.length > 0, true, `${leaves}/${sides}/${topMode}: priced`);
  const chosen = pickedCard(x, cards);
  if (!chosen) throw new Error(`${leaves}/${sides}/${topMode}: missing chosen card`);
  for (const line of chosen.unique?.lines ?? []) {
    const textBn = calendarCutText(x, line, true), textEn = calendarCutText(x, line, false);
    eq(textBn.length > 0 && textEn.length > 0, true, `${leaves}/${sides}/${topMode}: bilingual cut text`);
    if (sides === "one") {
      eq(textBn.includes("কাগজ ঘোরাবেন না"), true, `${leaves}/${topMode}: front-only Bangla instruction`);
      eq(textEn.includes("do not turn the sheet"), true, `${leaves}/${topMode}: front-only English instruction`);
    }
  }
  if (topMode === "other") eq(computeInserts(x, both3 as any)[0]?.total > 0, true, `${leaves}/${sides}: other-paper top priced separately`);
}

console.log("Calendar wall/desk layout matrix passed");

// Picture-cell labels: short names, at most two lines, never a lone "/" line.
import("../../magazine/cellText").then(({ wrap2, fitText }) => {
  for (const months of [1, 2, 3, 4, 6]) {
    const sides = deskCalendarSides({ kind: "desk", leaves: "", sides: "both", top: "none", deskMonths: months } as any);
    for (const side of sides) {
      for (const label of [side.shortBn ?? side.bn, side.shortEn ?? side.en]) {
        if (label.length > 13) throw new Error(`cell label too long: ${label}`);
        const lines = wrap2(label);
        if (lines.length > 2 || lines.some((l) => l.trim() === "/")) throw new Error(`bad wrap: ${label} -> ${lines.join("|")}`);
      }
    }
  }
  eq(sideCheck(), "পরের বছর", "year side picture name is short");
  eq(wrap2("শেষ / পরের বছরের ক্যালেন্ডার").length, 2, "long name wraps into 2 lines only");
  const size = fitText(["সেপ্টে–", "অক্টো"], 10, 4, 5);
  eq(size * 2 * 1.2 <= 4 + 1e-9, true, "two lines fit the label zone height");
  console.log("pass cell label checks");
});
function sideCheck() { const s = deskCalendarSides({ kind: "desk", leaves: "", sides: "both", top: "none", deskMonths: 2 } as any); return s[s.length - 1].shortBn; }
