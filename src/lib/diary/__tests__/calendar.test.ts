// Run with: bun run src/lib/diary/__tests__/calendar.test.ts
import { calendarApply, calendarCutText, calendarMethodLabel, calendarPrintBatches, calendarPressGuide, deskCalendarFormat, deskCalendarSides, compareDiary, diaryFacts, emptyDiary } from "../compute";
const eq = (v: unknown, w: unknown, m: string) => { if (v !== w) throw new Error(`${m}: expected ${w}, got ${v}`); console.log("pass", m); };
const ms = [{ id: "dd", name: "Double Demai", w: 23, h: 36, plateRate: "300", printRate: "400", enabled: true }];
const base = { ...emptyDiary(), pageW: "6", pageH: "9.5", copies: "1000", sheetW: "23", sheetH: "36", sheetPrice: "8", uniFront: "4", uniBack: "4" };

// Bangladesh 7-sheet desk calendar: each two-month design appears on both viewing sides.
const both = { ...base, calendar: { kind: "desk", leaves: "7", sides: "both", top: "none", deskFormat: "two-month-7" } } as any;
eq(diaryFacts(both).uniqueLeaves, 7, "7-sheet desk calendar = 7 physical sheets");
eq(diaryFacts(both).uniquePages, 14, "7-sheet desk calendar = 14 printed sides");
eq(deskCalendarSides(both.calendar).length, 14, "7-sheet desk order has 14 sides");
eq(deskCalendarSides(both.calendar).filter((x) => x.key === "pair-1").length, 2, "January-February design appears twice");
const deskCard = compareDiary(both, ms as any)[0];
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
eq(deskCalendarFormat({ kind: "desk", leaves: "6", sides: "both", top: "none" }), "two-month-7", "old 6-leaf desk save becomes 7-sheet format");

const backToBack = { ...thirteen, calendar: { ...thirteen.calendar, printMethod: "back-to-back" } } as any;
const juri = { ...thirteen, calendar: { ...thirteen.calendar, printMethod: "juri" } } as any;
const backToBackCard = compareDiary(backToBack, ms as any)[0];
const juriCard = compareDiary(juri, ms as any)[0];
eq(backToBackCard.unique!.lines.every((line) => line.plates % 4 === 0 && !!line.wtForma), true, "4+4 back-to-back uses 4-plate sets with front+back on one plate");
// Designer case: 6x9.5, 13 sheets, 1000 copies, GTO 4+4 -> 28 plates, every plate billed 1 thousand.
const gtoM = [{ id: "gto", name: "GTO", w: 13, h: 19, plateRate: "250", printRate: "300", enabled: true }];
for (const pm of ["juri", "back-to-back"]) {
  const g = compareDiary({ ...thirteen, calendar: { ...thirteen.calendar, printMethod: pm } } as any, gtoM as any)[0].unique!;
  eq(g.lines.reduce((a, l) => a + l.plates, 0), 28, `GTO 13-sheet ${pm} = 28 plates`);
  eq(g.lines.reduce((a, l) => a + l.printCost, 0), 28 * 300, `GTO 13-sheet ${pm} = 28 plate-thousands`);
}
eq(juriCard.unique!.lines.every((line) => line.wtForma || line.plates === 8 * (line.forma?.count ?? 1)), true, "4+4 Juri uses 8 separate front/back plates per sheet kind");
eq(calendarMethodLabel(juri.calendar, false), "Juri — separate front/back plates", "Juri method is explicit in PDF wording");
eq(calendarPressGuide(backToBack.calendar, false).includes("same gripper edge"), true, "back-to-back guide keeps the same gripper edge");

// top sheet on the same paper adds one leaf (12-page + top = 13)
const top = { ...base, calendar: { kind: "wall", leaves: "12", sides: "one", top: "same" } } as any;
eq(diaryFacts(top).uniqueLeaves, 13, "12 leaves + same-paper top sheet = 13 leaves");
eq(calendarApply(top).uniBack, "0", "one-sided calendar has no back colours");

// one-sided leaves: every leaf its own front-only plate set (4 colours each)
const one = { ...base, calendar: { kind: "wall", leaves: "3", sides: "one", top: "none" } } as any;
const c = compareDiary(one, ms as any)[0];
eq(c.unique!.method, "leaflet", "one-sided calendar priced leaf by leaf");
eq(c.unique!.lines[0].plates, 12, "3 one-sided 4-colour leaves = 12 plates");
const oneBatches = calendarPrintBatches(one, c.unique!.lines[0]);
eq(oneBatches.every((batch) => batch.back.length === 0), true, "one-sided desk list keeps every back blank");

// Real wall-calendar case: 6 front-only 18x23 leaves on 23x36 paper.
const wall = { ...base, pageW: "18", pageH: "23", calendar: { kind: "wall", leaves: "6", sides: "one", top: "none", printMethod: "back-to-back" } } as any;
const wallLine = compareDiary(wall, ms as any)[0].unique!.lines[0];
eq(wallLine.fullSheets, 3000, "6 front-only wall leaves use 3000 full sheets at 2-up");
eq(wallLine.plates, 24, "6 front-only 4-colour wall leaves use 24 plates");
eq(wallLine.seg?.printMode, "single", "front-only wall layout is single-side");
const wallCut = calendarCutText(wall, wallLine, true);
eq(wallCut.includes("কাগজ ঘোরাবেন না"), true, "front-only cut text says not to turn the sheet");
eq(wallCut.includes("ব্যাক টু ব্যাক"), false, "front-only cut text never says back-to-back");
const twoSidedWall = { ...wall, calendar: { ...wall.calendar, sides: "both", printMethod: "back-to-back" } } as any;
const twoSidedWallLine = compareDiary(twoSidedWall, ms as any)[0].unique!.lines[0];
eq(calendarCutText(twoSidedWall, twoSidedWallLine, true).includes("ব্যাক টু ব্যাক"), true, "two-sided wall cut text keeps its selected method");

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
const tenCard = compareDiary(ten, ms as any)[0];
if (!tenCard || !(tenCard.total > 0)) throw new Error("10-sheet desk calendar must be priced");
console.log("pass 10-sheet desk calendar priced", Math.round(tenCard.total));
eq(deskCalendarFormat({ kind: "desk", leaves: "6", deskSheets: "13", sides: "both", top: "none" } as any), "single-month-13", "13 typed sheets keep month layout");
