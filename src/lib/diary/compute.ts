// Diary / notebook part. Only CALLS existing engines — never changes them:
//  • loose-leaf inner pages → Job print engine (computeSegment, work & turn)
//  • forma-folded pages / unique pages in forma → Magazine costLine
//  • few/odd unique pages → leaflet style: each leaf its own work & turn job (qty = copies)
// Every enabled machine is compared; cheapest is picked unless the shop picks another.
import { computeSegment, extraAmount, newSegment, type SegmentState, type SegmentResult } from "@/lib/press/segment";
import type { CostResult } from "@/lib/press/engine";
import { pieceCutText, costLine, roundPages, splitPages, type FormaLine, type MagInput } from "@/lib/magazine/forma";
import { printBlocks, printCharge } from "@/lib/press/sides";
import { loadMachines, type Machine } from "@/lib/magazine/machines";
import { formaImposition } from "@/lib/magazine/imposition";
import { formatIn, readUnit, UNIT_LABEL_SHORT } from "@/lib/units";

export type DiaryState = {
  /** Press settings — extra full sheets per printed part/forma, gripper, margin, gap (gap only for cut leaves). Missing = 0. */
  spare?: string; gripper?: string; margin?: string; gap?: string;
  /** Own cut-piece size for loose (non-forma) leaves; blank = software picks. */
  cutW?: string; cutH?: string;
  pageW: string; pageH: string; unit: "pages" | "leaves"; total: string; copies: string;
  binding: "loose" | "forma"; unique: string;
  innerFront: string; innerBack: string; uniFront: string; uniBack: string;
  sheetW: string; sheetH: string; sheetPrice: string;
  /** machine card key picked by the shop ("" = cheapest) */
  picked: string;
  /** unique-page method override ("" = cheapest) */
  uniMethod: "" | "forma" | "leaflet";
  /** true: in "pages" unit, `total` = inner pages only (unique pages are added). Old saves lack it. */
  innerOnly?: boolean;
  /** other-paper leaves inside the book */
  inserts?: DiaryInsert[];
  /** reading order of main + insert papers */
  book?: BookPart[];
  /** Contiguous artwork sections on the main paper, in reading order. */
  designSections?: DesignSection[];
  /** What the inner artwork does through the book. Colour count is deliberately separate. */
  designMode?: "same" | "pair" | "cycle" | "sections" | "unique";
  cycleCount?: 2 | 3 | 4;
  pageNumbers?: boolean;
  specialInstruction?: string;
  /** Calendar mode: months/leaves are mapped onto unique diary pages by calendarApply. */
  calendar?: CalendarOpts;
};

export type CalendarOpts = {
  kind: "wall" | "desk";
  /** printed leaves (pages of the calendar, e.g. 1/3/6/12) */
  leaves: string;
  sides: "one" | "both";
  /** top sheet: none, on the same paper (one more leaf), or other paper (insert "টপ শিট") */
  top: "none" | "same" | "other";
  /** Legacy desk format (old saves): 13 physical sheets (one month/side) or 7 (two months/side). */
  deskFormat?: "single-month-13" | "two-month-7";
  /** Desk calendar physical sheet count — used only when deskMonths is "custom". */
  deskSheets?: string;
  /** Desk calendar months on one side: "1" | "2" | "3" | "4" | "6", or "custom" (type the sheet count). */
  deskMonths?: string;
  /** Desk calendar cover side / year-overview side (default: both present). */
  deskCover?: boolean;
  deskYear?: boolean;
  /** Method of the card the shop tapped (stored with `picked`); with no pick the cheapest card wins. */
  printMethod?: "back-to-back" | "juri";
};
export const emptyCalendar = (): CalendarOpts => ({ kind: "wall", leaves: "6", sides: "both", top: "none" });

export const calendarPrintMethod = (c: CalendarOpts | undefined): NonNullable<CalendarOpts["printMethod"]> =>
  c?.printMethod ?? "back-to-back";

export const calendarMethodLabel = (c: CalendarOpts | undefined, bn = true) =>
  calendarPrintMethod(c) === "juri"
    ? (bn ? "Sheetwise — সামনে ও পিছনে আলাদা প্লেট" : "Sheetwise — separate front & back plates")
    : (bn ? "Work-and-Turn — এক প্লেট, পাশে উল্টানো" : "Work-and-Turn — same plate, side-to-side flip");

export const calendarPressGuide = (c: CalendarOpts | undefined, bn = true, method?: CalendarOpts["printMethod"]) => {
  const juri = (method ?? calendarPrintMethod(c)) === "juri";
  if (bn) return juri
    ? "Sheetwise: সামনের প্লেটে ছাপুন → একই গ্রিপার দিক রেখে কাগজ উল্টান → পিছনের আলাদা প্লেটে ছাপুন → রেজিস্ট্রেশন মার্ক মিলিয়ে কাটুন।"
    : "Work-and-Turn: একই প্লেটে সামনে-পিছনের নকশা পাশাপাশি বসান → ছাপুন → একই গ্রিপার দিক রেখে কাগজ বাম-ডানে উল্টান → একই প্লেটে আবার ছাপুন → রেজিস্ট্রেশন মার্ক মিলিয়ে কাটুন।";
  return juri
    ? "Sheetwise: print the front plates -> flip the sheet while keeping the same gripper edge -> print the separate back plates -> align registration marks and cut."
    : "Work-and-Turn: impose front and back side-by-side on one plate -> print -> flip side-to-side while keeping the same gripper edge -> print again with the same plates -> align registration marks and cut.";
};

