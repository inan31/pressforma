// Run with: bun run src/lib/diary/__tests__/calendar.test.ts
import { calendarApply, calendarPrintBatches, compareDiary, diaryFacts, emptyDiary } from "../compute";
const eq = (v: unknown, w: unknown, m: string) => { if (v !== w) throw new Error(`${m}: expected ${w}, got ${v}`); console.log("pass", m); };
const ms = [{ id: "dd", name: "Double Demai", w: 23, h: 36, plateRate: "300", printRate: "400", enabled: true }];
const base = { ...emptyDiary(), pageW: "6", pageH: "9.5", copies: "1000", sheetW: "23", sheetH: "36", sheetPrice: "8", uniFront: "4", uniBack: "4" };

// 12 months, 6 leaves printed front and back
const both = { ...base, calendar: { kind: "desk", leaves: "6", sides: "both", top: "none" } } as any;
eq(diaryFacts(both).uniqueLeaves, 6, "6-leaf two-sided calendar = 6 leaves");
eq(diaryFacts(both).uniquePages, 12, "6-leaf two-sided calendar = 12 printed sides");
const deskCard = compareDiary(both, ms as any)[0];
const deskLines = deskCard.unique?.lines ?? [];
if (!deskLines.length) throw new Error("desk calendar needs a priced layout line");
const deskBatches = deskLines.flatMap((line) => calendarPrintBatches(both, line));
eq(deskBatches.length, deskLines.reduce((sum, line) => sum + (line.forma?.count ?? 6), 0), "desk list has one batch per priced sheet kind");
eq(deskBatches.reduce((sum, batch) => sum + batch.front.length + batch.back.length, 0), 12, "desk batches list all 12 months once");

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

// top sheet on other paper: empty back colour = front only = 1 plate for 1 colour
import { computeInserts, emptyInsert } from "../compute";
const withTop = { ...base, calendar: { kind: "wall", leaves: "6", sides: "both", top: "other" } } as any;
withTop.inserts = [{ ...emptyInsert(withTop), name: "Top", pages: "1", front: "1", back: "", sheetPrice: "7.4", distinct: false }];
const t = computeInserts(withTop, ms as any)[0];
eq(t.lines.reduce((a, l) => a + l.plates, 0), 1, "front-only 1-colour top sheet = 1 plate");
withTop.inserts[0].back = "1";
const t2 = computeInserts(withTop, ms as any)[0];
eq(t2.lines.reduce((a, l) => a + l.plates, 0) >= 1, true, "two-sided top sheet still priced");
