import CostLinesEditor from "@/components/press/CostLinesEditor";
import { costLineAmount } from "@/lib/press/costLine";
import { useI18n } from "@/lib/i18n";
// Diary / notebook part — lives inside "এই অর্ডারের হিসাবগুলো" (first part), Magazine-style steps.
// The software compares every enabled machine and keeps the cheapest picked; tap another card to change.
import { useMemo } from "react";
import { Check, Plus, X } from "lucide-react";
import FormaSheet from "@/components/magazine/FormaSheet";
import PresetSelect from "@/components/press/PresetSelect";
import CalendarStep from "@/components/press/CalendarStep";
import PaperMachineBox from "@/components/press/PaperMachineBox";
import { StepBox } from "@/components/press/StepUI";
import SheetPlan from "@/components/press/SheetPlan";
import UnitInput from "@/components/UnitInput";
import { useUnit } from "@/lib/useUnit";
import { formatIn, UNIT_LABEL_SHORT } from "@/lib/units";
import ProductionSummary from "@/components/press/ProductionSummary";
import { useMachines } from "@/lib/magazine/machines";
import { usePresetLists, paperSheetPrice } from "@/lib/settings/presets";
import { newId, num, type SegmentState } from "@/lib/press/segment";
import { trimPaperNote } from "@/lib/magazine/forma";
import { calendarApply, calendarCutText, calendarPrintBatches, calendarLineMethod, calendarPressGuide, calendarSideLabel, deskCalendarSides, deskCalendarTitle, deskMonthsPerSide, compareDiary, diaryFacts, diaryReady, emptyDiary, pickedCard, diaryCutText, computeInserts, emptyInsert, insertState, applyBook, bookRanges, diaryDesignMode, diaryDesignLabel, diaryDesignSpec, diaryPageDesign, designSectionRanges, diaryDesignSections, sameArtworkColour, type BookPart, type DesignSection, type DiaryInsert, type DiaryState, type PartResult, type DLine } from "@/lib/diary/compute";

type Props = { s: SegmentState; bn: boolean; upd: (p: Partial<SegmentState>) => void; onCopies?: (c: string) => void };

const money = (v: number) => `৳${(Math.round(v * 100) / 100).toLocaleString("en-US")}`;
const int = (v: number) => Math.round(v).toLocaleString("en-US");
const clean = (v: string) => v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[^\d.]/g, "");
const methodL = (m: DLine["method"], cal = false) =>
  cal ? (m === "forma" ? "এক শিটে কয়েকটা আলাদা পাতা একসাথে, তারপর কেটে আলাদা" : "প্রতিটা পাতা আলাদা ছাপা (এক শিটে একই পাতার কয়েক কপি)")
  : m === "loose" ? "পাতা কেটে আলাদা — এক প্লেটে সামনে-পিছন, কাগজ উল্টে দুবার ছাপা"
  : m === "forma" ? "ফর্মা করে (সামনে ছেপে কাগজ ঘুরিয়ে পিছনে)" : "প্রতিটা পাতা আলাদা প্লেটে";

function CalendarFullSheet({ sheetW, sheetH, cutsX, cutsY, pieceW, pieceH }: { sheetW: number; sheetH: number; cutsX: number; cutsY: number; pieceW: number; pieceH: number }) {
  const { unit } = useUnit();
  const u = UNIT_LABEL_SHORT[unit];
  const scale = 220 / Math.max(sheetW, sheetH, 1);
  const sw = sheetW * scale, sh = sheetH * scale, pw = pieceW * scale, ph = pieceH * scale;
  return (
    <figure className="rounded-lg border-2 border-border bg-background p-3">
      <p className="mb-2 text-sm font-bold">1. ফুল শিট কত ভাগে কাটবেন</p>
      <svg viewBox={`-18 -18 ${sw + 28} ${sh + 28}`} className="mx-auto w-full max-w-lg">
        <rect width={sw} height={sh} className="fill-muted/40 stroke-foreground" strokeWidth="1" />
        {Array.from({ length: Math.min(cutsX * cutsY, 36) }, (_, i) => {
          const c = i % cutsX, r = Math.floor(i / cutsX);
          return <rect key={i} x={c * pw} y={r * ph} width={pw} height={ph} className="fill-primary/10 stroke-primary" strokeWidth="0.8" />;
        })}
        <text x={sw / 2} y={-6} textAnchor="middle" fontSize="7" className="fill-foreground">{formatIn(sheetW, unit)} {u}</text>
        <text x={-7} y={sh / 2} textAnchor="middle" fontSize="7" className="fill-foreground" transform={`rotate(-90 -7 ${sh / 2})`}>{formatIn(sheetH, unit)} {u}</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs font-semibold">ফুল শিট {formatIn(sheetW, unit)}×{formatIn(sheetH, unit)} {u} → {cutsX * cutsY} টুকরা → প্রতি টুকরা {formatIn(pieceW, unit)}×{formatIn(pieceH, unit)} {u}</figcaption>
    </figure>
  );
}