/** bn/en = full name (lists, PDF); shortBn/shortEn = picture-cell name that fits a small cell */
export type DeskCalendarSide = { key: string; bn: string; en: string; shortBn?: string; shortEn?: string; kind: "cover" | "month" | "year" };
const MONTHS_SHORT_BN = ["জানু", "ফেব্রু", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টে", "অক্টো", "নভে", "ডিসে"];
const MONTHS_SHORT_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_BN = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const DESK_MONTH_CHOICES = [1, 2, 3, 4, 6] as const;

/** Months printed on one side (0 = custom typed sheet count). Old saves: 13 sheets → 1, 7 → 2, other typed counts → custom. */
export function deskMonthsPerSide(c: CalendarOpts): number {
  if (c.deskMonths !== undefined) return c.deskMonths === "custom" ? 0 : Math.max(1, Math.min(12, Math.floor(n(c.deskMonths)) || 1));
  if (c.deskSheets !== undefined) { const s = Math.floor(n(c.deskSheets)); return s === 13 ? 1 : s === 7 ? 2 : 0; }
  if (c.deskFormat) return c.deskFormat === "single-month-13" ? 1 : 2;
  return Math.max(0, Math.floor(n(c.leaves))) <= 7 ? 2 : 1;
}

/** Reading order around the ring: cover, each month group twice (one for each viewer), then the year overview. */
export function deskCalendarSides(c: CalendarOpts): DeskCalendarSide[] {
  const m = deskMonthsPerSide(c);
  if (m === 0) {
    const out: DeskCalendarSide[] = [];
    for (let i = 1; i <= Math.max(0, Math.floor(n(c.deskSheets))); i++) {
      out.push({ key: `s${i}-front`, bn: `শিট ${i} — সামনে`, en: `Sheet ${i} — front`, shortBn: `শিট ${i} সামনে`, shortEn: `Sheet ${i} front`, kind: "month" });
      out.push({ key: `s${i}-back`, bn: `শিট ${i} — পিছনে`, en: `Sheet ${i} — back`, shortBn: `শিট ${i} পিছনে`, shortEn: `Sheet ${i} back`, kind: "month" });
    }
    return out;
  }
  const groups = Math.ceil(12 / m);
  const designs: DeskCalendarSide[] = Array.from({ length: groups }, (_, g) => {
    const a = g * m, b = Math.min(12, a + m) - 1;
    const key = m === 1 ? `month-${g + 1}` : m === 2 ? `pair-${g + 1}` : `group-${g + 1}`;
    return a === b
      ? { key, bn: MONTHS_BN[a], en: MONTHS_EN[a], shortBn: MONTHS_BN[a], shortEn: MONTHS_SHORT_EN[a], kind: "month" as const }
      : { key, bn: `${MONTHS_BN[a]}–${MONTHS_BN[b]}`, en: `${MONTHS_EN[a]}–${MONTHS_EN[b]}`, shortBn: `${MONTHS_SHORT_BN[a]}–${MONTHS_SHORT_BN[b]}`, shortEn: `${MONTHS_SHORT_EN[a]}–${MONTHS_SHORT_EN[b]}`, kind: "month" as const };
  });
  const out: DeskCalendarSide[] = [];
  if (c.deskCover !== false) out.push({ key: "cover", bn: "টপ / কভার", en: "Top / cover", shortBn: "কভার", shortEn: "Cover", kind: "cover" });
  for (const design of designs) out.push(design, design);
  if (c.deskYear !== false) out.push({ key: "year", bn: "শেষ / পরের বছরের ক্যালেন্ডার", en: "Back / next-year calendar", shortBn: "পরের বছর", shortEn: "Next year", kind: "year" });
  return out;
}

/** Physical sheets on the ring = printed sides ÷ 2 (an odd last side leaves one back blank). */
export function deskSheetCount(c: CalendarOpts): number {
  return deskMonthsPerSide(c) === 0 ? Math.max(0, Math.floor(n(c.deskSheets))) : Math.ceil(deskCalendarSides(c).length / 2);
}

/** "months" = month labels from months-per-side; "custom" = plain sheet front/back labels. */
export function deskCalendarFormat(c: CalendarOpts): "months" | "custom" {
  return deskMonthsPerSide(c) === 0 ? "custom" : "months";
}

export const deskCalendarTitle = (c: CalendarOpts, bn = true) => {
  const s = deskSheetCount(c), m = deskMonthsPerSide(c), sides = deskCalendarSides(c).length;
  if (m > 0) return bn ? `${s} শিট · প্রতি পাশে ${m} মাস · ${sides} ছাপার দিক` : `${s} sheets · ${m} month${m > 1 ? "s" : ""} per side · ${sides} printed sides`;
  return bn ? `${s} শিট · ${s * 2} ছাপার দিক` : `${s} sheets · ${s * 2} printed sides`;
};

export function calendarSideLabel(d: DiaryState, page: number, bn = true): string {
  const c = d.calendar;
  if (c?.kind === "desk") {
    const side = deskCalendarSides(c)[page - 1];
    return side ? (bn ? side.bn : side.en) : (bn ? "খালি" : "Blank");
  }
  return bn ? `মাস ${page}` : `Month ${page}`;
}

/** Short name for a picture cell (full name stays in lists/PDF via calendarSideLabel). */
export function calendarCellLabel(d: DiaryState, page: number, bn = true): string {
  const c = d.calendar;
  if (c?.kind === "desk") {
    const side = deskCalendarSides(c)[page - 1];
    if (!side) return bn ? "খালি" : "Blank";
    return (bn ? side.shortBn ?? side.bn : side.shortEn ?? side.en);
  }
  return calendarSideLabel(d, page, bn);
}

/** Calendar → ordinary diary state: every printed side is its own design, loose leaves, no binding forma. */
export function calendarApply(d: DiaryState): DiaryState {
  const c = d.calendar;
  if (!c) return d;
  if (c.kind === "desk") {
    return {
      ...d, binding: "loose", unit: "pages", innerOnly: true, total: "0", designMode: "unique", pageNumbers: false, book: undefined,
      unique: String(deskCalendarSides(c).length), uniBack: String(d.uniBack).trim() === "0" ? d.uniFront : d.uniBack,
      inserts: [],
    };
  }
  const leaves = Math.max(0, Math.floor(n(c.leaves))) + (c.top === "same" ? 1 : 0);
  const one = c.sides === "one";
  return {
    ...d, binding: "loose", unit: "pages", innerOnly: true, total: "0", designMode: "unique", pageNumbers: false, book: undefined,
    unique: String(leaves * 2), uniBack: one ? "0" : (String(d.uniBack).trim() === "0" ? d.uniFront : d.uniBack),
    uniMethod: one ? "" : d.uniMethod,
    // Top sheet is always one leaf on top; an empty back colour means the back is not printed.
    inserts: c.top === "other" ? (d.inserts ?? []).slice(0, 1).map((ins) => {
      const back = String(ins.back ?? "").trim() === "" || n(ins.back) <= 0 ? "0" : ins.back;
      return { ...ins, distinct: true, at: "", back, pages: back === "0" ? "1" : "2" };
    }) : [],
  };
}

/** Calendar layout text for one priced line (shop words: sheet → leaves per sheet → cut, never fold). */
export function calendarCutText(d0: DiaryState, l: DLine, bn: boolean): string {
  const d = calendarApply(d0);
  const sw = n(d.sheetW), sh = n(d.sheetH), x = bn ? "×" : " x ", a = bn ? " → " : " -> ";
  const unit = readUnit(), F = (v: number) => formatIn(v, unit), U = UNIT_LABEL_SHORT[unit];
  const buy = bn ? `মোট ${l.fullSheets.toLocaleString("en-US")} ফুল শিট কিনবেন (${l.machine.name})` : `buy ${l.fullSheets} full sheets (${l.machine.name})`;
  const frontOnly = oneSided(d.uniBack) || l.seg?.printMode === "single";
  const method = frontOnly
    ? (bn ? "একপাশে ছাপা — পিছন খালি; কাগজ ঘোরাবেন না" : "single-side print — back blank; do not turn the sheet")
    : d0.calendar
      ? calendarMethodLabel({ ...d0.calendar, printMethod: calendarLineMethod(l) }, bn)
      : l.seg?.printMode === "b2b"
        ? (bn ? "Sheetwise — সামনে ও পিছনে আলাদা প্লেট" : "Sheetwise — separate front & back plates")
        : (bn ? "Work-and-Turn — এক প্লেট, পাশে উল্টানো" : "Work-and-Turn — same plate, side-to-side flip");
  if (l.forma) {
    const fl = l.forma, pc = l.wtForma ? l.wtForma.piece : fl.piece;
    const perSheet = (l.wtForma ? l.wtForma.size : fl.size) / 2;
    const cut = pieceCutText(pc, bn);
    const kinds = fl.count;
    const parts = Math.max(1, pc.parts);
    const leavesBn = parts > 1 ? `প্রতি মেশিন শিটে ${perSheet}টা পাতা (এক ফুল শিটে ${perSheet * parts}টা)` : `প্রতি মেশিন শিটে ${perSheet}টা পাতা`;
    const leavesEn = parts > 1 ? `${perSheet} leaves per machine sheet (${perSheet * parts} per full sheet)` : `${perSheet} leaves per machine sheet`;
    return bn
      ? `ফুল শিট ${F(sw)}${x}${F(sh)} ${U}${a}${cut}${a}${leavesBn}${a}${kinds} রকম শিট${a}${buy}`
        + `${a}${method}`
      : `Sheet ${F(sw)}${x}${F(sh)} ${U}${a}${cut}${a}${leavesEn}${a}${kinds} sheet kinds${a}${buy}${a}${method}`;
  }
  const p = l.pick; if (!p) return "";
  const per = l.perSheet ?? p.upsPerSheet;
  const cut = p.parts > 1 ? (bn ? `${p.parts} ভাগে কেটে (${F(p.pieceW)}${x}${F(p.pieceH)} ${U})` : `${p.parts} parts (${F(p.pieceW)}${x}${F(p.pieceH)} ${U})`) : (bn ? "না কেটে পুরোটা মেশিনে" : "whole sheet on press");
  return bn
    ? `ফুল শিট ${F(sw)}${x}${F(sh)} ${U}${a}${cut}${a}এক ফুল শিটে একই পাতার ${per} কপি${a}${buy}${a}${method}`
    : `Sheet ${F(sw)}${x}${F(sh)} ${U}${a}${cut}${a}${per} copies of one leaf per full sheet${a}${buy}${a}${method}`;
}
const oneSided = (back: string | undefined) => String(back ?? "").trim() === "0";

/** The method a priced calendar line actually uses: a work-and-turn forma = back-to-back; else separate plates. */
export function calendarLineMethod(l: DLine): NonNullable<CalendarOpts["printMethod"]> {
  if (l.forma) return l.wtForma ? "back-to-back" : "juri";
  return l.seg?.printMode === "b2b" ? "juri" : "back-to-back";
}

export const emptyDiary = (): DiaryState => ({
  pageW: "", pageH: "", unit: "pages", total: "", copies: "", binding: "loose", unique: "0",
  innerFront: "1", innerBack: "1", uniFront: "4", uniBack: "4",
  sheetW: "", sheetH: "", sheetPrice: "", picked: "", uniMethod: "", innerOnly: true,
  designMode: "same", cycleCount: 2, pageNumbers: false, specialInstruction: "",
});

const n = (s: string | undefined) => { const v = parseFloat(String(s ?? "").replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))); return Number.isFinite(v) ? v : 0; };
const r2 = (v: number) => Math.round(v * 100) / 100;

export const diaryDesignMode = (d: DiaryState) => d.pageNumbers ? "unique" : (d.designMode ?? "same");
/** One colour box is valid only when identical artwork uses the same colour count on both sides. */
export function sameArtworkColour(front: string | undefined, back: string | undefined): string | null {
  const f = String(front ?? "").trim(), b = String(back ?? "").trim();
  return n(f) === n(b) ? f : null;
}
export type DesignSection = { name: string; pages: string };

/** Explicit sections first; legacy section jobs fall back to main-paper parts from book order. */
export function diaryDesignSections(d: DiaryState): DesignSection[] {
  if (d.designSections?.length) return d.designSections.filter((x) => Math.floor(n(x.pages)) > 0);
  if (diaryDesignMode(d) !== "sections") return [];
  return (d.book ?? []).filter((x) => x.paper === -1 && Math.floor(n(x.pages)) > 0)
    .map((x, i) => ({ name: `ডিজাইন ${String.fromCharCode(65 + i)}`, pages: String(Math.floor(n(x.pages))) }));
}

export type DesignSectionRange = DesignSection & { code: string; from: number; to: number };
export function designSectionRanges(d: DiaryState): DesignSectionRange[] {
  let page = 1;
  return diaryDesignSections(d).map((x, i) => {
    const pages = Math.max(0, Math.floor(n(x.pages)));
    const out = { ...x, code: String.fromCharCode(65 + i), from: page, to: page + pages - 1 };
    page += pages;
    return out;
  });
}

