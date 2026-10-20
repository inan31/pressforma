// Run with: bun run src/lib/press/__tests__/layoutText.test.ts
// Layout captions must use the same numbers as the price.
import { cutPlanSentence } from "../engine";
import { calendarCutText, compareDiary, emptyDiary } from "../../diary/compute";
const eq = (v: unknown, w: unknown, m: string) => { if (v !== w) { console.error(`FAIL ${m}: expected ${w}, got ${v}`); process.exit(1); } console.log("pass", m); };

// Default sentence (PDF) unchanged; screen version shows the chosen unit.
const o = { cutsX: 2, cutsY: 1, parts: 2, pieceW: 11.5, pieceH: 18, upsPerPiece: 4, upsPerSheet: 8 };
eq(cutPlanSentence(23, 18, o, true).startsWith('23×18" শিট'), true, "inch sentence unchanged");
eq(cutPlanSentence(23, 18, o, true, false, { f: (n) => String(Math.round(n * 2.54 * 10) / 10), u: "cm" }).startsWith("58.4×45.7 cm শিট"), true, "cm sentence uses cm");

// Desk calendar on a cut sheet: leaves are counted per machine sheet AND per full sheet.
const ms = [{ id: "dm", name: "Demai", w: 18, h: 23, plateRate: "300", printRate: "350", enabled: true }];
const desk = { ...emptyDiary(), pageW: "6", pageH: "9.5", copies: "1000", sheetW: "23", sheetH: "36", sheetPrice: "8", uniFront: "4", uniBack: "4", calendar: { kind: "desk", leaves: "7", sides: "both", top: "none", deskFormat: "two-month-7" } } as any;
const l = compareDiary(desk, ms as any)[0].unique!.lines[0];
const pc = (l.wtForma ?? l.forma)!; const per = pc.size / 2, parts = pc.piece.parts;
eq(parts > 1, true, "desk case uses a cut sheet");
eq(calendarCutText(desk, l, true).includes(`প্রতি মেশিন শিটে ${per}টা পাতা (এক ফুল শিটে ${per * parts}টা)`), true, "desk leaves per machine and full sheet");
eq(per * parts * l.fullSheets >= 7 * 1000, true, "leaves per full sheet × sheets covers the order");