export default function DiaryPart({ s, bn, upd, onCopies }: Props) {
  const d: DiaryState = { ...emptyDiary(), ...(s.diary ?? {}) };
  const set = (patch: Partial<DiaryState>) => {
    const nd = { ...d, ...patch };
    upd({ diary: nd, qty: nd.copies });
    if (patch.copies !== undefined) onCopies?.(patch.copies);
  };
  const machines = useMachines();
  const { sizes, papers } = usePresetLists();
  const { lang } = useI18n();
  const f = diaryFacts(d);
  const cal = !!d.calendar;
  const calOne = cal && calendarApply(d).uniBack === "0";
  const calMonths = cal ? (d.calendar?.kind === "desk" ? deskCalendarSides(d.calendar).length : Math.max(0, Math.floor(Number(d.calendar?.leaves) || 0)) * (calOne ? 1 : 2)) : 0;
  const ready = diaryReady(d);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const cards = useMemo(() => compareDiary(d, machines), [JSON.stringify(d), machines]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const extras = useMemo(() => computeInserts(d, machines), [JSON.stringify(d), machines]);
  const extraTotal = extras.reduce((a, e) => a + e.total, 0);
  const inserts = d.inserts ?? [];
  const setIns = (i: number, p: Partial<DiaryInsert>) => set({ inserts: inserts.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  const book = d.book ?? [];
  const hasBook = book.length > 0;
  const setBook = (b: BookPart[]) => set({ book: b });
  const nextDesignId = (parts = book) => {
    const used = new Set(parts.map((x) => x.designId).filter(Boolean));
    for (let i = 0; i < 26; i++) { const id = String.fromCharCode(65 + i); if (!used.has(id)) return id; }
    return newId().slice(0, 6).toUpperCase();
  };
  const paperTitle = (paper: number) => {
    const p = paper < 0 ? { name: "প্রধান কাগজ", sheetW: d.sheetW, sheetH: d.sheetH, sheetPrice: d.sheetPrice } : inserts[paper];
    if (!p) return "কাগজ বাছুন";
    const size = p.sheetW && p.sheetH ? `${p.sheetW}×${p.sheetH}` : "মাপ দেওয়া নেই";
    const price = p.sheetPrice ? `৳${p.sheetPrice}/শিট` : "দাম দেওয়া নেই";
    return `${p.name || `কাগজ ${paper + 2}`} — ${size}, ${price}`;
  };
  const startCustomBook = () => {
    const sections = diaryDesignMode(d) === "sections" ? diaryDesignSections(d) : [];
    let parts: BookPart[];
    if (sections.length) {
      parts = sections.map((x, i) => ({ pages: x.pages, paper: -1, name: x.name, designMode: "same", designId: String.fromCharCode(65 + i) }));
    } else {
      parts = [];
      const uniquePages = Math.max(0, Math.floor(num(d.unique)));
      if (uniquePages) parts.push({ pages: String(uniquePages), paper: -1, name: "শুরুর আলাদা পৃষ্ঠা", front: d.uniFront, back: d.uniBack, designMode: "unique", designId: "U1" });
      if (Math.max(0, Math.floor(num(d.total)))) parts.push({ pages: d.total, paper: -1, name: "মূল পৃষ্ঠা", designMode: diaryDesignMode(d) === "pair" ? "pair" : diaryDesignMode(d) === "cycle" ? "cycle" : diaryDesignMode(d) === "unique" ? "unique" : "same", cycleCount: d.cycleCount, designId: diaryDesignMode(d) === "unique" ? "U2" : "A" });
    }
    set({ book: parts.length ? parts : [{ pages: "", paper: -1, name: "নতুন ভাগ", designMode: "same", designId: "A" }], unique: "0", designMode: "same", designSections: undefined, pageNumbers: false });
  };
  const delIns = (i: number) => set({
    inserts: inserts.filter((_, j) => j !== i),
    book: hasBook ? book.filter((x) => x.paper !== i).map((x) => (x.paper > i ? { ...x, paper: x.paper - 1 } : x)) : d.book,
  });
  const stopBook = () => { const a = applyBook(d); set({ book: undefined, total: a.total, inserts: a.inserts }); };
  const ranges = bookRanges(applyBook(d));
  const designSections = d.designSections ?? [];
  const sectionRanges = designSectionRanges(d);
  const setDesignSections = (sections: DesignSection[]) => set({ designSections: sections });
  const startSections = () => set({ designMode: "sections", pageNumbers: false, designSections: diaryDesignSections(d).length ? diaryDesignSections(d) : [{ name: "মূল ডিজাইন", pages: d.total }] });
  const tone = (p: number) => p === -2 ? "bg-accent text-accent-foreground" : p < 0 ? "bg-muted text-foreground" : ["bg-primary text-primary-foreground", "bg-primary/60 text-primary-foreground", "bg-accent/70 text-accent-foreground"][p % 3];
  const okCards = cards.filter((c) => c.ok);
  const best = okCards[0];
  const chosen = pickedCard(d, cards);
  const costCtx = { pieces: f.copies, sheets: [...(chosen?.inner?.lines ?? []), ...(chosen?.unique?.lines ?? []), ...extras.flatMap((e) => e.lines)].reduce((x, l) => x + l.fullSheets, 0), w: num(d.pageW), h: num(d.pageH) };
  const extrasAdded = s.extras.reduce((a, e) => a + costLineAmount(e, costCtx), 0);
  const noRate = machines.filter((m) => m.enabled && (!parseFloat(m.plateRate) || !parseFloat(m.printRate))).map((m) => m.name);

  const inp = "h-10 w-24 rounded-md border-2 border-border bg-background px-2.5 text-base outline-none focus:border-primary";
  const field = (k: keyof DiaryState, label: string, ph = "", w = "w-24") => (
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      {label}
      <input className={`${inp} ${w} text-foreground`} inputMode="decimal" value={d[k] as string} placeholder={ph}
        onChange={(e) => set({ [k]: clean(e.target.value) } as Partial<DiaryState>)} />
    </label>
  );
  const sameInnerColour = diaryDesignMode(d) === "same" ? sameArtworkColour(d.innerFront, d.innerBack) : null;
  const chip = (on: boolean) => `rounded-xl border-2 px-3 py-2 text-left text-sm ${on ? "border-primary bg-primary/10 font-bold" : "border-border bg-background hover:bg-muted/50"}`;

  const lineBox = (l: DLine) => {
    const rate = parseFloat(l.machine.printRate) || 0;
    const blocks = rate > 0 && l.plates > 0 ? Math.round(l.printCost / (l.plates * rate)) : 0;
    const price = parseFloat(d.sheetPrice) || 0;
    return (
      <div key={`${l.part}-${l.label}`} className="rounded-lg bg-muted/40 p-3 text-sm space-y-1">
        <p className="font-semibold">{cal && l.part === "unique" && l.forma ? `এক শিটে ${(l.wtForma ?? l.forma).size / 2} পাতা × ${l.forma.count} রকম শিট` : l.forma ? `${l.forma.size} পৃষ্ঠার ফর্মা × ${l.forma.count}` : l.method === "leaflet" ? `${l.label.split(" × ")[0]} পাতা, প্রতিটা ${int(f.copies)} কপি` : `${l.label.split(" × ")[0]} পাতা × ${int(f.copies)} কপি = ${int(f.innerLeaves * f.copies)} পাতা`} <span className="text-xs font-normal text-muted-foreground">· {l.machine.name} মেশিন</span></p>
        <p>• কাগজ: {int(l.fullSheets)} ফুল শিট × {money(price)} = <b>{money(l.paper)}</b> <span className="text-xs text-muted-foreground">(মেশিনে {int(l.pressSheets)} শিট)</span></p>
        <p>• প্লেট: {l.plates}টা × {money(parseFloat(l.machine.plateRate) || 0)} = <b>{money(l.plateCost)}</b></p>
        <p>• ছাপা: {l.plates} প্লেট × {blocks} হাজার × {money(rate)} = <b>{money(l.printCost)}</b></p>
        <p className="text-right font-bold">{money(l.total)}</p>
      </div>
    );
  };
  const partBlock = (p: PartResult, title: string) => p && (
    <div className="space-y-2">
      <p className="font-bold">{title} <span className="text-xs font-normal text-muted-foreground">— {methodL(p.method, cal)}</span></p>
      {p.lines.map(lineBox)}
    </div>
  );

  const picture = (l: DLine, small = false) => {
    if (l.forma) {
      const last = l.part === "unique" && l.realPages ? l.realPages : undefined;
      const sheet = <FormaSheet size={l.forma.size} block={l.forma.block} piece={l.forma.piece} small={small} startPage={l.startPage ?? 1} lastPage={last} wt={!!l.wtForma} cellLabel={l.part === "inner" ? (p) => diaryPageDesign(d, p, lang === "bn") : undefined} />;
      if (!l.wtForma) return sheet;
      const wp = l.wtForma.piece;
      return (
        <div className="space-y-2">
          {!small && <p className="rounded-lg border-2 border-accent/40 bg-accent/10 px-3 py-2 text-xs font-semibold">{lang === "bn" ? `ব্যাক টু ব্যাক (একই প্লেট): মেশিনের টুকরা ${wp.pieceW}×${wp.pieceH} — সামনে আর পিছনের পাতা একই প্লেটে পাশাপাশি বসবে। প্রথমে ছাপুন, কাগজ উল্টে একই প্লেটে আবার ছাপুন, তারপর মাঝ বরাবর কেটে ভাঁজ করুন।` : `Back-to-back (same plates): machine piece ${wp.pieceW}x${wp.pieceH} — front and back pages sit side by side on the same plate. Print, turn the paper, print again with the same plate, then cut down the middle and fold.`}</p>}
          {sheet}
        </div>
      );
    }
    if (!l.seg || !l.pick) return null;
    const g = l.seg, p = l.pick;
    return (
      <SheetPlan sheetW={num(g.sheetW)} sheetH={num(g.sheetH)} cutsX={p.cutsX} cutsY={p.cutsY} pieceW={p.pieceW} pieceH={p.pieceH}
        cols={p.cols} rows={p.rows} prodW={num(g.prodW)} prodH={num(g.prodH)} rotated={p.rotated}
        gripper={num(g.gripper)} margin={num(g.margin)} gap={num(g.gap)} machineW={num(g.machineW)} machineH={num(g.machineH)}
        upsPerPiece={p.upsPerPiece} wastePct={p.wastePct} bn mode={g.printMode ?? "single"} />
    );
  };
  const layoutLine = (l: DLine) => {
    if (cal && l.part === "unique") return calLayout(l);
    const per = l.perSheet ?? l.pick?.upsPerSheet ?? 0;
    return (
      <div key={`${l.part}-${l.label}`} className="space-y-2 rounded-xl border-2 border-border p-3">
        <p className="font-bold">
          {l.part === "unique" ? (d.calendar ? `ক্যালেন্ডারের ${f.uniqueLeaves} পাতা` : `শুরুর আলাদা ${f.uniquePages} পৃষ্ঠা`) : diaryDesignLabel(d, lang === "bn")}
          {l.forma && <> — {l.forma.size} পৃষ্ঠার ফর্মা{l.forma.count > 1 ? <span className="text-primary"> × {l.forma.count} বার{l.part === "inner" ? ", একই প্লেট" : ""}</span> : ""}</>}
        </p>
        <p className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm font-semibold break-words">{diaryCutText(d, l, lang === "bn")}</p>
        <div className="max-w-3xl mx-auto overflow-hidden">{picture(l)}</div>
        <p className="text-xs text-muted-foreground">
          {l.forma
            ? (l.part === "inner" && l.forma.count > 1 ? `ছবিতে প্রথম ফর্মা (পৃষ্ঠা ${l.startPage} থেকে)। ` : "") + (l.wtForma ? "একই প্লেটে ছাপুন, কাগজ উল্টে আবার একই প্লেটে ছাপুন, মাঝ বরাবর কেটে দুই কপি পাবেন, তারপর ভাঁজ করুন।" : (l.part === "inner" && diaryDesignMode(d) === "same" ? "সব পাতা একই ছাপা, তাই একটা প্লেটেই হবে: সামনে ছেপে শিট উল্টে ওই প্লেটেই পিছনে ছাপুন, তারপর ভাঁজ করুন।" : l.part === "inner" ? "A/B/C/D চিহ্ন অনুযায়ী ডিজাইন বসান; সামনে ও পিছনের আলাদা প্লেট দিয়ে ছেপে তারপর ভাঁজ করুন।" : "সামনে ছেপে কাগজ ঘুরিয়ে পিছনে ছাপুন, তারপর ভাঁজ করুন।"))
            : l.method === "leaflet"
              ? `সামনে ছেপে কাগজ উল্টে আবার ছাপুন, কেটে নিন। এভাবে ${f.uniqueLeaves}টা পাতা আলাদা আলাদা ছাপা হবে।`
              : `সামনে ছেপে কাগজ উল্টে আবার ছাপুন, তারপর কেটে এক শিট থেকে ${per}টা পাতা।`}
        </p>
      </div>
    );
  };
  const calendarLines = chosen?.unique?.lines ?? [];
  const calLayout = (l: DLine) => {
    const leaves = f.uniqueLeaves, sides = calOne ? leaves : leaves * 2;
    const desk = d.calendar?.kind === "desk";
    const deskSides = desk && d.calendar ? deskCalendarSides(d.calendar) : [];
    const deskCustom = desk && d.calendar ? deskMonthsPerSide(d.calendar) === 0 : false;
    const steps = calOne
      ? `সামনে ছাপুন → কেটে আলাদা পাতা করুন → মাসের ক্রমে সাজিয়ে ${desk ? "রিং করুন" : "বাঁধাই করুন"}। পিছন খালি থাকবে।`
      : desk
        ? "সামনে ছাপুন → কাগজ উল্টে উল্টো দিকের নকশা ছাপুন → কেটে শিটের ক্রমে সাজান → রিং করে স্ট্যান্ডে বসান।"
        : "সামনে ছাপুন → কাগজ উল্টে পিছনে ছাপুন → কেটে আলাদা পাতা করুন → মাসের ক্রমে সাজিয়ে বাঁধাই।";
    const calLabel = (p: number) => calendarSideLabel(d, p, true);
    const leafLabel = (p: number) => `পাতা ${Math.ceil(p / 2)}`;
    let head = "", list: string[] = [], pics: React.ReactNode = null;
    if (l.forma) {
      const fl = l.forma, size = fl.size, per = size / 2, start = l.startPage ?? 1;
      const real = l.realPages ?? f.uniquePages;
      head = `এক শিটে ${per}টা পাতা বসবে → ${fl.count} রকম শিট, প্রতি রকমে আলাদা প্লেট।`;
      list = Array.from({ length: fl.count }, (_, k) => {
        const a = start + k * size, b = Math.min(real, a + size - 1);
        const la = Math.ceil(a / 2), lb = Math.ceil(b / 2);
        return `শিট ${k + 1}: পাতা ${la}–${lb} (মাস ${a}–${Math.min(b, calMonths)}${b > calMonths ? " + টপ শিট" : ""})`;
      });
      pics = Array.from({ length: fl.count }, (_, k) => (
        <div key={k} className="space-y-1 rounded-lg border-2 border-border p-2">
          <p className="text-sm font-bold">শিট {k + 1}</p>
          {l.wtForma && <p className="text-xs font-semibold text-accent-foreground">ব্যাক টু ব্যাক: একটাই প্লেট—বাম অর্ধেকে সামনের মাস, ডান অর্ধেকে পিছনের মাস; ছেপে কাগজ উল্টে একই প্লেটে আবার ছাপুন।</p>}
          <FormaSheet size={size} block={fl.block} piece={fl.piece} startPage={start + k * size} lastPage={real} repeatPages={l.calendarRepeatPages} wt={!!l.wtForma} cellLabel={calLabel} subLabel={leafLabel} calendar calendarMethod={calendarLineMethod(l)} />
        </div>
      ));
    } else {
      const per = l.perSheet ?? l.pick?.upsPerSheet ?? 0;
      head = `প্রতিটা পাতা আলাদা ছাপা: এক শিটে একই পাতার ${per} কপি → এভাবে ${leaves}টা পাতা ${leaves} বার আলাদা ছাপা।`;
      pics = picture(l);
    }
    if (desk) {
      const batches = calendarPrintBatches(d, l);
      const firstBatch = calendarLines.slice(0, Math.max(0, calendarLines.indexOf(l))).reduce((sum, line) => sum + calendarPrintBatches(d, line).length, 0);
      const totalBatches = calendarLines.reduce((sum, line) => sum + calendarPrintBatches(d, line).length, 0);
      const copies = int(f.copies);
      const months = (pages: number[]) => pages.length ? pages.map((p) => calendarSideLabel(d, p, true)).join(", ") : "পিছন খালি";
      const formaPiece = l.wtForma?.piece ?? l.forma?.piece;
      const fullSheet = formaPiece
        ? <CalendarFullSheet sheetW={num(d.sheetW)} sheetH={num(d.sheetH)} cutsX={formaPiece.cutsX} cutsY={formaPiece.cutsY} pieceW={formaPiece.rawW ?? formaPiece.pieceW} pieceH={formaPiece.rawH ?? formaPiece.pieceH} />
        : picture(l);
      return (
        <div key={`${l.part}-${l.label}`} className="space-y-3 rounded-xl border-2 border-border p-3">
          {firstBatch === 0 && <>
            <p className="text-lg font-extrabold">{deskCustom ? `${leaves} শিটের ডেস্ক ক্যালেন্ডার → প্রতিটি শিটের সামনে-পিছনে ছাপা` : `ডেস্ক ক্যালেন্ডার: ${d.calendar ? deskCalendarTitle(d.calendar, true) : ""} → ১২ মাস দুই দিকেই দেখা যাবে`} → মোট {leaves}টি আসল শিট</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {Array.from({ length: leaves }, (_, sheet) => {
                const front = deskSides[sheet * 2];
                const back = deskSides[sheet * 2 + 1];
                return <div key={sheet} className="overflow-hidden rounded-lg border-2 border-primary/50 bg-background">
                  <p className="bg-primary/10 px-3 py-2 text-sm font-extrabold">আসল শিট {sheet + 1}</p>
                  <div className="grid grid-cols-2 gap-2 p-2 text-center text-xs font-bold">
                    <div className="flex min-h-20 items-center justify-center rounded border-2 border-border bg-primary/5 p-2"><span>সামনে{!deskCustom && <><br />{front?.bn ?? "খালি"}</>}</span></div>
                    <div className="flex min-h-20 items-center justify-center rounded border-2 border-border bg-accent/10 p-2"><span className="rotate-180">পিছনে{!deskCustom && <><br />{back?.bn ?? "খালি"}</>}</span></div>
                  </div>
                  <p className="px-2 pb-2 text-center text-[11px] text-muted-foreground">পেছনের নকশা ১৮০° উল্টো বসবে; রিং করার পর সোজা দেখা যাবে</p>
                </div>;
              })}
            </div>
          </>}
          <p className="rounded-lg border-2 border-primary/40 bg-primary/10 px-3 py-2 text-sm font-bold">
            প্রতিটি রকম শিট {copies} কপি করে বানাবেন। নিচে মেশিনে কত শিট চালাবেন দেওয়া আছে।
          </p>
          <div className="space-y-2">
            {fullSheet}
            <p className="text-center text-sm font-bold">2. প্রতিটি টুকরায় মাস যেভাবে বসবে</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {batches.map((batch, k) => (
              <div key={batch.number} className="overflow-hidden rounded-lg border-2 border-primary/50 bg-background">
                <div className="flex flex-wrap items-center justify-between gap-1 bg-primary/10 px-3 py-2">
                  <b>শিট {firstBatch + batch.number}</b>
                  <b className="text-primary">মেশিনে {int(batch.pressSheets)} শিট</b>
                </div>
                <div className="space-y-1 px-3 py-2 text-sm">
                  <p className="font-semibold">এই শিট {copies} ক্যালেন্ডারের জন্য মেশিনে {int(batch.pressSheets)} বার চলবে</p>
                  <p><b>সামনের নকশা:</b> {months(batch.front)}</p>
                  <p><b>পিছনের নকশা:</b> {months(batch.back)}</p>
                </div>
                {l.forma && <div className="border-t-2 border-border p-2">
                  <FormaSheet size={l.forma.size} block={l.forma.block} piece={l.forma.piece} startPage={(l.startPage ?? 1) + k * l.forma.size} lastPage={l.realPages ?? f.uniquePages} repeatPages={l.calendarRepeatPages} wt={!calOne && !!l.wtForma} cellLabel={calLabel} subLabel={leafLabel} calendar hideBack={calOne} calendarMethod={calendarLineMethod(l)} />
                </div>}
                {!l.forma && <div className="border-t-2 border-border p-2">{picture(l)}</div>}
              </div>
            ))}
          </div>
          <p className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm font-semibold break-words">{calendarCutText(d, l, true)}</p>
          {!calOne && <p className="rounded-lg border-2 border-accent/40 bg-accent/10 px-3 py-2 text-sm font-semibold">{calendarPressGuide(d.calendar, true, calendarLineMethod(l))}</p>}
          <p className="rounded-lg bg-muted/50 px-3 py-2 text-sm font-semibold">{steps}</p>
        </div>
      );
    }
    return (
      <div key={`${l.part}-${l.label}`} className="space-y-3 rounded-xl border-2 border-border p-3">
        <p className="font-bold">ক্যালেন্ডারের {leaves} পাতা, {calOne ? "শুধু সামনে" : "সামনে-পিছনে"} = {sides} ডিজাইন</p>
        <p className="rounded-lg border-2 border-primary/40 bg-primary/10 px-3 py-2 text-sm font-semibold">{head}</p>
        {list.length > 0 && <ul className="space-y-0.5 text-sm">{list.map((t) => <li key={t}>• {t}</li>)}</ul>}
        <p className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm font-semibold break-words">{calendarCutText(d, l, true)}</p>
        {!calOne && <p className="rounded-lg border-2 border-accent/40 bg-accent/10 px-3 py-2 text-sm font-semibold">{calendarPressGuide(d.calendar, true, calendarLineMethod(l))}</p>}
        <p className="text-xs text-muted-foreground">{calOne ? "ছবিতে প্রতিটি ঘর একই পাতার সামনের নকশা; পিছন খালি থাকবে।" : "ছবিতে প্রতিটা ঘরে বড় করে মাস, নিচে কোন পাতা। একই পাতার সামনে আর পিছনের মাস একই পাতা নম্বরে থাকে।"}</p>
        <div className="mx-auto max-w-3xl space-y-3 overflow-hidden">{pics}</div>
        <p className="rounded-lg bg-muted/50 px-3 py-2 text-sm font-semibold">{steps}</p>
      </div>
    );
  };
  const allLines = chosen ? [...calendarLines, ...(chosen.inner?.lines ?? [])] : [];
  const sumL = (g: (l: DLine) => number) => allLines.reduce((a, l) => a + g(l), 0);

  return (
    <div className="mb-6 space-y-4">
      {d.calendar ? <CalendarStep d={d} set={set} bn={lang === "bn"} /> : (
      <StepBox n={1} title="ডাইরির তথ্য" hint="পাতার মাপ, মোট পৃষ্ঠা, কপি আর বাঁধাই দিন">
        <div className="space-y-4">
          <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-end">
            <PresetSelect label="পাতার মাপ — প্রচলিত মাপ" options={sizes.map((z) => ({ id: z.id, label: z.name, w: z.w, h: z.h }))}
              w={d.pageW} h={d.pageH} onPick={(o) => set({ pageW: String(o.w), pageH: String(o.h) })}
              onW={(v) => set({ pageW: clean(v) })} onH={(v) => set({ pageH: clean(v) })} />
            <fieldset className="min-w-0 space-y-2 sm:w-auto">
              <legend className="text-xs text-muted-foreground">{d.unit === "pages" && d.innerOnly !== false ? "ভেতরের সংখ্যা ও ধরন" : "মোট সংখ্যা ও ধরন"}</legend>
              <div className="grid grid-cols-2 overflow-hidden rounded-md border-2 border-border sm:w-40">
                {(["pages", "leaves"] as const).map((u) => (
                  <button key={u} type="button" aria-pressed={d.unit === u} onClick={() => set({ unit: u })}
                    className={`min-h-11 px-3 text-sm font-bold touch-manipulation ${d.unit === u ? "bg-primary text-primary-foreground" : "bg-background text-foreground"}`}>
                    {u === "pages" ? "পৃষ্ঠা" : "পাতা"}
                  </button>
                ))}
              </div>
              <input aria-label={d.unit === "pages" ? "মোট পৃষ্ঠা" : "মোট পাতা"} type="text" className={`${inp} h-12 w-full text-foreground sm:w-40`} inputMode="numeric"
                value={hasBook ? applyBook(d).total : d.total} disabled={hasBook} title={hasBook ? "নিচের বইয়ের ক্রম থেকে আসছে" : undefined}
                placeholder={d.unit === "pages" ? "64" : "25"} onChange={(e) => set({ total: clean(e.target.value) })} />
              {hasBook && <button type="button" className="min-h-10 w-full rounded-md border-2 border-primary px-3 text-xs font-bold text-primary touch-manipulation sm:w-40" onClick={stopBook}>সরাসরি সংখ্যা লিখুন</button>}
            </fieldset>
            {field("copies", "কপি (কত ডাইরি)", "250")}
          </div>
          <p className="text-xs text-muted-foreground">{d.unit === "pages" ? "শুধু ভেতরের একই ছাপার পৃষ্ঠা লিখুন — শুরুর আলাদা পৃষ্ঠা নিচে আলাদা দিন। 1 পাতা = 2 পৃষ্ঠা।" : "পাতা = শুধু একই ছাপার পাতা (1 পাতা = সামনে + পিছনে 2 পৃষ্ঠা)। আলাদা পৃষ্ঠা নিচে আলাদা দিন।"}</p>

          <div>
            <p className="mb-1 text-sm font-semibold">বাঁধাই কেমন?</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <button type="button" className={chip(d.binding === "loose")} onClick={() => set({ binding: "loose" })}>
                <span className="block">স্পাইরাল / ওয়্যারো / প্যাড-গাম</span>
                <span className="block text-xs font-normal text-muted-foreground">প্রতিটা পাতা আলাদা কেটে সাজানো হয়</span>
              </button>
              <button type="button" className={chip(d.binding === "forma")} onClick={() => set({ binding: "forma" })}>
                <span className="block">সেলাই / গ্লু (ফর্মা ভাঁজ)</span>
                <span className="block text-xs font-normal text-muted-foreground">পাতা ফর্মায় ভাঁজ হয়; একই ছাপার ফর্মায় প্লেট একবারই লাগে</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              শুরুতে কয় পৃষ্ঠা আলাদা ছাপা?
              <input className={`${inp} text-foreground`} inputMode="numeric" value={d.unique} placeholder="0" onChange={(e) => set({ unique: clean(e.target.value) })} />
            </label>
            <div className="flex flex-wrap gap-1 pb-1">
              {[0, 2, 3, 4, 5, 8].map((p) => (
                <button key={p} type="button" onClick={() => set({ unique: String(p) })}
                  className={`rounded border-2 px-2 py-1 text-xs font-semibold ${Number(d.unique || 0) === p ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}>
                  {p === 0 ? "নেই" : p}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {sameInnerColour !== null ? <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              ভেতরের পৃষ্ঠা — কয় রং
              <input className={`${inp} w-24 text-foreground`} inputMode="decimal" value={sameInnerColour} placeholder="1"
                onChange={(e) => { const value = clean(e.target.value); set({ innerFront: value, innerBack: value }); }} />
            </label> : <>
              {field("innerFront", "ভেতরের পৃষ্ঠা — সামনে কয় রং", "1", "w-24")}
              {field("innerBack", "ভেতরের পৃষ্ঠা — পিছনে কয় রং (0 = খালি)", "1", "w-28")}
            </>}
            {f.uniquePages > 0 && <>
              {field("uniFront", "আলাদা পৃষ্ঠা — সামনে রং", "4", "w-20")}
              {field("uniBack", "আলাদা পৃষ্ঠা — পিছনে রং", "4", "w-20")}
            </>}
          </div>

          <div className="space-y-2 rounded-xl border-2 border-border p-3">
            <p className="text-sm font-bold">{lang === "bn" ? "ভেতরের পাতার ডিজাইন কেমন?" : "What is the inner-page design pattern?"}</p>
            {!hasBook && <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {([
                ["same", lang === "bn" ? "সব পৃষ্ঠায় একই ডিজাইন" : "Same design on every page", lang === "bn" ? "সাধারণ লাইন/গ্রাফ; সামনে-পিছনে একই ছাপা" : "Standard rules/grid; identical artwork front and back"],
                ["cycle", lang === "bn" ? "কয়েকটা ডিজাইন পালা করে আসে" : "A few designs take turns", lang === "bn" ? "ক্যাশবুক (বাম জমা, ডান খরচ), হাজিরা, প্ল্যানার" : "Cashbook (left in, right out), attendance, planner"],
                ["sections", lang === "bn" ? "আলাদা ভাগে আলাদা ডিজাইন" : "Different designs by book section", lang === "bn" ? "শুরু, মাঝ ও শেষের ভাগে আলাদা ছাপা" : "Different artwork in beginning, middle and ending sections"],
                ["unique", lang === "bn" ? "প্রতিটি পৃষ্ঠা আলাদা" : "Every page is different", lang === "bn" ? "তারিখ, ক্যালেন্ডার বা প্রতিটি পৃষ্ঠায় আলাদা তথ্য" : "Dates, calendars or different information on every page"],
              ] as const).map(([mode, title, hint]) => (
                <button key={mode} type="button" className={chip(diaryDesignMode(d) === mode || (mode === "cycle" && diaryDesignMode(d) === "pair"))} onClick={() => mode === "sections" ? startSections() : set(mode === "cycle" ? { designMode: (d.cycleCount ?? 2) === 2 ? "pair" : "cycle", pageNumbers: false } : mode === "same" ? { designMode: "same", pageNumbers: false, innerBack: d.innerFront } : { designMode: mode, pageNumbers: mode === "unique" ? d.pageNumbers : false })}>
                  <span className="block font-semibold">{title}</span><span className="block text-xs font-normal text-muted-foreground">{hint}</span>
                </button>
              ))}
            </div>}
            {!hasBook && (diaryDesignMode(d) === "cycle" || diaryDesignMode(d) === "pair") && (() => {
              const bnL = lang === "bn";
              const count = diaryDesignMode(d) === "pair" ? 2 : (d.cycleCount ?? 2);
              const strip = (x: 2 | 3 | 4) => {
                const mock = { ...d, designMode: x === 2 ? "pair" as const : "cycle" as const, cycleCount: x, pageNumbers: false };
                return Array.from({ length: x === 2 ? 4 : x * 2 }, (_, i) => ({ p: i + 1, l: diaryPageDesign(mock, i + 1, false).split(" ")[0] }));
              };
              return (
                <div className="space-y-2 rounded-lg border-2 border-primary/30 bg-primary/5 p-3">
                  <p className="text-sm font-bold">{bnL ? "কয়টা আলাদা ডিজাইন?" : "How many different designs?"}</p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {([2, 3, 4] as const).map((x) => (
                      <button key={x} type="button" className={chip(count === x)}
                        onClick={() => set(x === 2 ? { designMode: "pair", cycleCount: 2 } : { designMode: "cycle", cycleCount: x })}>
                        <span className="block font-semibold">{bnL ? `${x}টা ডিজাইন` : `${x} designs`}</span>
                        <span className="mt-1 flex flex-wrap gap-1">
                          {strip(x).map(({ p, l }) => (
                            <span key={p} className="flex w-8 flex-col items-center rounded border-2 border-border bg-background py-0.5 text-[10px] font-normal leading-tight">
                              <span className="text-muted-foreground">{bnL ? "পৃষ্ঠা" : "page"} {p}</span><b className="text-sm text-primary">{l}</b>
                            </span>
                          ))}
                          <span className="self-center text-xs text-muted-foreground">…</span>
                        </span>
                        <span className="mt-1 block text-[11px] font-normal text-muted-foreground">
                          {bnL
                            ? x === 2
                              ? "পৃষ্ঠা 1, 3, 5, 7… = A · পৃষ্ঠা 2, 4, 6, 8… = B"
                              : x === 3
                                ? "পৃষ্ঠায় A → B → C ক্রম বারবার আসবে"
                                : "পৃষ্ঠায় A → B → C → D ক্রম বারবার আসবে"
                            : x === 2
                              ? "Pages 1, 3, 5, 7… = A · pages 2, 4, 6, 8… = B"
                              : x === 3
                                ? "Pages repeat in the order A → B → C"
                                : "Pages repeat in the order A → B → C → D"}
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">{bnL ? "একই ২/৩/৪টি ডিজাইন পরের পৃষ্ঠাগুলোতেও এই ক্রমে বারবার আসে—এটি ‘প্রতিটি পৃষ্ঠা আলাদা’ নয়।" : "The same 2/3/4 designs repeat on later pages in this order—this is not ‘every page is different’."}</p>
                </div>
              );
            })()}
            {!hasBook && diaryDesignMode(d) === "sections" && (
              <div className="space-y-3 rounded-lg border-2 border-primary/30 bg-primary/5 p-3">
                <div><p className="text-sm font-bold">{lang === "bn" ? "ডিজাইনের ভাগ" : "Design sections"}</p><p className="text-xs text-muted-foreground">{lang === "bn" ? "একই কাগজে শুরু, মাঝ বা শেষের আলাদা ছাপা লিখুন—প্রতিটি ভাগের প্লেট আলাদা ধরা হবে।" : "Add each contiguous artwork section on the same paper; each section gets its own plates."}</p></div>
                {(designSections.length ? designSections : diaryDesignSections(d)).map((section, i, list) => (
                  <div key={i} className="flex flex-wrap items-end gap-2 rounded-md border-2 border-border bg-background p-2">
                    <b className="self-center text-primary">{String.fromCharCode(65 + i)}</b>
                    <label className="flex min-w-44 flex-1 flex-col gap-1 text-xs text-muted-foreground">ডিজাইনের নাম
                      <input className={`${inp} w-full text-foreground`} maxLength={60} value={section.name} placeholder="যেমন: শুরুর তথ্য" onChange={(e) => setDesignSections(list.map((x, j) => j === i ? { ...x, name: e.target.value.slice(0, 60) } : x))} />
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-muted-foreground">কত পৃষ্ঠা
                      <input className={`${inp} w-24 text-foreground`} inputMode="numeric" value={section.pages} placeholder="8" onChange={(e) => setDesignSections(list.map((x, j) => j === i ? { ...x, pages: clean(e.target.value) } : x))} />
                    </label>
                    <button type="button" disabled={i === 0} aria-label="উপরে নিন" className="h-10 rounded border-2 border-border px-3 disabled:opacity-40" onClick={() => { const next = [...list]; [next[i - 1], next[i]] = [next[i], next[i - 1]]; setDesignSections(next); }}>↑</button>
                    <button type="button" disabled={i === list.length - 1} aria-label="নিচে নিন" className="h-10 rounded border-2 border-border px-3 disabled:opacity-40" onClick={() => { const next = [...list]; [next[i + 1], next[i]] = [next[i], next[i + 1]]; setDesignSections(next); }}>↓</button>
                    <button type="button" disabled={list.length === 1} aria-label="ভাগ মুছুন" className="h-10 rounded border-2 border-destructive/50 px-3 text-destructive disabled:opacity-40" onClick={() => setDesignSections(list.filter((_, j) => j !== i))}>✕</button>
                  </div>
                ))}
                <button type="button" className="rounded-md border-2 border-dashed border-primary px-3 py-2 text-sm font-semibold text-primary" onClick={() => setDesignSections([...(designSections.length ? designSections : diaryDesignSections(d)), { name: "", pages: "" }])}>+ আরেক ডিজাইনের ভাগ</button>
                {sectionRanges.length > 0 && <div className="flex flex-wrap overflow-hidden rounded-md border-2 border-border bg-background text-xs font-semibold">
                  {sectionRanges.map((x) => <span key={x.code} className="border-r border-border px-3 py-2"><b className="text-primary">{x.code}:</b> {x.name || `ডিজাইন ${x.code}`} {x.from}–{x.to}</span>)}
                </div>}
              </div>
            )}
            {!hasBook && <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={!!d.pageNumbers} onChange={(e) => set({ pageNumbers: e.target.checked, ...(e.target.checked ? { designMode: "unique" } : {}) })} /> {lang === "bn" ? "প্রতিটি পৃষ্ঠায় ক্রমিক পৃষ্ঠা নম্বর আছে" : "Every page has a serial page number"}</label>}
            {!hasBook && d.pageNumbers && <p className="text-xs font-semibold text-destructive">{lang === "bn" ? "পৃষ্ঠা নম্বর বদলায়, তাই প্রতিটি পৃষ্ঠা আলাদা ডিজাইন হিসেবে হিসাব হবে।" : "Page numbers change, so every page is priced as different artwork."}</p>}
            <label className="block text-xs text-muted-foreground">{lang === "bn" ? "ডিজাইনার/প্রেসের নির্দেশ (ঐচ্ছিক)" : "Designer/press instruction (optional)"}
              <textarea className="mt-1 min-h-12 w-full rounded-md border-2 border-border bg-background p-2 text-sm text-foreground outline-none focus:border-primary" value={d.specialInstruction ?? ""} onChange={(e) => set({ specialInstruction: e.target.value })} placeholder={lang === "bn" ? "লোগোর অবস্থান, মার্জিন, নম্বর শুরু বা অন্য দরকারি নির্দেশ" : "Logo position, margin, starting number or another production note"} />
            </label>
            <p className="rounded-lg bg-primary/5 px-3 py-2 text-xs font-semibold">{diaryDesignSpec(d, lang === "bn")}</p>
          </div>

          <div className="space-y-3 rounded-xl border-2 border-primary/40 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><p className="font-bold">বইয়ের পৃষ্ঠাগুলো সাজান</p><p className="text-xs text-muted-foreground">শুরু থেকে শেষ পর্যন্ত কোন অংশে কত পৃষ্ঠা, কোন কাগজ ও কেমন ডিজাইন হবে লিখুন।</p></div>
              {!hasBook
                ? <button type="button" className="min-h-11 rounded-md border-2 border-primary px-3 py-2 text-sm font-bold text-primary" onClick={startCustomBook}>কাস্টম বই চালু করুন</button>
                : <button type="button" className="min-h-11 rounded-md border-2 border-border px-3 py-2 text-sm" onClick={stopBook}>কাস্টম তালিকা বন্ধ করুন</button>}
            </div>
            {hasBook && <>
              <p className="rounded-md bg-primary/5 px-3 py-2 text-xs font-semibold">মোট {book.reduce((a, x) => a + Math.max(0, Math.floor(num(x.pages))), 0)} পৃষ্ঠা — নিচে সংখ্যা লিখলেই পৃষ্ঠা-ক্রম নিজে তৈরি হবে।</p>
              <div className="space-y-3">
                {book.map((b, j) => {
                  const ids = [...new Set(book.map((x) => x.designId).filter((x): x is string => !!x))];
                  const earlierIds = [...new Set(book.slice(0, j).map((x) => x.designId).filter((x): x is string => !!x))];
                  const modeValue = b.designMode === "cycle" ? `cycle${b.cycleCount ?? 2}` : b.designMode ?? "same";
                  const partFront = b.front?.trim() || d.innerFront || "1";
                  const partBack = b.back?.trim() || d.innerBack || "1";
                  const partSameColour = modeValue === "same" ? sameArtworkColour(partFront, partBack) : null;
                  const range = ranges.find((x) => x.part === j);
                  return <div key={j} className="space-y-3 rounded-lg border-2 border-border bg-background p-3">
                    <div className="flex items-center justify-between gap-2"><b className="text-primary">ভাগ {j + 1}</b><div className="flex gap-1">
                      <button type="button" aria-label="ভাগ নকল করুন" title="ভাগ নকল করুন" className="h-10 rounded border-2 border-border px-3" onClick={() => setBook([...book.slice(0, j + 1), { ...b }, ...book.slice(j + 1)])}>নকল</button>
                      <button type="button" aria-label="ভাগ মুছুন" className="h-10 rounded border-2 border-destructive/50 px-3 text-destructive" onClick={() => setBook(book.filter((_, k) => k !== j))}>✕</button>
                    </div></div>
                    <div className="grid gap-2 sm:grid-cols-[minmax(10rem,1fr)_7rem_minmax(10rem,1fr)]">
                      <label className="text-xs text-muted-foreground">অংশের নাম<input className={`${inp} mt-1 w-full text-foreground`} value={b.name ?? ""} placeholder="যেমন: সাধারণ লাইন" onChange={(ev) => setBook(book.map((x, k) => k === j ? { ...x, name: ev.target.value } : x))} /></label>
                      <label className="text-xs text-muted-foreground">কত পৃষ্ঠা<input className={`${inp} mt-1 w-full text-foreground`} inputMode="numeric" value={b.pages} placeholder="20" onChange={(ev) => setBook(book.map((x, k) => k === j ? { ...x, pages: clean(ev.target.value) } : x))} /></label>
                      <label className="text-xs text-muted-foreground">কাগজ<select className={`${inp} mt-1 w-full text-foreground`} value={b.paper} onChange={(ev) => setBook(book.map((x, k) => k === j ? { ...x, paper: Number(ev.target.value) } : x))}><option value={-1}>{paperTitle(-1)}</option>{inserts.map((_, k) => <option key={k} value={k}>{paperTitle(k)}</option>)}</select></label>
                    </div>
                    <p className="rounded-md bg-muted px-3 py-2 text-xs font-semibold">{range ? `পৃষ্ঠা ${range.from}–${range.to}` : "পৃষ্ঠা সংখ্যা লিখুন"} · {paperTitle(b.paper)}</p>
                    <div className={`grid gap-2 ${partSameColour !== null ? "sm:grid-cols-[7rem_minmax(11rem,1fr)_minmax(9rem,1fr)]" : "sm:grid-cols-[5.5rem_5.5rem_minmax(11rem,1fr)_minmax(9rem,1fr)]"}`}>
                      {partSameColour !== null ? <label className="text-xs text-muted-foreground">কয় রং<input className={`${inp} mt-1 w-full text-foreground`} inputMode="numeric" value={partSameColour} placeholder="1" onChange={(ev) => { const value = clean(ev.target.value); setBook(book.map((x, k) => k === j ? { ...x, front: value, back: value } : x)); }} /></label> : <>
                        <label className="text-xs text-muted-foreground">সামনে রং<input className={`${inp} mt-1 w-full text-foreground`} inputMode="numeric" value={b.front ?? ""} placeholder={d.innerFront || "1"} onChange={(ev) => setBook(book.map((x, k) => k === j ? { ...x, front: clean(ev.target.value) } : x))} /></label>
                        <label className="text-xs text-muted-foreground">পিছনে রং<input className={`${inp} mt-1 w-full text-foreground`} inputMode="numeric" value={b.back ?? ""} placeholder={d.innerBack || "1"} onChange={(ev) => setBook(book.map((x, k) => k === j ? { ...x, back: clean(ev.target.value) } : x))} /></label>
                      </>}
                      <label className="text-xs text-muted-foreground">ডিজাইন কেমন<select className={`${inp} mt-1 w-full text-foreground`} value={modeValue} onChange={(ev) => { const v = ev.target.value; const mode = v.startsWith("cycle") ? "cycle" : v as BookPart["designMode"]; const cycleCount = v.startsWith("cycle") ? Number(v.slice(5)) as 2 | 3 | 4 : undefined; const colour = b.front?.trim() || d.innerFront || "1"; setBook(book.map((x, k) => k === j ? { ...x, designMode: mode, cycleCount, ...(mode === "same" ? { front: colour, back: colour } : {}), designId: mode === "unique" ? (x.designId?.startsWith("U") ? x.designId : `U${j + 1}`) : x.designId || nextDesignId() } : x)); }}><option value="same">একই ডিজাইন বারবার</option><option value="cycle2">2টি ডিজাইন পালা করে</option><option value="cycle3">3টি ডিজাইন পালা করে</option><option value="cycle4">4টি ডিজাইন পালা করে</option><option value="unique">প্রতিটি পৃষ্ঠা আলাদা</option></select></label>
                      <label className="text-xs text-muted-foreground">ডিজাইনটি কি নতুন?<select className={`${inp} mt-1 w-full text-foreground`} value={earlierIds.includes(b.designId ?? "") ? b.designId : "__new"} onChange={(ev) => { const value = ev.target.value === "__new" ? nextDesignId(book.filter((_, k) => k !== j)) : ev.target.value; setBook(book.map((x, k) => k === j ? { ...x, designId: value } : x)); }}><option value="__new">নতুন ডিজাইন</option>{earlierIds.map((id) => <option key={id} value={id}>আগের ডিজাইন {id} আবার</option>)}</select></label>
                    </div>
                    <div className="flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{partSameColour !== null ? "একই ছাপা সব পৃষ্ঠায় বারবার হবে" : "পিছনে 0 = ওই ভাগের পিছন খালি"}</span><div className="flex gap-1"><button type="button" disabled={j === 0} className="h-10 rounded border-2 border-border px-3 disabled:opacity-40" onClick={() => { const next = [...book]; [next[j - 1], next[j]] = [next[j], next[j - 1]]; setBook(next); }}>↑</button><button type="button" disabled={j === book.length - 1} className="h-10 rounded border-2 border-border px-3 disabled:opacity-40" onClick={() => { const next = [...book]; [next[j + 1], next[j]] = [next[j], next[j + 1]]; setBook(next); }}>↓</button></div></div>
                  </div>;
                })}
              </div>
              <div className="space-y-2 rounded-lg border-2 border-accent/40 p-3">
                <div><p className="text-sm font-bold">অন্য কাগজ যোগ করুন</p><p className="text-xs text-muted-foreground">প্রধান কাগজের বাইরে আর কোনো কাগজ থাকলে তার নাম, শিটের মাপ ও দাম দিন।</p></div>
                {inserts.map((ins, i) => <div key={i} className="space-y-2 rounded-md border-2 border-border p-2">
                  <div className="grid gap-2 sm:grid-cols-[minmax(9rem,1fr)_8rem_auto]">
                    <label className="text-xs text-muted-foreground">কাগজ বাছুন<select className={`${inp} mt-1 w-full text-foreground`} value="" onChange={(ev) => { const pp = papers.find((x) => x.id === ev.target.value); if (pp) setIns(i, { name: pp.name || ins.name, sheetW: String(pp.w), sheetH: String(pp.h), sheetPrice: paperSheetPrice(pp) || ins.sheetPrice }); }}><option value="">নিজের কাগজ লিখুন</option>{papers.map((pp) => <option key={pp.id} value={pp.id}>{pp.name} — {pp.w}×{pp.h}</option>)}</select></label>
                    <label className="text-xs text-muted-foreground">কাগজের নাম<input className={`${inp} mt-1 w-full text-foreground`} value={ins.name} onChange={(ev) => setIns(i, { name: ev.target.value })} /></label>
                    <button type="button" className="min-h-10 self-end rounded border-2 border-destructive/50 px-3 text-xs text-destructive" onClick={() => delIns(i)}>কাগজ মুছুন</button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <label className="text-xs text-muted-foreground">শিট চওড়া<UnitInput className={`${inp} mt-1 w-full text-foreground`} value={ins.sheetW} onChange={(value) => setIns(i, { sheetW: value })} /></label>
                    <label className="text-xs text-muted-foreground">শিট লম্বা<UnitInput className={`${inp} mt-1 w-full text-foreground`} value={ins.sheetH} onChange={(value) => setIns(i, { sheetH: value })} /></label>
                    <label className="text-xs text-muted-foreground">প্রতি শিট ৳<input className={`${inp} mt-1 w-full text-foreground`} inputMode="decimal" value={ins.sheetPrice} onChange={(ev) => setIns(i, { sheetPrice: clean(ev.target.value) })} /></label>
                  </div>
                </div>)}
                <button type="button" className="min-h-11 rounded-md border-2 border-dashed border-accent px-3 py-2 text-sm font-semibold text-accent-foreground" onClick={() => set({ inserts: [...inserts, emptyInsert(d)] })}>+ অন্য কাগজ যোগ করুন</button>
              </div>
              <button type="button" className="min-h-11 rounded-md border-2 border-dashed border-primary px-3 py-2 text-sm font-semibold text-primary" onClick={() => setBook([...book, { pages: "", paper: -1, name: "", designMode: "same", designId: nextDesignId() }])}>+ আরেক ভাগ</button>
              {ranges.length > 0 && <div className="flex overflow-hidden rounded-lg border-2 border-border text-[11px] font-semibold">{ranges.map((r, k) => <div key={k} className={`${tone(r.paper)} min-w-[3.5rem] border-r border-background px-1 py-1.5 text-center leading-tight`} style={{ flexGrow: r.to - r.from + 1 }}><div className="truncate">{r.name}</div><div>{r.from}–{r.to}</div></div>)}</div>}
            </>}
          </div>

          {(f.innerPages > 0 || f.uniquePages > 0) && (
            <p className="rounded-lg border-2 border-primary/30 bg-primary/5 px-3 py-2 text-sm">
              <b>{f.innerPages} পৃষ্ঠা · {diaryDesignLabel(d, true)} ({f.innerLeaves} পাতা)</b>
              {f.uniquePages > 0 && <> + <b>{f.uniquePages} পৃষ্ঠা আলাদা</b></>}
              {d.binding === "forma" ? <> · বইয়ে মোট {f.totalPages} পৃষ্ঠা</> : <> · মোট {f.innerPages + f.uniquePages} পৃষ্ঠা</>}
              {f.blankPages > 0 && <span className="text-destructive"> · {f.blankPages} পৃষ্ঠা খালি থাকবে</span>}
            </p>
          )}
        </div>
      </StepBox>
      )}

      <StepBox n={2} title="কাগজ ও মেশিন" hint="ফুল শিটের মাপ দিন; টিক দেওয়া সব মেশিনে হিসাব করে সস্তাটা বাছা হবে">
        <PaperMachineBox sheetW={d.sheetW} sheetH={d.sheetH} sheetPrice={d.sheetPrice} noRate={noRate}
          onSheet={(p) => set(Object.fromEntries(Object.entries(p).map(([k, v]) => [k, clean(String(v))])) as Partial<DiaryState>)} />
        {!ready && <p className="mt-2 text-sm text-muted-foreground">পাতার মাপ, মোট পৃষ্ঠা, কপি আর কাগজের মাপ দিলেই নিচে মেশিনের তুলনা আসবে।</p>}
      </StepBox>

      {ready && (
        <StepBox n={3} title="কোন মেশিনে ছাপবেন (সস্তা থেকে দামি)" hint="সস্তাটা নিজে বাছা আছে — অন্যটায় চাপলে নিচের হিসাব সেই মেশিনে বদলাবে">
          {noRate.length > 0 && <p className="mb-3 rounded-lg border-2 border-destructive/50 bg-destructive/5 px-3 py-2 text-sm text-destructive">এই মেশিনগুলোর প্লেট/ছাপার রেট দিন: <b>{noRate.join(", ")}</b> — ধাপ 2-এর "মেশিন আর রেট"-এ। রেট ছাড়া তুলনা ঠিক হবে না।</p>}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((c) => {
              const on = chosen?.key === c.key;
              return (
                <button key={c.key} type="button" disabled={!c.ok} onClick={() => set(c.method && d.calendar ? { picked: c.key, calendar: { ...d.calendar, printMethod: c.method } } : { picked: c.key })}
                  className={`rounded-xl border-2 p-3 text-left text-xs space-y-0.5 ${!c.ok ? "border-dashed border-border opacity-60" : on ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}>
                  <div className="flex items-center justify-between gap-1">
                    <b className="text-sm">{c.mixed ? "মিশ্র: " : ""}{c.label}</b>
                    <span className="flex gap-1">
                      {c === best && <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] text-accent-foreground">সবচেয়ে সস্তা</span>}
                      {on && <Check className="h-4 w-4 text-primary" />}
                    </span>
                  </div>
                  {c.ok ? <>
                    {c.method && <div className="text-muted-foreground">{lang === "bn" ? c.methodNote : c.method === "back-to-back" ? "Front and back on the same plates; the sheet is turned and printed again" : c.label.includes("+") ? "Full sheets on separate plates; the half-empty last sheet turned on the same plates" : "Separate front plates and back plates"}</div>}
                    {!!c.plateDiff && <div className="text-muted-foreground">{lang === "bn" ? `ব্যাক টু ব্যাকের চেয়ে ${Math.abs(c.plateDiff)}টা প্লেট ${c.plateDiff > 0 ? "বেশি" : "কম"}` : `${Math.abs(c.plateDiff)} plates ${c.plateDiff > 0 ? "more" : "fewer"} than back-to-back`}</div>}
                    {c.mixed && <div>{cal ? `ভাগ অনুযায়ী মেশিন: ${[...new Set(c.unique?.lines.map((line) => line.machine.name) ?? [])].join(" + ")}` : `ভেতরের পাতা ${c.inner?.machine.name}-তে, আলাদা পৃষ্ঠা ${c.unique?.machine.name}-তে`}</div>}
                    <div>প্লেট {[c.inner, c.unique].reduce((a, p) => a + (p?.lines.reduce((x, l) => x + l.plates, 0) ?? 0), 0)} · ফুল শিট {int([c.inner, c.unique].reduce((a, p) => a + (p?.lines.reduce((x, l) => x + l.fullSheets, 0) ?? 0), 0))}</div>
                    <div className="text-sm font-bold">{money(c.total)} <span className="text-xs font-normal text-muted-foreground">· {cal ? "প্রতি ক্যালেন্ডার" : "প্রতি ডাইরি"} {money(c.total / Math.max(1, f.copies))}</span></div>
                    {best && c !== best && <div className="text-[11px] text-destructive">{money(c.total - best.total)} বেশি</div>}
                  </> : <div className="text-muted-foreground">এই মাপের পাতা এই মেশিনে হয় না</div>}
                </button>
              );
            })}
          </div>
          {d.picked && best && chosen !== best && <button type="button" onClick={() => set({ picked: "" })} className="mt-3 rounded-lg border-2 border-primary px-3 py-1.5 text-sm font-semibold text-primary hover:bg-primary/10">{lang === "bn" ? "সবচেয়ে সস্তায় ফিরুন" : "Back to cheapest"} ({best.label}, {money(best.total)})</button>}
          {!okCards.length && <p className="mt-2 text-sm text-destructive">কোনো মেশিনে বসছে না — কাগজ বা পাতার মাপ দেখুন।</p>}
        </StepBox>
      )}


      {chosen && (
        <StepBox n={4} title={d.calendar?.kind === "desk" ? "কোন শিট কতটি ছাপাবেন" : "লে-আউট — কাগজ কীভাবে বসবে"} hint={`বাছাই: ${chosen.label}`}>
          <div className="space-y-4">
            {allLines.map(layoutLine)}
            {chosen.alt && chosen.unique && (
              <button type="button" onClick={() => set({ uniMethod: d.uniMethod ? "" : (chosen.alt!.method as "forma" | "leaflet") })}
                className="w-full rounded-xl border-2 border-dashed border-border p-3 text-left text-sm hover:bg-muted/50">
                <p className="font-semibold">{cal ? `অন্য উপায়: ${methodL(chosen.alt.method, true)}` : `আলাদা পৃষ্ঠা অন্যভাবে: ${methodL(chosen.alt.method)}`}</p>
                <p>{money(chosen.alt.total)} — {Math.abs(chosen.alt.total - chosen.unique.total) < 0.5 ? <span>একই দাম</span> : chosen.alt.total > chosen.unique.total
                  ? <span className="text-destructive">{money(chosen.alt.total - chosen.unique.total)} বেশি</span>
                  : <span className="text-primary">{money(chosen.unique.total - chosen.alt.total)} কম</span>}
                  <span className="text-xs text-muted-foreground"> · চাপলে এটাই বাছাই হবে{d.uniMethod ? " (আবার চাপলে সস্তায় ফিরবে)" : ""}</span></p>
                <div className="mt-2 max-w-sm">{chosen.alt.lines[0] && picture(chosen.alt.lines[0], true)}</div>
              </button>
            )}
            <ProductionSummary
              title={cal ? "পুরো ক্যালেন্ডারের শিট, কাটিং ও ছাপার সারাংশ" : "পুরো ডাইরির শিট, কাটিং ও ছাপার সারাংশ"}
              instruction={allLines.map((l) => cal && l.part === "unique" ? calendarCutText(d, l, true) : diaryCutText(d, l, lang === "bn")).join(" · ")}
              note={allLines.some((l) => (l.wtForma?.piece ?? l.forma?.piece)?.trimmed) ? trimPaperNote(lang === "bn") : undefined}
              stats={[
                { label: "মেশিনে ছাপার শিট", value: int(sumL((l) => l.pressSheets)) },
                { label: "মেশিনে মোট চলবে", value: int(sumL((l) => l.pressSheets * (calOne ? 1 : 2))), sub: calOne ? "শুধু সামনে" : "সামনে + পিছনে" },
                { label: "প্রয়োজনীয় ফুল শিট", value: int(sumL((l) => l.fullSheets)), sub: `${(sumL((l) => l.fullSheets) / 500).toFixed(2)} রিম` },
                { label: "মোট প্লেট", value: int(sumL((l) => l.plates)) },
                { label: "কাগজ / প্লেট / ছাপা", value: `${money(sumL((l) => l.paper))} / ${money(sumL((l) => l.plateCost))} / ${money(sumL((l) => l.printCost))}` },
                { label: "মোট", value: money(chosen.total) },
              ]}
              summary={`${int(sumL((l) => l.plates))} প্লেট · ${int(sumL((l) => l.fullSheets))} ফুল শিট · ${money(chosen.total)}`}
            />
          </div>
        </StepBox>
      )}

      {chosen && (
        <StepBox n={5} title="খরচের হিসাব" hint={`বাছাই: ${chosen.label}`} tone="price">
          <div className="space-y-4">
            {partBlock(chosen.unique, cal ? `ক্যালেন্ডারের ${f.uniqueLeaves} পাতা` : `শুরুর আলাদা ${f.uniquePages} পৃষ্ঠা`)}
            {partBlock(chosen.inner, `ভেতরের ${f.innerPages} পৃষ্ঠা · ${diaryDesignLabel(d, true)}`)}
            <div className="flex items-end justify-between border-t-2 border-primary/30 pt-3">
              <span className="text-sm text-muted-foreground">{cal ? "প্রতি ক্যালেন্ডার" : "প্রতি ডাইরি"} {money(chosen.total / Math.max(1, f.copies))}</span>
              <span className="text-2xl font-extrabold text-primary tabular-nums">{money(chosen.total)}</span>
            </div>
            {extras.filter((e) => e.card).map((e, i) => (
              <div key={i} className="flex justify-between text-sm"><span>+ {cal ? `টপ শিট (${e.ins.name}, ${e.card!.label})` : `${e.ins.name} (${e.ins.pages} পৃষ্ঠা, ${e.card!.label})`}</span><b>{money(e.total)}</b></div>
            ))}
            <div className="space-y-2 rounded-lg border-2 border-dashed border-foreground/25 p-3">
              <div className="flex items-center justify-between">
                <div><div className="text-sm font-bold">{bn ? "বাড়তি খরচ (ঐচ্ছিক)" : "Extra costs (optional)"}</div><div className="text-[11px] text-muted-foreground">{bn ? "লেমিনেশন, বাইন্ডিং, ওয়ারো, হ্যাঙ্গার, টিনিং…" : "lamination, binding, wiro, hanger, tinning…"}</div></div>
              </div>
              <CostLinesEditor lines={s.extras} onChange={(extras) => upd({ extras })} ctx={costCtx} />
              {extrasAdded > 0 && <div className="flex justify-between border-t border-foreground/15 pt-1.5 text-sm"><span>{bn ? "বাড়তি খরচ মোট" : "Extras total"}</span><b className="tabular-nums">{money(extrasAdded)}</b></div>}
            </div>
            {(extraTotal > 0 || extrasAdded > 0) && (
              <div className="flex items-end justify-between rounded-lg bg-primary/10 p-3">
                <span className="text-sm font-semibold">{cal ? "সব মিলিয়ে পুরো ক্যালেন্ডার · প্রতি ক্যালেন্ডার" : "সব মিলিয়ে পুরো ডাইরি · প্রতি ডাইরি"} {money((chosen.total + extraTotal + extrasAdded) / Math.max(1, f.copies))}</span>
                <span className="text-2xl font-extrabold text-primary tabular-nums">{money(chosen.total + extraTotal + extrasAdded)}</span>
              </div>
            )}
            {!cal && <p className="text-xs text-muted-foreground">কভার লাগলে নিচে "ছাপার অংশ" যোগ করুন — সব মোটে যোগ হবে।</p>}
          </div>
        </StepBox>
      )}
      {ready && cal && d.calendar?.top === "other" && inserts[0] && (() => {
        const ins = inserts[0], e = extras[0];
        const backOn = !(String(ins.back ?? "").trim() === "" || Number(ins.back) <= 0);
        const tf = (k: keyof DiaryInsert, label: string, w = "w-20", mode: "decimal" | "text" = "decimal") => (
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">{label}
            {mode === "decimal" && (k === "sheetW" || k === "sheetH") ? (
              <UnitInput className={`${inp} ${w} text-foreground`} value={ins[k] as string}
                onChange={(v) => setIns(0, { [k]: v } as Partial<DiaryInsert>)} />
            ) : (
              <input className={`${inp} ${w} text-foreground`} inputMode={mode} value={ins[k] as string}
                onChange={(ev) => setIns(0, { [k]: mode === "text" ? ev.target.value : clean(ev.target.value) } as Partial<DiaryInsert>)} />
            )}
          </label>
        );
        return (
          <StepBox n={6} title="টপ শিট" hint="ক্যালেন্ডারের সবার উপরের 1টা পাতা — নিজের কাগজ ও দামে আলাদা হিসাব">
            <div className="space-y-3 rounded-xl border-2 border-accent/60 p-3">
              <div className="flex flex-wrap items-end gap-3">
                <label className="flex flex-col gap-1 text-xs text-muted-foreground">প্রচলিত কাগজ
                  <select className={`${inp} w-36 text-foreground`} value="" onChange={(ev) => { const pp = papers.find((x) => x.id === ev.target.value); if (pp) setIns(0, { name: pp.name || ins.name, sheetW: String(pp.w), sheetH: String(pp.h), sheetPrice: paperSheetPrice(pp) || ins.sheetPrice }); }}>
                    <option value="">বাছুন…</option>
                    {papers.map((pp) => <option key={pp.id} value={pp.id}>{pp.name}</option>)}
                  </select>
                </label>
                {tf("name", "কাগজের নাম", "w-36", "text")}
                {tf("sheetW", "শিট চওড়া")}
                {tf("sheetH", "শিট লম্বা")}
                {tf("sheetPrice", "প্রতি শিট ৳")}
                {tf("front", "সামনে কয় রং", "w-16")}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold">পিছনেও ছাপা আছে?</span>
                <button type="button" className={chip(!backOn)} onClick={() => setIns(0, { back: "0" })}>না</button>
                <button type="button" className={chip(backOn)} onClick={() => setIns(0, { back: ins.front || "1" })}>হ্যাঁ</button>
                {backOn && tf("back", "পিছনে কয় রং", "w-16")}
              </div>
              {e?.card ? (
                <div className="space-y-2">
                  <p className="text-sm">টপ শিট: <b>{e.card.label}</b> মেশিনে, {e.lines.reduce((a, l) => a + l.plates, 0)} প্লেট, {int(e.lines.reduce((a, l) => a + l.fullSheets, 0))} ফুল শিট = <b>{money(e.total)}</b> {!backOn && <span className="text-xs text-muted-foreground">(শুধু সামনে ছাপা)</span>}</p>
                  {e.lines.map((l, k) => <p key={k} className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-semibold break-words">{calendarCutText({ ...d, calendar: undefined, sheetW: ins.sheetW, sheetH: ins.sheetH }, l, true)}</p>)}
                  {e.lines[0] && <div className="max-w-sm">{picture(e.lines[0], true)}</div>}
                </div>
              ) : <p className="text-sm text-muted-foreground">শিটের মাপ আর দাম দিলে হিসাব আসবে।</p>}
            </div>
          </StepBox>
        );
      })()}
      {ready && !cal && !hasBook && (
        <StepBox n={6} title="বইয়ের মাঝে অন্য কাগজের পাতা" hint="যেমন অফসেটের মাঝে আর্ট পেপারের পাতা — প্রতিটা কাগজ আলাদা হিসাব, সস্তা মেশিনে">
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">উপরের "ভেতরের পৃষ্ঠা"-তে শুধু মূল কাগজের পৃষ্ঠা লিখুন (যেমন অফসেট 40 + 30 = 70)। একই অন্য কাগজ কয়েক জায়গায় থাকলে একটা লাইনেই মোট পৃষ্ঠা দিন (যেমন আর্ট 4 + 4 = 8), আর "কোথায় বসবে"-তে লিখুন "40, 74 পৃষ্ঠার পরে"।</p>
            {inserts.map((ins, i) => {
              const e = extras[i];
              const lock = (k: keyof DiaryInsert) => hasBook && (k === "pages" || k === "at");
              const sw = (k: keyof DiaryInsert, label: string, w = "w-20", mode: "decimal" | "text" = "decimal") => (
                <label className="flex flex-col gap-1 text-xs text-muted-foreground">{label}
                  <input className={`${inp} ${w} text-foreground disabled:opacity-70`} inputMode={mode} disabled={lock(k)} value={(lock(k) ? e?.ins[k] : ins[k]) as string}
                    onChange={(ev) => setIns(i, { [k]: mode === "text" ? ev.target.value : clean(ev.target.value) } as Partial<DiaryInsert>)} />
                </label>
              );
              return (
                <div key={i} className="space-y-2 rounded-xl border-2 border-accent/60 p-3">
                  <div className="flex flex-wrap items-end gap-3">
                    <label className="flex flex-col gap-1 text-xs text-muted-foreground">প্রচলিত কাগজ
                      <select className={`${inp} w-36 text-foreground`} value="" onChange={(ev) => { const pp = papers.find((x) => x.id === ev.target.value); if (pp) setIns(i, { name: pp.name || ins.name, sheetW: String(pp.w), sheetH: String(pp.h), sheetPrice: paperSheetPrice(pp) || ins.sheetPrice }); }}>
                        <option value="">বাছুন…</option>
                        {papers.map((pp) => <option key={pp.id} value={pp.id}>{pp.name}</option>)}
                      </select>
                    </label>
                    {sw("name", "কাগজের নাম", "w-36", "text")}
                    {sw("pages", "মোট পৃষ্ঠা")}
                    {sw("at", "কোথায় বসবে", "w-40", "text")}
                    {sw("sheetW", "শিট চওড়া")}
                    {sw("sheetH", "শিট লম্বা")}
                    {sw("sheetPrice", "প্রতি শিট ৳")}
                    {sw("front", "সামনে রং", "w-16")}
                    {sw("back", "পিছনে রং", "w-16")}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <button type="button" className={chip(ins.distinct)} onClick={() => setIns(i, { distinct: true })}>প্রতিটা পাতা আলাদা ছবি</button>
                    <button type="button" className={chip(!ins.distinct)} onClick={() => setIns(i, { distinct: false })}>সব পাতা একই ছাপা (এক প্লেট)</button>
                    <button type="button" className="ml-auto rounded border-2 border-destructive/50 px-2 py-1 text-xs text-destructive" onClick={() => delIns(i)}>মুছুন</button>
                  </div>
                  {e?.card ? (
                    <div className="space-y-2">
                      <p className="text-sm">সবচেয়ে সস্তা: <b>{e.card.label}</b> — {e.lines.map((l) => `${l.plates} প্লেট, ${int(l.fullSheets)} ফুল শিট`).join(" + ")} = <b>{money(e.total)}</b></p>
                      {e.lines.map((l, k) => <p key={k} className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-semibold break-words">{diaryCutText(insertState(applyBook(d), e.ins), l, lang === "bn")}</p>)}
                      {e.lines[0] && <div className="max-w-sm">{picture(e.lines[0], true)}</div>}
                      {e.ins.at && <p className="text-xs text-muted-foreground">বাঁধাইয়ের সময়: {ins.name}-এর পাতা বসবে {e.ins.at}</p>}
                    </div>
                  ) : <p className="text-sm text-muted-foreground">পৃষ্ঠা, শিটের মাপ দিলে হিসাব আসবে।</p>}
                </div>
              );
            })}
            {inserts.length > 0 && !hasBook && (
              <div className="space-y-2 rounded-xl border-2 border-primary/40 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold">বইয়ের ক্রম — কোন পৃষ্ঠার পর কোন কাগজ</p>
                  <span className="text-xs text-muted-foreground">কাস্টম বই উপরের “পুরো বই ভাগ করে সাজান” থেকে চালু করুন</span>
                </div>
                <p className="text-xs text-muted-foreground">অন্য কাগজ যোগ করার পর সেটি কাস্টম বইয়ের যেকোনো ভাগে বাছতে পারবেন।</p>
              </div>
            )}
            <button type="button" className="rounded-xl border-2 border-dashed border-primary px-4 py-2 text-sm font-semibold text-primary" onClick={() => set({ inserts: [...inserts, emptyInsert(d)] })}>+ অন্য কাগজের পাতা যোগ করুন</button>
          </div>
        </StepBox>
      )}
    </div>
  );
}