export function designSectionText(d: DiaryState, bn = true): string {
  return designSectionRanges(d).map((x) => bn
    ? `${x.code}: ${x.name || `ডিজাইন ${x.code}`} ${x.from}–${x.to}`
    : `${x.code}: ${x.name || `Design ${x.code}`} p.${x.from}-${x.to}`).join(" | ");
}

export const diaryDesignLabel = (d: DiaryState, bn = true) => {
  const mode = diaryDesignMode(d);
  if (bn) return mode === "same" ? "সব পৃষ্ঠায় একই ডিজাইন" : mode === "pair" ? "২টা ডিজাইন পালা করে (বাম A, ডান B)" : mode === "cycle" ? `${d.cycleCount ?? 2}টা ডিজাইন পালা করে` : mode === "sections" ? "বইয়ের আলাদা ভাগে আলাদা ডিজাইন" : "প্রতিটি পৃষ্ঠা আলাদা";
  return mode === "same" ? "same design on every page" : mode === "pair" ? "2 designs taking turns (left A, right B)" : mode === "cycle" ? `${d.cycleCount ?? 2} designs taking turns` : mode === "sections" ? "different designs by book section" : "every page is different";
};
export const diaryDesignSpec = (d: DiaryState, bn = true) => {
  if (d.book?.length) {
    const ranges = bookRanges(d);
    const colours = [...new Set(d.book.map((x) => {
      const front = t(x.front) || d.innerFront || "0", back = t(x.back) || d.innerBack || "0";
      const one = (x.designMode ?? "same") === "same" ? sameArtworkColour(front, back) : null;
      return one !== null ? (bn ? `${one || 0} রং (একই ডিজাইন)` : `${one || 0} colour (same artwork)`) : `${front}+${back}`;
    }))].join(", ");
    const order = ranges.map((x, i) => {
      const part = x.part === undefined ? undefined : d.book?.[x.part];
      const mode = part?.designMode === "unique" ? (bn ? "প্রতিটি পৃষ্ঠা আলাদা" : "every page differs")
        : part?.designMode === "pair" || (part?.designMode === "cycle" && part.cycleCount === 2) ? (bn ? "2টি পালা" : "2 alternating")
        : part?.designMode === "cycle" ? (bn ? `${part.cycleCount ?? 2}টি পালা` : `${part.cycleCount ?? 2} alternating`)
        : bn ? "একই ডিজাইন" : "same design";
      const id = part?.designId ? ` ${bn ? "ডিজাইন" : "design"} ${part.designId}` : "";
      return `${i + 1}. ${x.name} ${x.from}–${x.to} (${mode}${id})`;
    }).join(bn ? " | " : " | ");
    const parts = [bn ? `কাস্টম বই: ${order}` : `Custom book: ${order}`, bn ? `রং: ${colours}` : `Colours: ${colours}`];
    if (d.specialInstruction?.trim()) parts.push(bn ? `বিশেষ নির্দেশ: ${d.specialInstruction.trim()}` : `Special instruction: ${d.specialInstruction.trim()}`);
    return parts.join(bn ? " · " : " | ");
  }
  const parts = [bn ? `ভেতরের ডিজাইন: ${diaryDesignLabel(d, true)}` : `Inner design: ${diaryDesignLabel(d, false)}`];
  const sections = designSectionText(d, bn);
  if (sections) parts.push(sections);
  const oneColour = diaryDesignMode(d) === "same" ? sameArtworkColour(d.innerFront, d.innerBack) : null;
  parts.push(oneColour !== null
    ? (bn ? `রং: ${oneColour || 0} (একই ডিজাইন)` : `Colours: ${oneColour || 0} (same artwork)`)
    : (bn ? `রং: ${d.innerFront || 0}+${d.innerBack || 0}` : `Colours: ${d.innerFront || 0}+${d.innerBack || 0}`));
  parts.push(bn ? `পৃষ্ঠা নম্বর: ${d.pageNumbers ? "আছে (প্রতিটি পৃষ্ঠা আলাদা)" : "নেই"}` : `Page numbers: ${d.pageNumbers ? "yes (every page differs)" : "no"}`);
  if (d.specialInstruction?.trim()) parts.push(bn ? `বিশেষ নির্দেশ: ${d.specialInstruction.trim()}` : `Special instruction: ${d.specialInstruction.trim()}`);
  return parts.join(bn ? " · " : " | ");
};

/** A/B/C/D label used by the screen layout; odd pages are right, even pages are left. */
export function diaryPageDesign(d: DiaryState, page: number, bn = true): string {
  const mode = diaryDesignMode(d);
  if (mode === "unique") return String(page);
  if (mode === "same") return bn ? "একই" : "Same";
  if (mode === "pair") return page % 2 === 0 ? (bn ? "A · বাম" : "A · left") : (bn ? "B · ডান" : "B · right");
  if (mode === "cycle") return String.fromCharCode(65 + ((Math.max(1, page) - 1) % (d.cycleCount ?? 2)));
  const section = designSectionRanges(d).find((x) => page >= x.from && page <= x.to);
  return section ? `${section.code} · ${section.name || (bn ? "ভাগ" : "Section")}` : (bn ? "ভাগ" : "Section");
}

/** Line = one printed piece of work inside the diary (for screen, PDF and totals). */
export type DLine = {
  part: "inner" | "unique"; method: "loose" | "forma" | "leaflet";
  machine: Machine; label: string;
  plates: number; pressSheets: number; fullSheets: number;
  plateCost: number; printCost: number; paper: number; total: number;
  perSheet?: number; forma?: FormaLine;
  /** work & turn: the double-size forma actually priced (both sides on one plate) */
  wtForma?: FormaLine;
  /** Calendar-only: real sides repeated into otherwise empty cells of a partial final forma. */
  calendarRepeatPages?: number;
  /** Separate plate runs inside one line (leaflet: one run per unique leaf) — spare sheets go to each. */
  runs?: number;
  /** layout data for pictures (screen + PDF) */
  seg?: SegmentState; pick?: import("@/lib/press/engine").SplitOption; startPage?: number; realPages?: number;
};
export type PartResult = { lines: DLine[]; total: number; method: DLine["method"]; machine: Machine } | null;
export type Card = { key: string; label: string; inner: PartResult; unique: PartResult; alt?: PartResult; total: number; ok: boolean; mixed?: boolean;
  /** calendar print method this card was priced with; `methodNote` = short shop reason */
  method?: "back-to-back" | "juri"; machineLabel?: string; methodNote?: string;
  /** Juri card only: plates more (+) or fewer (-) than back-to-back on the same machine */
  plateDiff?: number;
  /** Custom book: every own-paper/own-design part priced on this card's machine (or its cheapest machine on the mix card). */
  parts?: CardPart[] };
export type CardPart = { name: string; at: string; pages: number; state: DiaryState; card: Card };
/** All lines a card prints: main paper plus every custom-book part. */
export const cardLines = (c?: Card | null): DLine[] => c ? [...(c.unique?.lines ?? []), ...(c.inner?.lines ?? []), ...(c.parts ?? []).flatMap((p) => [...(p.card.unique?.lines ?? []), ...(p.card.inner?.lines ?? [])])] : [];
/** Custom book (not calendar): parts are priced inside each machine card, never as separate extras. */
export const isBookMode = (d: DiaryState) => !d.calendar && !!d.book?.length;

export type CalendarPrintBatch = { number: number; front: number[]; back: number[]; pressSheets: number };

/** Desk-calendar press list taken from the already-priced line; it never recalculates cost or layout. */
export function calendarPrintBatches(d0: DiaryState, line: DLine): CalendarPrintBatch[] {
  const d = calendarApply(d0);
  const facts = diaryFacts(d0);
  const monthCount = d0.calendar?.kind === "desk"
    ? deskCalendarSides(d0.calendar).length
    : Math.max(0, Math.floor(n(d0.calendar?.leaves))) * (oneSided(d.uniBack) ? 1 : 2);
  if (line.forma) {
    const count = Math.max(1, line.forma.count);
    const size = line.forma.size;
    const start = line.startPage ?? 1;
    const last = line.realPages ?? facts.uniquePages;
    const mapPage = (page: number) => line.calendarRepeatPages && page > last
      ? start + ((page - start) % line.calendarRepeatPages)
      : page;
    const valid = (page: number) => page <= last && page <= monthCount;
    return Array.from({ length: count }, (_, k) => {
      const imposed = formaImposition(size, start + k * size);
      const pages = (side: typeof imposed.front) => side.flat().map((cell) => mapPage(cell.page)).filter(valid);
      return {
        number: k + 1,
        front: pages(imposed.front),
        back: oneSided(d.uniBack) ? [] : pages(imposed.back),
        pressSheets: Math.ceil(line.pressSheets / count),
      };
    });
  }
  const leaves = Math.max(1, facts.uniqueLeaves);
  return Array.from({ length: leaves }, (_, k) => ({
    number: k + 1,
    front: [oneSided(d.uniBack) ? k + 1 : k * 2 + 1].filter((page) => page <= monthCount),
    back: oneSided(d.uniBack) || k * 2 + 2 > monthCount ? [] : [k * 2 + 2],
    pressSheets: Math.ceil(line.pressSheets / leaves),
  }));
}

export type DiaryFacts = {
  copies: number; totalPages: number; uniquePages: number; uniqueLeaves: number;
  innerPages: number; innerLeaves: number; blankPages: number; formaUniquePages: number;
};

export function diaryFacts(d0: DiaryState): DiaryFacts {
  const d = applyBook(d0);
  const copies = Math.floor(n(d.copies));
  const uniquePages = Math.max(0, Math.floor(n(d.unique)));
  const uniqueLeaves = Math.ceil(uniquePages / 2);
  const raw0 = Math.floor(n(d.total));
  // New diaries: "pages" box holds inner pages only → convert to the old whole-book count.
  const raw = d.unit === "pages" && d.innerOnly ? raw0 + uniqueLeaves * 2 : raw0;
  if (d.binding === "forma") {
    const totalPages = roundPages(d.unit === "pages" ? raw : raw * 2 + uniqueLeaves * 2);
    const formaUniquePages = roundPages(uniquePages);
    const innerPages = Math.max(0, totalPages - formaUniquePages);
    const want = d.unit === "pages" ? raw : raw * 2 + uniqueLeaves * 2;
    return { copies, totalPages, uniquePages, uniqueLeaves, innerPages, innerLeaves: innerPages / 2, blankPages: Math.max(0, totalPages - want) + (formaUniquePages - uniquePages), formaUniquePages };
  }
  const totalPages = d.unit === "pages" ? raw : raw * 2 + uniqueLeaves * 2;
  const innerLeaves = d.unit === "pages" ? Math.max(0, Math.ceil((raw - uniqueLeaves * 2) / 2)) : Math.max(0, raw);
  return { copies, totalPages, uniquePages, uniqueLeaves, innerPages: innerLeaves * 2, innerLeaves, blankPages: uniquePages % 2, formaUniquePages: roundPages(uniquePages) };
}

function wtSeg(d: DiaryState, m: Machine, qty: number, front: number, back: number, frontOnly = false): SegmentState {
  const s = newSegment("");
  s.prodW = d.pageW; s.prodH = d.pageH; s.qty = String(qty); s.printMode = frontOnly ? "single" : "wt";
  s.colorsFront = String(front || 1); s.colorsBack = frontOnly ? "" : String(back || front || 1);
  s.sheetW = d.sheetW; s.sheetH = d.sheetH; s.sheetPrice = d.sheetPrice;
  s.machineW = String(m.w); s.machineH = String(m.h); s.plateRate = m.plateRate; s.printRate = m.printRate;
  s.gripper = d.gripper ?? ""; s.margin = d.margin ?? ""; s.gap = d.gap ?? "";
  if (d.cutW && d.cutH) { s.cutW = d.cutW; s.cutH = d.cutH; }
  return s;
}

function magIn(d: DiaryState, m: Machine, pages: number, copies: number, front: number, back: number, frontOnly = false): MagInput {
  return {
    pages, pageW: n(d.pageW), pageH: n(d.pageH), copies,
    sheetW: n(d.sheetW), sheetH: n(d.sheetH), sheetPrice: n(d.sheetPrice),
    machineW: m.w, machineH: m.h, front: front || 1, back: frontOnly ? 0 : (back || front || 1),
    plateRate: n(m.plateRate), printRate: n(m.printRate), minImpr: 1000,
    gripper: n(d.gripper ?? ""), margin: n(d.margin ?? ""),
    // Calendar leaves are cut apart, so a gap works; a folded forma never gets one.
    gap: d.calendar ? n(d.gap ?? "") : 0,
  };
}

/** Forma sizes that fit this machine: try 16, then 8, then 4 as the biggest forma. */
function formaSplit(mi: MagInput, pages: number) {
  for (const main of [16, 8, 4]) {
    const parts = splitPages(pages, main);
    const lines = parts.map((p) => ({ p, l: costLine(mi, p.size, p.count) }));
    if (lines.every((x) => x.l)) return lines as { p: { size: number; count: number }; l: FormaLine }[];
  }
  return null;
}

const sumPart = (lines: DLine[], method: DLine["method"], machine: Machine): PartResult =>
  lines.length ? { lines, method, machine, total: r2(lines.reduce((a, l) => a + l.total, 0)) } : null;

/** Loose leaves, all same print: leaves × copies, work & turn (Job engine). */
function innerLoose(d: DiaryState, f: DiaryFacts, m: Machine): PartResult {
  if (f.innerLeaves <= 0) return null;
  const mode = diaryDesignMode(d);
  const frontOnly = oneSided(d.innerBack);
  // Two alternating designs: every leaf is A front / B back, so A|B sit on one plate and the
  // sheet is turned (back-to-back) — same pricing path as identical leaves.
  const pairTurn = mode === "pair" || (mode === "cycle" && (d.cycleCount ?? 2) === 2);
  if (mode !== "same" && !pairTurn) {
    const sections = mode === "sections" ? diaryDesignSections(d) : [];
    const sets = mode === "unique" ? f.innerLeaves : mode === "cycle" ? Math.min(f.innerLeaves, d.cycleCount ?? 2) : Math.max(1, sections.length);
    const lines: DLine[] = [];
    for (let i = 0; i < sets; i++) {
      const leaves = sections.length ? Math.ceil(n(sections[i]?.pages) / 2) : Math.floor(f.innerLeaves / sets) + (i < f.innerLeaves % sets ? 1 : 0);
      if (!leaves) continue;
      const seg = wtSeg(d, m, leaves * f.copies, n(d.innerFront), n(d.innerBack), frontOnly);
      if (!frontOnly) seg.printMode = "b2b";
      const r = computeSegment(seg);
      if (!r.picked || !r.cost) return null;
      const c = r.cost;
      lines.push({
        seg, pick: r.picked, part: "inner", method: "loose", machine: m,
        label: mode === "unique" ? `পৃষ্ঠা সেট ${i + 1}` : sections.length ? `${String.fromCharCode(65 + i)}: ${sections[i].name || `ডিজাইন ${String.fromCharCode(65 + i)}`} (${Math.floor(n(sections[i].pages))} পৃষ্ঠা)` : `ডিজাইন ${String.fromCharCode(65 + i)}`,
        plates: r.effPlateCount, pressSheets: r.cutPieces, fullSheets: r.totalSheets,
        plateCost: c.plate, printCost: c.printing, paper: c.paper, total: r2(c.plate + c.printing + c.paper),
        perSheet: r.effectiveUpsPerPiece * r.picked.parts,
      });
    }
    return sumPart(lines, "loose", m);
  }
  const seg = wtSeg(d, m, f.innerLeaves * f.copies, n(d.innerFront), n(d.innerBack), frontOnly);
  let r = computeSegment(seg);
  if (!frontOnly && (!r.picked || !r.cost || r.wtImpossible)) {
    // Large or 1-up leaves cannot flip side-to-side (Work-and-Turn): try Work-and-Tumble, then Sheetwise.
    for (const fallback of ["wtumble", "b2b"] as const) {
      const altSeg = { ...seg, printMode: fallback };
      const altR = computeSegment(altSeg);
      if (altR.picked && altR.cost && !altR.wtImpossible) { seg.printMode = fallback; r = altR; break; }
    }
  }
  if (!r.picked || !r.cost || r.wtImpossible) return null;
  const c = r.cost;
  return sumPart([{
    seg, pick: r.picked,
    part: "inner", method: "loose", machine: m, label: `${f.innerLeaves} × ${f.copies}`,
    plates: r.effPlateCount, pressSheets: r.cutPieces, fullSheets: r.totalSheets,
    plateCost: c.plate, printCost: c.printing, paper: c.paper, total: r2(c.plate + c.printing + c.paper),
    perSheet: r.effectiveUpsPerPiece * r.picked.parts,
  }], "loose", m);
}

/** Forma-folded, all formas identical print → one plate set per forma size, sheets add up. */
function innerForma(d: DiaryState, f: DiaryFacts, m: Machine): PartResult {
  if (f.innerPages <= 0) return null;
  const frontOnly = oneSided(d.innerBack);
  const sections = diaryDesignMode(d) === "sections" ? diaryDesignSections(d) : [];
  if (sections.length) {
    const lines: DLine[] = [];
    let startPage = (f.uniquePages > 0 ? f.formaUniquePages : 0) + 1;
    for (let i = 0; i < sections.length; i++) {
      const sectionPages = Math.max(0, Math.floor(n(sections[i].pages)));
      if (!sectionPages) continue;
      const rounded = roundPages(sectionPages);
      const mi = magIn(d, m, rounded, f.copies, n(d.innerFront), n(d.innerBack), frontOnly);
      const split = formaSplit(mi, rounded);
      if (!split) return null;
      for (const { p, l } of split) {
        const plates = mi.front + mi.back;
        const plateCost = plates * mi.plateRate;
        const printCost = printCharge(plates, printBlocks(l.pressSheets, 1000), mi.printRate);
        lines.push({
          part: "inner", method: "forma", machine: m,
          label: `${String.fromCharCode(65 + i)}: ${sections[i].name || `ডিজাইন ${String.fromCharCode(65 + i)}`} (${sectionPages} পৃষ্ঠা) · ${p.size}×${p.count}`,
          plates, pressSheets: l.pressSheets, fullSheets: l.fullSheets,
          plateCost, printCost, paper: l.paper, total: r2(plateCost + printCost + l.paper), forma: l, startPage,
        });
        startPage += p.size * p.count;
      }
    }
    return sumPart(lines, "forma", m);
  }
  const mi = magIn(d, m, f.innerPages, f.copies, n(d.innerFront), n(d.innerBack), frontOnly);
  const lines: DLine[] = [];
  const split = formaSplit(mi, f.innerPages);
  if (!split) return null;
  let start = (f.uniquePages > 0 ? f.formaUniquePages : 0) + 1;
  for (const { p, l } of split) {
    const startPage = start; start += p.size * p.count;
    const mode = diaryDesignMode(d);
    // Same artwork reuses one plate on both sides. Two alternating designs (odd = A right,
    // even = B left) give every sheet side the identical A/B pattern, so one plate turned
    // (back-to-back) also works — priced both ways, cheaper kept.
    const turnable = !frontOnly && (mode === "pair" || (mode === "cycle" && (d.cycleCount ?? 2) === 2));
    const sep = mi.front + mi.back;
    const wtPlates = Math.max(mi.front, mi.back);
    const wtCost = wtPlates * mi.plateRate + printCharge(wtPlates, printBlocks(mi.back > 0 ? l.pressSheets * 2 : l.pressSheets, 1000), mi.printRate);
    const sepCost = sep * mi.plateRate + printCharge(sep, printBlocks(l.pressSheets, 1000), mi.printRate);
    const useWt = !frontOnly && (mode === "same" || (turnable && wtCost <= sepCost));
    const plates = useWt ? wtPlates
      : mode === "unique" ? (mi.front + mi.back) * p.count
      : sep;
    const perPlate = useWt && mi.back > 0 ? l.pressSheets * 2
      : mode === "unique" ? l.pressSheets / Math.max(1, p.count)
      : l.pressSheets;
    const plateCost = plates * mi.plateRate;
    const printCost = printCharge(plates, printBlocks(perPlate, 1000), mi.printRate);
    lines.push({
      part: "inner", method: "forma", machine: m,
      label: turnable && useWt ? `${p.size}×${p.count} · Work-and-Turn: A|B এক প্লেটে, পাশে উল্টে ছাপা` : `${p.size}×${p.count}`,
      plates, pressSheets: l.pressSheets, fullSheets: l.fullSheets,
      plateCost, printCost, paper: l.paper, total: r2(plateCost + printCost + l.paper), forma: l, startPage,
    });
  }
  return sumPart(lines, "forma", m);
}

/** Unique pages in formas (16/8/4), blank sides when not a multiple of 4. */
function uniqueForma(d: DiaryState, f: DiaryFacts, m: Machine): PartResult {
  if (f.uniquePages <= 0 || oneSided(d.uniBack)) return null;
  const mi = magIn(d, m, f.uniquePages, f.copies, n(d.uniFront), n(d.uniBack));
  const lines: DLine[] = [];
  const split = formaSplit(mi, f.uniquePages);
  if (!split) return null;
  let start = 1;
  for (const { p, l } of split) {
    const startPage = start; start += p.size * p.count;
    const base: DLine = {
      startPage, realPages: f.uniquePages,
      part: "unique", method: "forma", machine: m, label: `${p.size}×${p.count}`,
      plates: l.plates, pressSheets: l.pressSheets, fullSheets: l.fullSheets,
      plateCost: l.plateCost, printCost: l.printCost, paper: l.paper, total: l.total, forma: l,
    };
    // Calendar back-to-back uses one shared plate set and two passes. The month sides
    // are already all required designs, so paper/press sheets stay identical to Juri.
    const calendarMethod = d.calendar ? calendarPrintMethod(d.calendar) : undefined;
    // Back-to-back puts a leaf's front AND back on the same plate, so one plate set holds
    // half as many leaves. Use a double-size block (same leaves, half copies); if the machine
    // cannot hold it, two plate sets on the same block at half copies. A half-empty last
    // forma repeats its designs in the empty cells (fewer sheets).
    const realSides = Math.max(0, Math.min(p.size * p.count, f.uniquePages - (startPage - 1)));
    const wtCalendar = (): DLine | null => {
      const platesPer = Math.max(mi.front, mi.back);
      const opts: DLine[] = [];
      const make = (blk: FormaLine, sets: number, tag: string) => {
        const k = sets / p.count; // extra plate sets each run the same block again
        const plates = platesPer * sets;
        const plateCost = plates * mi.plateRate;
        const printCost = printCharge(platesPer, printBlocks((blk.pressSheets / p.count) * 2, 1000), mi.printRate) * sets;
        const paper = blk.paper * k;
        opts.push({ ...base, wtForma: blk, calendarRepeatPages: rep > 1 ? realSides : undefined, label: `${p.size}×${p.count} (${tag})`, plates, pressSheets: blk.pressSheets * k, fullSheets: Math.ceil(blk.fullSheets * k), plateCost, printCost, paper, total: r2(plateCost + printCost + paper) });
      };
      // repeat factor when the forma is only partly filled (e.g. 1 real leaf in a 4-page forma)
      const rep = p.count === 1 && realSides > 0 ? Math.max(1, Math.floor(p.size / realSides)) : 1;
      const big = p.size <= 8 ? costLine({ ...mi, copies: Math.ceil(mi.copies / (2 * rep)) }, p.size * 2, p.count) : null;
      if (big) make(big, p.count, "Work-and-Turn");
      const same = costLine({ ...mi, copies: Math.ceil(mi.copies / 2) }, p.size, p.count);
      if (same) make(same, p.count * (rep >= 2 ? 1 : 2), "Work-and-Turn");
      return opts.sort((a, b) => a.total - b.total)[0] ?? null;
    };
    let calWt: DLine | null = null;
    if (calendarMethod === "back-to-back") calWt = wtCalendar();
    // Juri: a half-empty last forma is cheaper back-to-back (repeat its designs in the empty cells).
    if (calendarMethod === "juri" && p.count === 1 && realSides > 0 && realSides <= p.size / 2) {
      const w = wtCalendar();
      if (w && w.total < base.total) calWt = w;
    }
    // Small diary forma: both sides on one plate on a double-size block, if cheaper.
    let wt: DLine | null = null;
    if (!d.calendar && p.size <= 8) {
      const big = costLine({ ...mi, copies: Math.ceil(mi.copies / 2) }, p.size * 2, p.count);
      if (big) {
        const platesPer = Math.max(mi.front, mi.back);
        const plates = platesPer * p.count;
        const plateCost = plates * mi.plateRate;
        const printCost = printCharge(platesPer, printBlocks((big.pressSheets / p.count) * 2, 1000), mi.printRate) * p.count;
        const total = r2(plateCost + printCost + big.paper);
        wt = { ...base, wtForma: big, label: `${p.size}×${p.count} (Work-and-Turn)`, plates, pressSheets: big.pressSheets, fullSheets: big.fullSheets, plateCost, printCost, paper: big.paper, total };
      }
    }
    lines.push(calendarMethod === "juri" ? (calWt ?? base) : calWt ?? (wt && wt.total < base.total ? wt : base));
  }
  return sumPart(lines, "forma", m);
}

/** Leaflet style: each unique leaf printed on its own (front + back on one plate, work & turn). */
function uniqueLeaflet(d: DiaryState, f: DiaryFacts, m: Machine): PartResult {
  if (f.uniqueLeaves <= 0) return null;
  const seg = wtSeg(d, m, f.copies, n(d.uniFront), n(d.uniBack), oneSided(d.uniBack));
  if (d.calendar && !oneSided(d.uniBack)) seg.printMode = calendarPrintMethod(d.calendar) === "juri" ? "b2b" : "wt";
  const r = computeSegment(seg);
  if (!r.picked || !r.cost || r.wtImpossible) return null;
  const c = r.cost, k = f.uniqueLeaves;
  return sumPart([{
    seg, pick: r.picked,
    part: "unique", method: "leaflet", machine: m, label: `${k} × ${f.copies}`, runs: k,
    plates: r.effPlateCount * k, pressSheets: r.cutPieces * k, fullSheets: r.totalSheets * k,
    plateCost: c.plate * k, printCost: c.printing * k, paper: c.paper * k, total: r2((c.plate + c.printing + c.paper) * k),
    perSheet: r.effectiveUpsPerPiece * r.picked.parts,
  }], "leaflet", m);
}

function uniqueOn(d: DiaryState, f: DiaryFacts, m: Machine): { best: PartResult; alt: PartResult } {
  // Spare sheets are added before comparing, so the cheaper method is chosen on the real price.
  const fo = withSpare(d, uniqueForma(d, f, m));
  if (d.binding === "forma" && fo) return { best: fo, alt: null };
  const le = withSpare(d, uniqueLeaflet(d, f, m));
  const opts = [fo, le].filter(Boolean) as NonNullable<PartResult>[];
  const forced = d.uniMethod ? opts.find((o) => o.method === d.uniMethod) : undefined; // set by tapping the "other way" card
  const sorted = opts.sort((a, b) => a.total - b.total);
  const best = forced ?? sorted[0] ?? null;
  return { best, alt: sorted.find((o) => o !== best) ?? null };
}

export function diaryReady(d: DiaryState) {
  const f = diaryFacts(d);
  const hasInsertPages = applyBook(d).inserts?.some((ins) => n(ins.pages) > 0 && n(ins.sheetW) > 0 && n(ins.sheetH) > 0) ?? false;
  const c = d.calendar;
  // New calendars start with blank colour boxes: wait until the shop types them (old saves always have them).
  const calColours = !c || (n(d.uniFront) > 0 && (c.kind !== "desk" && c.sides === "one" || String(d.uniBack ?? "").trim() !== ""));
  return calColours && n(d.pageW) > 0 && n(d.pageH) > 0 && f.copies > 0 && (f.innerPages > 0 || f.uniquePages > 0 || hasInsertPages) && n(d.sheetW) > 0 && n(d.sheetH) > 0;
}

/** Two-sided calendars: every machine is priced both ways (back-to-back and Juri); cheapest first. */
export function compareDiary(d0: DiaryState, machines: Machine[]): Card[] {
  const c = d0.calendar;
  if (!c || calendarApply(d0).uniBack === "0") return compareDiaryRaw(d0, machines);
  const out: Card[] = [];
  const byMethod: Record<"back-to-back" | "juri", Card[]> = { "back-to-back": [], juri: [] };
  for (const m of machines) {
    const one = [m];
    const b2b = compareDiaryRaw({ ...d0, calendar: { ...c, printMethod: "back-to-back" } }, one)[0];
    const juri = compareDiaryRaw({ ...d0, calendar: { ...c, printMethod: "juri" } }, one)[0];
    if (!b2b || !juri) continue;
    if (b2b.ok) byMethod["back-to-back"].push(b2b);
    if (juri.ok) byMethod.juri.push(juri);
    const plates = (x: Card) => x.unique?.lines.reduce((a, l) => a + l.plates, 0) ?? 0;
    const mixed = !!juri.unique?.lines.some((l) => l.wtForma);
    const allWt = !!juri.unique?.lines.length && juri.unique.lines.every((l) => l.wtForma);
    out.push({ ...b2b, key: `${m.id}|back-to-back`, method: "back-to-back", machineLabel: m.name,
      label: `${m.name} — Work-and-Turn`, methodNote: "একই প্লেটে সামনে-পিছন; পাশে উল্টে আবার ছাপা" });
    // Juri that ends up all back-to-back is the same job — show it once.
    if (!allWt || !b2b.ok) out.push({ ...juri, key: `${m.id}|juri`, method: "juri", machineLabel: m.name,
      label: mixed ? `${m.name} — Sheetwise + শেষ শিট Work-and-Turn` : `${m.name} — Sheetwise`,
      methodNote: mixed ? "ভরা শিট আলাদা প্লেটে (Sheetwise); আধা-খালি শেষ শিট এক প্লেটে (Work-and-Turn)" : "সামনের প্লেট আলাদা, পিছনের প্লেট আলাদা (Sheetwise)" });
    const pb = plates(b2b), pj = plates(juri);
    const last = out[out.length - 1];
    if (last.method === "juri" && b2b.ok && juri.ok && pj !== pb) last.plateDiff = pj - pb;
  }
  // A desk calendar can sensibly put its large and small plate groups on different presses.
  // Each DLine is already fully costed, so dynamic programming only joins contiguous groups;
  // it never changes a line's paper, plate or printing rules.
  if (c.kind === "desk") for (const method of ["back-to-back", "juri"] as const) {
    const source = byMethod[method];
    const target = roundPages(diaryFacts(d0).uniquePages);
    const at = new Map<number, { total: number; lines: DLine[] }>();
    at.set(1, { total: 0, lines: [] });
    const candidates = source.flatMap((card) => card.unique?.lines ?? []).filter((line) => !!line.forma);
    for (let page = 1; page <= target; page++) {
      const prev = at.get(page); if (!prev) continue;
      for (const line of candidates.filter((x) => (x.startPage ?? 1) === page)) {
        const next = page + (line.forma?.size ?? 0) * (line.forma?.count ?? 0);
        const total = r2(prev.total + line.total);
        const old = at.get(next);
        if (!old || total < old.total) at.set(next, { total, lines: [...prev.lines, line] });
      }
    }
    const mixed = at.get(target + 1);
    if (!mixed || new Set(mixed.lines.map((line) => line.machine.id)).size < 2) continue;
    const lines = mixed.lines;
    const machineNames = [...new Set(lines.map((line) => line.machine.name))];
    const unique: NonNullable<PartResult> = { lines, method: "forma", machine: lines[0].machine, total: mixed.total };
    out.push({
      key: `mix-${method}-${lines.map((line) => `${line.machine.id}:${line.startPage}`).join("-")}`,
      label: `${machineNames.join(" + ")} — ${method === "juri" ? "Sheetwise" : "Work-and-Turn"}`,
      method, machineLabel: machineNames.join(" + "), methodNote: "প্রতিটি শিটের ভাগ যে মেশিনে সস্তা, সেই মেশিনে ছাপা", mixed: true,
      inner: null, unique, total: mixed.total, ok: true,
    });
  }
  return out.sort((a, b) => Number(b.ok) - Number(a.ok) || a.total - b.total);
}

/** Make-ready/spoilage sheets: added to every forma (forma lines × count) or every loose printed line. */
function withSpare(d: DiaryState, p: PartResult): PartResult {
  const k = Math.max(0, Math.round(n(d.spare ?? "")));
  if (!p || !k) return p;
  const price = n(d.sheetPrice);
  const lines = p.lines.map((l) => {
    const fl = l.wtForma ?? l.forma;
    const add = k * (fl ? fl.count : l.runs ?? 1);
    const paper = r2(l.paper + add * price);
    return { ...l, fullSheets: l.fullSheets + add, paper, total: r2(l.total + add * price) };
  });
  return { ...p, lines, total: r2(lines.reduce((a, l) => a + l.total, 0)) };
}

/** Price every machine with the calendar's stored method (or ordinary diary rules). */
export function compareDiaryRaw(d0: DiaryState, machines: Machine[]): Card[] {
  const d = applyBook(d0);
  if (!diaryReady(d)) return [];
  const f = diaryFacts(d);
  const needI = f.innerPages > 0, needU = f.uniquePages > 0;
  const cards: Card[] = machines.filter((m) => m.enabled && m.w > 0 && m.h > 0).map((m) => {
    const inner = withSpare(d, d.binding === "forma" ? innerForma(d, f, m) : innerLoose(d, f, m));
    const u = uniqueOn(d, f, m);
    const ok = (!needI || !!inner) && (!needU || !!u.best);
    return { key: m.id, label: m.name, inner, unique: u.best, alt: u.alt, ok, total: r2((inner?.total ?? 0) + (u.best?.total ?? 0)) };
  });
  if (needI && needU) {
    const bi = cards.filter((c) => c.inner).sort((a, b) => a.inner!.total - b.inner!.total)[0];
    const bu = cards.filter((c) => c.unique).sort((a, b) => a.unique!.total - b.unique!.total)[0];
    const best = cards.filter((c) => c.ok).sort((a, b) => a.total - b.total)[0];
    if (bi && bu && bi.key !== bu.key) {
      const total = r2(bi.inner!.total + bu.unique!.total);
      if (!best || total < best.total - 0.5)
        cards.push({ key: `mix-${bi.key}-${bu.key}`, label: `${bi.label} + ${bu.label}`, inner: bi.inner, unique: bu.unique, alt: bu.alt, ok: true, total, mixed: true });
    }
  }
  const bookParts = isBookMode(d0) ? (d.inserts ?? []).filter((ins) => n(ins.pages) > 0) : [];
  if (bookParts.length) {
    const states = bookParts.map((ins) => insertState(d, ins));
    const per = states.map((st) => compareDiaryRaw(st, machines));
    const part = (i: number, c: Card): CardPart => ({ name: bookParts[i].name, at: bookParts[i].at, pages: n(bookParts[i].pages), state: states[i], card: c });
    const singles: Card[] = cards.filter((c) => !c.mixed).map((c) => {
      const ps = per.map((list) => list.find((x) => x.key === c.key));
      const ok = c.ok && ps.every((x) => x?.ok);
      return { ...c, parts: ps.map((x, i) => x && part(i, x)).filter(Boolean) as CardPart[], ok, total: r2(c.total + ps.reduce((a, x) => a + (x?.total ?? 0), 0)) };
    });
    const mainBest = cards.filter((c) => c.ok).sort((a, b) => a.total - b.total)[0];
    const partBest = per.map((list) => list.find((x) => x.ok));
    const out = singles;
    if (mainBest && partBest.every(Boolean)) {
      const total = r2(mainBest.total + partBest.reduce((a, x) => a + x!.total, 0));
      const names = [...new Set([...(needI || needU ? [mainBest.label] : []), ...partBest.map((x) => x!.label)])];
      const bestSingle = singles.filter((c) => c.ok).sort((a, b) => a.total - b.total)[0];
      if (names.length > 1 && (!bestSingle || total < bestSingle.total - 0.5))
        out.push({ ...mainBest, key: "mix-book", label: names.join(" + "), mixed: true, ok: true, total, parts: partBest.map((x, i) => part(i, x!)) });
    }
    return out.sort((a, b) => Number(b.ok) - Number(a.ok) || a.total - b.total);
  }
  return cards.sort((a, b) => Number(b.ok) - Number(a.ok) || a.total - b.total);
}

export function pickedCard(d: DiaryState, cards: Card[]): Card | undefined {
  const ok = cards.filter((c) => c.ok);
  if (!d.picked) return ok[0];
  // Old calendar saves stored the machine id and the method separately.
  return ok.find((c) => c.key === d.picked)
    ?? (d.calendar ? ok.find((c) => c.key === `${d.picked}|${calendarPrintMethod(d.calendar)}`) : undefined)
    ?? ok[0];
}

const methodBn = { loose: "খোলা পাতা (Work-and-Turn)", forma: "ফর্মা", leaflet: "লিফলেটের মতো আলাদা পাতা" } as const;

/** Segment result for a diary part, shaped like every other part (totals, save, PDF, quotation). */
export function computeDiarySegment(s: SegmentState, machines: Machine[] = loadMachines()): SegmentResult {
  const d = { ...emptyDiary(), ...(s.diary ?? {}) } as DiaryState;
  const card = pickedCard(d, compareDiary(d, machines));
  const empty: SegmentResult = {
    options: [], ranked: [], picked: null, resolved: [], topPlans: [], cutPieces: 0, totalSheets: 0, cost: null, sides: null, compare: null,
    effPlateCount: 0, effImpressions: 0, effBlocks: 0, autoBlocks: 0, effectiveUpsPerPiece: 0, wtImpossible: false,
  };
  if (!card) return empty;
  const extra = isBookMode(d) ? [] : computeInserts(d, machines);
  const lines = [...(card.inner?.lines ?? []), ...(card.unique?.lines ?? []),
    ...(card.parts ?? []).flatMap((p) => [...(p.card.unique?.lines ?? []), ...(p.card.inner?.lines ?? [])].map((l) => ({ ...l, label: `${p.name} ${l.label}`, paperPrice: p.state.sheetPrice }))),
    ...extra.flatMap((e) => e.lines.map((l) => ({ ...l, label: `${e.ins.name} ${l.label}`, paperPrice: e.ins.sheetPrice })))];
  const sum = (g: (l: DLine) => number) => r2(lines.reduce((a, l) => a + g(l), 0));
  const paper = sum((l) => l.paper), plate = sum((l) => l.plateCost), printing = sum((l) => l.printCost);
  const copies = diaryFacts(d).copies;
  const steps = lines.flatMap((l, i) => {
    const who = `${l.part === "inner" ? "ভেতরের পাতা" : "আলাদা পৃষ্ঠা"} — ${methodBn[l.method]} ${l.label} (${l.machine.name})`;
    const whoEn = `${l.part === "inner" ? "Inner" : "Unique"} — ${l.method} ${l.label} (${l.machine.name})`;
    return [
      { key: `p${i}`, labelBn: `${who}: প্লেট`, labelEn: `${whoEn}: plates`, formula: `${l.plates} × ${l.machine.plateRate || 0}`, value: r2(l.plateCost), isMoney: true },
      { key: `r${i}`, labelBn: `${who}: ছাপা`, labelEn: `${whoEn}: printing`, formula: `${l.plates} প্লেট`, value: r2(l.printCost), isMoney: true },
      { key: `k${i}`, labelBn: `${who}: কাগজ ${l.fullSheets} শিট`, labelEn: `${whoEn}: paper ${l.fullSheets} sheets`, formula: `${l.fullSheets} × ${(l as DLine & { paperPrice?: string }).paperPrice ?? (d.sheetPrice || 0)}`, value: r2(l.paper), isMoney: true },
    ];
  }) as CostResult["steps"];
  // Extra costs added by the shop on the diary/calendar part itself (lamination, binding, wiro…).
  const extraTotals = (s.extras ?? []).map((e) => ({ id: e.id, label: e.label || "বাড়তি খরচ", amount: r2(extraAmount(e, { pieces: copies, sheets: lines.reduce((a, l) => a + l.fullSheets, 0), w: parseFloat(d.pageW) || 0, h: parseFloat(d.pageH) || 0 })) })).filter((e) => e.amount !== 0);
  const extrasTotal = r2(extraTotals.reduce((a, e) => a + e.amount, 0));
  const grand = r2(paper + plate + printing + extrasTotal);
  const cost: CostResult = {
    totalSheets: lines.reduce((a, l) => a + l.fullSheets, 0), cutPieces: lines.reduce((a, l) => a + l.pressSheets, 0),
    paper, plate, printing, chargeTotals: [], chargesTotal: 0, cutting: 0, extraTotals, extrasTotal,
    grandTotal: grand, perPiece: copies > 0 ? Math.round((grand / copies) * 1000) / 1000 : 0,
    steps: [...steps, ...extraTotals.map((e) => ({ key: `x-${e.id}`, labelBn: e.label, labelEn: e.label, formula: "", value: e.amount, isMoney: true }))] as CostResult["steps"],
  };
  return { ...empty, cost, cutPieces: cost.cutPieces, totalSheets: cost.totalSheets, effPlateCount: lines.reduce((a, l) => a + l.plates, 0) };
}

/** Plain cutting/press instruction for one line (screen uses bn, PDF uses ascii English). */
export function diaryCutText(d: DiaryState, l: DLine, bn: boolean): string {
  const sw = n(d.sheetW), sh = n(d.sheetH), x = bn ? "×" : " x ", a = bn ? " → " : " -> ";
  const unit = readUnit(), F = (v: number) => formatIn(v, unit), U = UNIT_LABEL_SHORT[unit];
  const frontOnly = (l.part === "inner" && oneSided(d.innerBack)) || (l.part === "unique" && oneSided(d.uniBack)) || l.seg?.printMode === "single";
  if (l.forma) {
    const fl = l.forma, pc = l.wtForma ? l.wtForma.piece : fl.piece;
    const cut = pieceCutText(pc, bn);
    const pairWt = l.label.includes("Work-and-Turn");
    const innerMethod = frontOnly
      ? (bn ? "একপাশে ছাপা — পিছন খালি; কাগজ ঘোরাবেন না" : "single-side print — back blank; do not turn the sheet")
      : diaryDesignMode(d) === "same"
        ? (bn ? "Work-and-Turn — সামনে-পিছন একই প্লেট, শিট উল্টে" : "Work-and-Turn — same plate front and back, sheet flipped")
        : pairWt
          ? (bn ? `${diaryDesignLabel(d, true)}, Work-and-Turn (A|B এক প্লেটে, পাশে উল্টে ছাপা)` : `${diaryDesignLabel(d, false)}, Work-and-Turn (A|B on one plate, side-to-side flip)`)
          : diaryDesignMode(d) === "unique"
            ? (bn ? "প্রতিটি পৃষ্ঠা আলাদা প্লেট-লে-আউট (Sheetwise)" : "unique plate layout for every page (Sheetwise)")
            : (bn ? `${diaryDesignLabel(d, true)}, Sheetwise (সামনে-পিছন আলাদা প্লেট)` : `${diaryDesignLabel(d, false)}, Sheetwise (separate front/back plates)`);
    return bn
      ? `ফুল শিট ${F(sw)}${x}${F(sh)} ${U}${a}${cut}${a}${l.wtForma ? `${fl.size} পৃষ্ঠা এক প্লেটে সামনে-পিছন (Work-and-Turn)` : l.part === "inner" ? `${fl.size} পৃষ্ঠার ফর্মা × ${fl.count} (${innerMethod})` : `${fl.size} পৃষ্ঠার ফর্মা × ${fl.count} (Sheetwise: সামনে-পিছন আলাদা প্লেট)`}${a}${l.fullSheets.toLocaleString("en-US")} ফুল শিট কিনবেন (${l.machine.name})`
      : `Sheet ${F(sw)}${x}${F(sh)} ${U}${a}${cut}${a}${l.wtForma ? `${fl.size} pages front+back on one plate (Work-and-Turn)` : l.part === "inner" ? `${fl.size}-page forma x ${fl.count} (${innerMethod})` : `${fl.size}-page forma x ${fl.count} (Sheetwise: separate front/back plates)`}${a}buy ${l.fullSheets} full sheets (${l.machine.name})`;
  }
  const p = l.pick; if (!p) return "";
  const per = l.perSheet ?? p.upsPerSheet;
  const cut = p.parts > 1 ? (bn ? `${p.parts} ভাগ (${F(p.pieceW)}${x}${F(p.pieceH)} ${U})` : `${p.parts} parts (${F(p.pieceW)}${x}${F(p.pieceH)} ${U})`) : (bn ? "না কেটে পুরোটা" : "no cut");
  const looseMethod = frontOnly
    ? `${a}${bn ? "একপাশে ছাপা — পিছন খালি; কাগজ ঘোরাবেন না" : "single-side print — back blank; do not turn the sheet"}`
    : l.seg?.printMode === "wtumble"
      ? `${a}${bn ? "Work-and-Tumble (2-Gripper)" : "Work-and-Tumble (2-Gripper)"}`
      : l.seg?.printMode === "b2b"
        ? `${a}${bn ? "Sheetwise (আলাদা প্লেট)" : "Sheetwise (separate plates)"}`
        : "";
  return bn
    ? `ফুল শিট ${F(sw)}${x}${F(sh)} ${U}${a}${cut}${a}এক ফুল শিটে ${per} পাতা${a}${l.fullSheets.toLocaleString("en-US")} ফুল শিট কিনবেন (${l.machine.name})${looseMethod}`
    : `Sheet ${F(sw)}${x}${F(sh)} ${U}${a}${cut}${a}${per} leaves per full sheet${a}buy ${l.fullSheets} full sheets (${l.machine.name})${looseMethod}`;
}

/** Extra paper inside the book (e.g. art paper leaves between offset pages). Priced on its own paper; main diary untouched. */
export type DiaryInsert = {
  name: string; pages: string; at: string; sheetW: string; sheetH: string; sheetPrice: string;
  front: string; back: string; distinct: boolean;
  /** Custom-book part artwork (derived from book order); missing keeps old distinct/same behaviour. */
  designMode?: "same" | "pair" | "cycle" | "unique"; cycleCount?: 2 | 3 | 4;
};
export const emptyInsert = (d: DiaryState): DiaryInsert => ({ name: "আর্ট পেপার", pages: "4", at: "", sheetW: d.sheetW, sheetH: d.sheetH, sheetPrice: "", front: "4", back: "4", distinct: true });

export function insertState(d: DiaryState, ins: DiaryInsert): DiaryState {
  const p = String(Math.max(0, Math.floor(n(ins.pages))));
  return {
    ...d, calendar: undefined, book: undefined, inserts: undefined, binding: "loose", unit: "pages", innerOnly: true, picked: "", uniMethod: "",
    sheetW: ins.sheetW, sheetH: ins.sheetH, sheetPrice: ins.sheetPrice,
    unique: ins.distinct ? p : "0", total: ins.distinct ? "0" : p,
    uniFront: ins.front, uniBack: ins.back, innerFront: ins.front, innerBack: ins.back,
    ...(ins.designMode ? {
      // Custom-book parts are bound with the book (sewn parts fold into formas); old inserts stay loose leaves.
      binding: d.binding,
      unique: ins.designMode === "unique" ? p : "0", total: ins.designMode === "unique" ? "0" : p,
      designMode: ins.designMode === "unique" ? "unique" : ins.designMode, cycleCount: ins.cycleCount, designSections: undefined, pageNumbers: false,
    } : {}),
  };
}

export type InsertResult = { ins: DiaryInsert; card?: Card; lines: DLine[]; total: number };
export function computeInserts(d0: DiaryState, machines: Machine[]): InsertResult[] {
  const d = applyBook(d0);
  return (d.inserts ?? []).map((ins) => {
    const card = pickedCard(insertState(d, ins), compareDiary(insertState(d, ins), machines));
    const lines = card ? [...(card.unique?.lines ?? []), ...(card.inner?.lines ?? [])] : [];
    return { ins, card, lines, total: card?.total ?? 0 };
  });
}

/** Book order: main paper (paper = -1) and insert papers (paper = insert index), page counts in reading order.
 *  Optional name/front/back/design make a fully custom book: a part whose own values differ from its paper's
 *  defaults is priced as its own group (same paper+colours+design anywhere in the book share one group). */
export type BookPart = {
  pages: string; paper: number; name?: string; front?: string; back?: string;
  /** How the shop enters this part; pricing always receives pages. */
  unit?: "pages" | "leaves";
  designMode?: "same" | "pair" | "cycle" | "unique"; cycleCount?: 2 | 3 | 4;
  /** Equal ids deliberately reuse plates; different ids never merge. */
  designId?: string;
  /** "front" = only the front of each leaf is printed (back blank, single-side run). */
  sides?: "both" | "front";
};

type PartKey = { paper: number; front: string; back: string; design: string; mode?: BookPart["designMode"]; cycle?: 2 | 3 | 4 };
const t = (v?: string) => (v ?? "").trim();
export const bookPartPages = (x: BookPart) => Math.max(0, Math.floor(n(x.pages))) * (x.unit === "leaves" ? 2 : 1);
function partKey(d: DiaryState, x: BookPart): PartKey | null {
  const custom = t(x.front) !== "" || t(x.back) !== "" || !!x.designMode || t(x.designId) !== "" || x.sides === "front";
  if (!custom) return null;
  const ins = x.paper >= 0 ? d.inserts?.[x.paper] : undefined;
  if (x.paper >= 0 && !ins) return null;
  const baseF = x.paper < 0 ? t(d.innerFront) || "1" : t(ins!.front) || "1";
  const baseB = x.paper < 0 ? t(d.innerBack) || "1" : t(ins!.back) || "1";
  const rawMode = x.paper < 0 ? (d.designMode === "sections" ? "same" : d.designMode ?? "same") : ins!.distinct ? "unique" : "same";
  const baseMode = rawMode === "pair" ? "cycle" : rawMode;
  const baseCycle = rawMode === "pair" ? 2 : x.paper < 0 && rawMode === "cycle" ? d.cycleCount ?? 2 : undefined;
  const front = t(x.front) || baseF, back = x.sides === "front" ? "0" : t(x.back) || baseB;
  const mode = x.designMode ?? baseMode;
  const cycle = mode === "cycle" ? x.cycleCount ?? baseCycle ?? 2 : undefined;
  const identity = t(x.designId);
  if (!identity && front === baseF && back === baseB && mode === baseMode && (mode !== "cycle" || cycle === baseCycle)) return null;
  return { paper: x.paper, front, back, design: `${mode}${cycle ?? ""}|${identity}`, mode, cycle };
}

/** When a book order exists, main inner pages and each insert's pages come from it (sum of its parts). */
export function applyBook(d0: DiaryState): DiaryState {
  const d = calendarApply(d0);
  const b = d.book;
  const sectionPages = diaryDesignSections(d).reduce((a, x) => a + Math.max(0, Math.floor(n(x.pages))), 0);
  if (!b?.length) return sectionPages > 0 ? { ...d, unit: "pages", innerOnly: true, total: String(sectionPages) } : d;
  const pg = bookPartPages;
  const keys = b.map((x) => partKey(d, x));
  const sumOf = (p: number) => b.reduce((a, x, k) => a + (x.paper === p && !keys[k] ? pg(x) : 0), 0);
  const ranges = bookRanges(d);
  const groups = new Map<string, { k: PartKey; pages: number; names: string[]; at: string[] }>();
  b.forEach((x, k) => {
    const key = keys[k]; if (!key || !pg(x)) return;
    const id = `${key.paper}|${key.front}|${key.back}|${key.design}`;
    const g = groups.get(id) ?? { k: key, pages: 0, names: [], at: [] };
    g.pages += pg(x);
    const nm = t(x.name); if (nm && !g.names.includes(nm)) g.names.push(nm);
    const r = ranges.find((rr) => rr.part === k); if (r) g.at.push(`${r.from}–${r.to}`);
    groups.set(id, g);
  });
  const derived: DiaryInsert[] = [...groups.values()].map((g) => {
    const src = g.k.paper >= 0 ? d.inserts![g.k.paper] : undefined;
    return {
      name: g.names.join(" + ") || (src?.name ?? "মূল কাগজ") + ` (${g.k.front}/${g.k.back} রং)`,
      pages: String(g.pages), at: g.at.join(", "),
      sheetW: src?.sheetW ?? d.sheetW, sheetH: src?.sheetH ?? d.sheetH, sheetPrice: src?.sheetPrice ?? d.sheetPrice,
      front: g.k.front, back: g.k.back, distinct: g.k.mode === "unique", designMode: g.k.mode, cycleCount: g.k.cycle,
    };
  });
  return {
    ...d, unit: "pages", innerOnly: true, total: String(sumOf(-1)),
    inserts: [
      ...(d.inserts ?? []).map((ins, i) => ({ ...ins, pages: String(sumOf(i)), at: ranges.filter((r) => r.paper === i && (r.part === undefined || !keys[r.part])).map((r) => `${r.from}–${r.to}`).join(", ") })),
      ...derived,
    ],
  };
}

export type BookRange = { paper: number; name: string; from: number; to: number; part?: number };
export function bookRanges(d: DiaryState): BookRange[] {
  const out: BookRange[] = [];
  const u = Math.max(0, Math.floor(n(d.unique)));
  let p = 1;
  if (u > 0) { out.push({ paper: -2, name: "শুরুর আলাদা", from: 1, to: u }); p = u + 1; }
  (d.book ?? []).forEach((x, part) => {
    const k = bookPartPages(x);
    if (!k) return;
    out.push({ paper: x.paper, part, name: (x.name ?? "").trim() || (x.paper < 0 ? "মূল কাগজ" : d.inserts?.[x.paper]?.name || "অন্য কাগজ"), from: p, to: p + k - 1 });
    p += k;
  });
  return out;
}

/** Binder instruction (ascii-friendly English for PDF, Bangla for screen). */
export function bookOrderText(d: DiaryState, bn: boolean): string {
  const r = bookRanges(d);
  if (!r.length) return "";
  return r.map((x) => bn ? `${x.name} ${x.from}–${x.to}` : `${x.paper === -2 ? "Unique" : x.paper < 0 ? "Main paper" : (d.inserts?.[x.paper]?.name || "Other paper")} p.${x.from}-${x.to}`).join(bn ? " | " : " | ");
}
