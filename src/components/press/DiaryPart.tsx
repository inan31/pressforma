import CostLinesEditor from "@/components/press/CostLinesEditor";
import { costLineAmount } from "@/lib/press/costLine";
import { useI18n } from "@/lib/i18n";
// Diary / notebook part — lives inside "এই অর্ডারের হিসাবগুলো" (first part), Magazine-style steps.
// The software compares every enabled machine and keeps the cheapest picked; tap another card to change.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Check, Copy, Plus, X } from "lucide-react";
import FormaSheet from "@/components/magazine/FormaSheet";
import PresetSelect from "@/components/press/PresetSelect";
import CalendarStep from "@/components/press/CalendarStep";
import LayoutTip from "@/components/press/LayoutTip";
import PaperMachineBox from "@/components/press/PaperMachineBox";
import PressExtrasRow from "@/components/press/PressExtrasRow";
import { StepBox } from "@/components/press/StepUI";
import SheetPlan from "@/components/press/SheetPlan";
import UnitInput from "@/components/UnitInput";
import OwnCutBox from "@/components/press/OwnCutBox";
import { quickOwnCut } from "@/lib/press/ownCutCheck";
import { useUnit } from "@/lib/useUnit";
import { formatIn, UNIT_LABEL_SHORT } from "@/lib/units";
import DetailedSummary from "@/components/press/DetailedSummary";
import { useMachines } from "@/lib/magazine/machines";
import { usePresetLists, paperSheetPrice } from "@/lib/settings/presets";
import { newId, num, type SegmentState } from "@/lib/press/segment";
import { trimPaperNote } from "@/lib/magazine/forma";
import { calendarApply, calendarCutText, calendarPrintBatches, calendarLineMethod, calendarPressGuide, calendarSideLabel, calendarCellLabel, deskCalendarSides, deskCalendarTitle, deskMonthsPerSide, compareDiary, diaryFacts, diaryReady, emptyDiary, pickedCard, diaryCutText, computeInserts, cardLines, isBookMode, type CardPart, emptyInsert, insertState, applyBook, bookPartPages, bookRanges, diaryDesignMode, diaryDesignLabel, diaryDesignSections, diaryPageDesign, sameArtworkColour, type BookPart, type DiaryInsert, type DiaryState, type PartResult, type DLine } from "@/lib/diary/compute";

type Props = { s: SegmentState; bn: boolean; upd: (p: Partial<SegmentState>) => void; onCopies?: (c: string) => void };

const money = (v: number) => `৳${(Math.round(v * 100) / 100).toLocaleString("en-US")}`;
const int = (v: number) => Math.round(v).toLocaleString("en-US");
const clean = (v: string) => v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[^\d.]/g, "");
/** Number box that keeps exactly what is typed (e.g. "6." or "6.40") while focused. */
function DraftNum({ value, onChange, className }: { value: string; onChange: (v: string) => void; className?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  return <input className={className} inputMode="decimal" value={draft ?? value}
    onFocus={() => setDraft(value)} onBlur={() => setDraft(null)}
    onChange={(ev) => { const v = clean(ev.target.value); setDraft(v); onChange(v); }} />;
}
const methodL = (m: DLine["method"], cal = false) =>
  cal ? (m === "forma" ? "এক শিটে কয়েকটা আলাদা পাতা একসাথে, তারপর কেটে আলাদা" : "প্রতিটা পাতা আলাদা ছাপা (এক শিটে একই পাতার কয়েক কপি)")
  : m === "loose" ? "পাতা কেটে আলাদা — এক প্লেটে সামনে-পিছন, কাগজ উল্টে দুবার ছাপা"
  : m === "forma" ? "ফর্মা করে (সামনে ছেপে কাগজ ঘুরিয়ে পিছনে)" : "প্রতিটা পাতা আলাদা প্লেটে";

function CalendarFullSheet({ sheetW, sheetH, cutsX, cutsY, pieceW, pieceH }: { sheetW: number; sheetH: number; cutsX: number; cutsY: number; pieceW: number; pieceH: number }) {
  const { unit } = useUnit();
  const bn = useI18n().lang === "bn";
  const u = UNIT_LABEL_SHORT[unit];
  const scale = 220 / Math.max(sheetW, sheetH, 1);
  const sw = sheetW * scale, sh = sheetH * scale, pw = pieceW * scale, ph = pieceH * scale;
  return (
    <figure className="rounded-lg border-2 border-border bg-background p-3">
      <p className="mb-2 text-sm font-bold">{bn ? "1. ফুল শিট কত ভাগে কাটবেন" : "1. How to cut the full sheet"}</p>
      <svg viewBox={`-18 -18 ${sw + 28} ${sh + 28}`} className="mx-auto w-full max-w-lg">
        <rect width={sw} height={sh} className="fill-muted/40 stroke-foreground" strokeWidth="1" />
        {Array.from({ length: Math.min(cutsX * cutsY, 36) }, (_, i) => {
          const c = i % cutsX, r = Math.floor(i / cutsX);
          return <rect key={i} x={c * pw} y={r * ph} width={pw} height={ph} className="fill-primary/10 stroke-primary" strokeWidth="0.8" />;
        })}
        <text x={sw / 2} y={-6} textAnchor="middle" fontSize="7" className="fill-foreground">{formatIn(sheetW, unit)} {u}</text>
        <text x={-7} y={sh / 2} textAnchor="middle" fontSize="7" className="fill-foreground" transform={`rotate(-90 -7 ${sh / 2})`}>{formatIn(sheetH, unit)} {u}</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs font-semibold">{bn ? "ফুল শিট" : "Full sheet"} {formatIn(sheetW, unit)}×{formatIn(sheetH, unit)} {u} → {cutsX * cutsY} {bn ? "টুকরা → প্রতি টুকরা" : "pieces → each piece"} {formatIn(pieceW, unit)}×{formatIn(pieceH, unit)} {u}</figcaption>
    </figure>
  );
}

/** Numbered step row (kept outside the screen so its pictures are not rebuilt on every keystroke). */
const Item = ({ n, title, children }: { n: number; title: string; children: React.ReactNode }) => (
  <li className="flex gap-3">
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{n}</span>
    <div className="min-w-0 space-y-1 pt-0.5"><p className="text-sm font-bold">{title}</p><div className="text-sm leading-relaxed text-muted-foreground break-words">{children}</div></div>
  </li>
);

export default function DiaryPart({ s, bn, upd, onCopies }: Props) {
  const { unit } = useUnit();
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
  const extras = useMemo(() => isBookMode(d) ? [] : computeInserts(d, machines), [JSON.stringify(d), machines]);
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
    inserts.forEach((ins, i) => { if (Math.max(0, Math.floor(num(ins.pages)))) parts.push({ pages: ins.pages, paper: i, name: ins.name }); });
    set({ book: parts.length ? parts : [{ pages: "", paper: -1, name: "নতুন ভাগ", designMode: "same", designId: "A" }], unique: "0", designMode: "same", designSections: undefined, pageNumbers: false });
  };
  const delIns = (i: number) => set({
    inserts: inserts.filter((_, j) => j !== i),
    book: hasBook ? book.filter((x) => x.paper !== i).map((x) => (x.paper > i ? { ...x, paper: x.paper - 1 } : x)) : d.book,
  });
  // One list for every notebook: older saves are turned into book parts once (same pages and prices).
  useEffect(() => { if (!cal && !hasBook) startCustomBook(); }, [cal, hasBook]); // eslint-disable-line react-hooks/exhaustive-deps
  // Drafts where every part moved to its own paper left the main paper blank, so nothing priced: give the first part's paper back to the main paper.
  useEffect(() => {
    if (cal || !hasBook || book.some((x) => x.paper === -1) || num(d.sheetW) > 0) return;
    const p0 = book[0]?.paper ?? -1; const src = inserts[p0]; if (!src) return;
    const alone = !book.some((x, k) => k !== 0 && x.paper === p0);
    const ins = alone ? inserts.filter((_, i) => i !== p0) : inserts;
    set({ sheetW: src.sheetW, sheetH: src.sheetH, sheetPrice: src.sheetPrice, inserts: ins,
      book: book.map((x, k) => k === 0 ? { ...x, paper: -1 } : alone && x.paper > p0 ? { ...x, paper: x.paper - 1 } : x) });
  }, [cal, hasBook, JSON.stringify(book), d.sheetW]); // eslint-disable-line react-hooks/exhaustive-deps
  const paperOf = (p: number) => p < 0 ? { sheetW: d.sheetW, sheetH: d.sheetH, sheetPrice: d.sheetPrice } : inserts[p] ?? { sheetW: "", sheetH: "", sheetPrice: "" };
  // Paper is typed on each part; equal size+price parts share one paper so they are priced together.
  const setPartPaper = (j: number, patch: { sheetW?: string; sheetH?: string; sheetPrice?: string }) => {
    const want = { ...paperOf(book[j].paper), ...patch };
    const key = (x: { sheetW: string; sheetH: string; sheetPrice: string }) => `${num(x.sheetW)}|${num(x.sheetH)}|${num(x.sheetPrice)}`;
    // The main paper is the book's anchor (pricing needs it): a part that is the only user of the main paper,
    // or any part while no part uses the main paper, edits the main paper itself instead of splitting off.
    const mainFree = !book.some((x, k) => k !== j && x.paper === -1);
    if (mainFree) {
      const cur0 = book[j].paper;
      const parts0 = book.map((x, k) => (k === j ? { ...x, paper: -1 } : x));
      const ins0 = cur0 >= 0 && !book.some((x, k) => k !== j && x.paper === cur0) ? inserts.filter((_, i) => i !== cur0) : inserts;
      const fixed = cur0 >= 0 && ins0 !== inserts ? parts0.map((x) => (x.paper > cur0 ? { ...x, paper: x.paper - 1 } : x)) : parts0;
      return set({ sheetW: want.sheetW, sheetH: want.sheetH, sheetPrice: want.sheetPrice, inserts: ins0, book: fixed });
    }
    const ins = [...inserts]; const parts = [...book]; const cur = book[j].paper;
    let idx = key(paperOf(-1)) === key(want) ? -1 : ins.findIndex((x) => key(x) === key(want));
    if (idx === -1 && key(paperOf(-1)) !== key(want)) {
      if (cur >= 0 && !book.some((x, k) => k !== j && x.paper === cur)) { ins[cur] = { ...ins[cur], ...want }; idx = cur; }
      else { ins.push({ ...emptyInsert(d), name: book[j].name || `কাগজ ${ins.length + 2}`, ...want }); idx = ins.length - 1; }
    }
    parts[j] = { ...parts[j], paper: idx };
    const map: number[] = []; let n = 0;
    ins.forEach((_, i) => { map[i] = parts.some((x) => x.paper === i) ? n++ : -9; });
    set({ inserts: ins.filter((_, i) => map[i] >= 0), book: parts.map((x) => x.paper >= 0 ? { ...x, paper: map[x.paper] } : x) });
  };
  const ranges = bookRanges(applyBook(d));
  const tone = (p: number) => p === -2 ? "bg-accent text-accent-foreground" : p < 0 ? "bg-muted text-foreground" : ["bg-primary text-primary-foreground", "bg-primary/60 text-primary-foreground", "bg-accent/70 text-accent-foreground"][p % 3];
  const okCards = cards.filter((c) => c.ok);
  const best = okCards[0];
  const chosen = pickedCard(d, cards);
  const costCtx = { pieces: f.copies, sheets: [...cardLines(chosen), ...extras.flatMap((e) => e.lines)].reduce((x, l) => x + l.fullSheets, 0), w: num(d.pageW), h: num(d.pageH) };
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
  const chip = (on: boolean) => `rounded-xl border-2 px-3 py-2 text-left text-sm ${on ? "border-primary bg-primary/10 font-bold" : "border-border bg-background hover:bg-muted/50"}`;
  const designPreview = (count: number) => (
    <span className="mt-1 flex flex-wrap gap-1" aria-hidden="true">
      {Array.from({ length: count === 2 ? 4 : count * 2 }, (_, i) => (
        <span key={i} className="flex w-8 flex-col items-center rounded border border-border bg-background py-0.5 text-[10px] leading-tight">
          <span className="text-muted-foreground">{i + 1}</span><b className="text-sm text-primary">{String.fromCharCode(65 + (i % count))}</b>
        </span>
      ))}
      <span className="self-center text-xs text-muted-foreground">…</span>
    </span>
  );

  const lineBox = (l: DLine, ds: DiaryState = d) => {
    const f = diaryFacts(ds);
    const rate = parseFloat(l.machine.printRate) || 0;
    const blocks = rate > 0 && l.plates > 0 ? Math.round(l.printCost / (l.plates * rate)) : 0;
    const price = parseFloat(ds.sheetPrice) || 0;
    return (
      <div key={`${l.part}-${l.label}`} className="rounded-lg bg-muted/40 p-3 text-sm space-y-1">
        <p className="font-semibold">{cal && l.part === "unique" && l.forma ? `প্রতি মেশিন শিটে ${(l.wtForma ?? l.forma).size / 2} পাতা × ${l.forma.count} রকম শিট` : l.forma ? `${l.forma.size} পৃষ্ঠার ফর্মা × ${l.forma.count}` : l.method === "leaflet" ? `${l.label.split(" × ")[0]} পাতা, প্রতিটা ${int(f.copies)} কপি` : `${l.label.split(" × ")[0]} পাতা × ${int(f.copies)} কপি = ${int(f.innerLeaves * f.copies)} পাতা`} <span className="text-xs font-normal text-muted-foreground">· {l.machine.name} মেশিন</span></p>
        <p>• কাগজ: {int(l.fullSheets)} ফুল শিট × {money(price)} = <b>{money(l.paper)}</b> <span className="text-xs text-muted-foreground">(মেশিনে {int(l.pressSheets)} শিট)</span></p>
        <p>• প্লেট: {l.plates}টা × {money(parseFloat(l.machine.plateRate) || 0)} = <b>{money(l.plateCost)}</b></p>
        <p>• ছাপা: {l.plates} প্লেট × {blocks} হাজার × {money(rate)} = <b>{money(l.printCost)}</b></p>
        <p className="text-right font-bold">{money(l.total)}</p>
      </div>
    );
  };
  const partBlock = (p: PartResult, title: string, ds: DiaryState = d) => p && (
    <div className="space-y-2">
      <p className="font-bold">{title} <span className="text-xs font-normal text-muted-foreground">— {methodL(p.method, cal)}</span></p>
      {p.lines.map((l) => lineBox(l, ds))}
    </div>
  );

  const picture = (l: DLine, small = false, ds: DiaryState = d) => {
    if (l.forma) {
      const last = l.part === "unique" && l.realPages ? l.realPages : undefined;
      const frontOnlyInner = l.part === "inner" && String(ds.innerBack ?? "").trim() === "0";
      const one = (k: number) => <FormaSheet size={l.forma!.size} block={l.forma!.block} piece={l.forma!.piece} small={small} startPage={(l.startPage ?? 1) + k * l.forma!.size} lastPage={last} wt={!!l.wtForma} hideBack={frontOnlyInner} cellLabel={l.part === "inner" ? (p) => diaryPageDesign(ds, p, lang === "bn") : undefined} />;
      const wtBanner = l.wtForma && !small ? (
        <p className="rounded-lg border-2 border-accent/40 bg-accent/10 px-3 py-2 text-xs font-semibold">
          {lang === "bn"
            ? `Work-and-Turn (একই প্লেট): মেশিনের টুকরা ${formatIn(l.wtForma.piece.pieceW, unit)}×${formatIn(l.wtForma.piece.pieceH, unit)} ${UNIT_LABEL_SHORT[unit]} — সামনে আর পিছনের পাতা একই প্লেটে পাশাপাশি বসবে। প্রথমে ছাপুন, কাগজ বাম-ডানে উল্টে একই প্লেটে আবার ছাপুন, তারপর মাঝ বরাবর কেটে ভাঁজ করুন।`
            : `Work-and-Turn (same plates): machine piece ${formatIn(l.wtForma.piece.pieceW, unit)}×${formatIn(l.wtForma.piece.pieceH, unit)} ${UNIT_LABEL_SHORT[unit]} — front and back pages sit side by side on the same plate. Print, flip side-to-side, print again with the same plate, then cut down the middle and fold.`}
        </p>
      ) : null;
      // Every-page-different parts: each forma has its own pages, so show every forma like Magazine does.
      if (!small && l.part === "unique" && l.forma.count > 1) {
        const n = l.forma.count;
        const label = (k: number) => {
          const a = (l.startPage ?? 1) + k * l.forma!.size, b = Math.min(last ?? a + l.forma!.size - 1, a + l.forma!.size - 1);
          return `ফর্মা ${k + 1} · পৃষ্ঠা ${a}–${b}`;
        };
        return (
          <div className="space-y-2">
            {wtBanner}
            {Array.from({ length: Math.min(2, n) }, (_, k) => (
              <div key={k} className="space-y-1 rounded-lg border border-border p-2">
                <p className="text-xs font-bold">{label(k)}</p>
                {one(k)}
              </div>
            ))}
            {n > 2 && <MoreFormas total={n - 2} render={(k) => (
              <div key={k} className="space-y-1 rounded-lg border border-border p-2">
                <p className="text-xs font-bold">{label(k + 2)}</p>
                {one(k + 2)}
              </div>
            )} />}
          </div>
        );
      }
      const sheet = one(0);
      if (!wtBanner) return sheet;
      return (
        <div className="space-y-2">
          {wtBanner}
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
  const layoutLine = (l: DLine, ds: DiaryState = d, key?: string) => {
    if (cal && l.part === "unique") return calLayout(l);
    const f = diaryFacts(ds);
    const per = l.perSheet ?? l.pick?.upsPerSheet ?? 0;
    return (
      <div key={key ?? `${l.part}-${l.label}`} className="space-y-2 rounded-xl border-2 border-border p-3">
        <p className="font-bold">
          {ds !== d ? (l.part === "unique" ? (lang === "bn" ? "প্রতিটি পৃষ্ঠা আলাদা" : "Every page different") : diaryDesignLabel(ds, lang === "bn")) : l.part === "unique" ? (d.calendar ? `ক্যালেন্ডারের ${f.uniqueLeaves} পাতা` : `শুরুর আলাদা ${f.uniquePages} পৃষ্ঠা`) : diaryDesignLabel(d, lang === "bn")}
          {l.forma && <> — {l.forma.size} পৃষ্ঠার ফর্মা{l.forma.count > 1 ? <span className="text-primary"> × {l.forma.count} বার{l.part === "inner" ? ", একই প্লেট" : ""}</span> : ""}</>}
        </p>
        <p className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm font-semibold break-words">{diaryCutText(ds, l, lang === "bn")}</p>
        <div className="max-w-3xl mx-auto overflow-hidden">{picture(l, false, ds)}</div>
        <p className="text-xs text-muted-foreground">
          {l.forma
            ? (l.part === "inner" && l.forma.count > 1 ? `ছবিতে প্রথম ফর্মা (পৃষ্ঠা ${l.startPage} থেকে)। ` : "")
              + (l.part === "inner" && String(ds.innerBack ?? "").trim() === "0"
                ? "শুধু সামনের পাশে ছাপা (পিছন খালি); কাগজ ঘোরাবেন না।"
                : l.wtForma
                  ? "Work-and-Turn: একই প্লেটে ছাপুন, বাম-ডানে উল্টে আবার একই প্লেটে ছাপুন, মাঝ বরাবর কেটে দুই কপি পাবেন, তারপর ভাঁজ করুন।"
                  : l.part === "inner" && (diaryDesignMode(ds) === "same" || l.label.includes("Work-and-Turn"))
                    ? "Work-and-Turn: একই প্লেটে সামনে ছেপে শিট উল্টে ওই প্লেটেই পিছনে ছাপুন, তারপর ভাঁজ করুন।"
                    : l.part === "inner"
                      ? "Sheetwise: A/B/C/D চিহ্ন অনুযায়ী ডিজাইন বসান; সামনে ও পিছনের আলাদা প্লেট দিয়ে ছেপে তারপর ভাঁজ করুন।"
                      : "Sheetwise: সামনে ও পিছনের আলাদা প্লেটে ছাপুন, তারপর ভাঁজ করুন।")
            : l.seg?.printMode === "single"
              ? `শুধু সামনের পাশে ছাপা (পিছন খালি); কাগজ ঘোরাবেন না। কেটে এক শিট থেকে ${per}টা পাতা।`
            : l.method === "leaflet"
              ? `Work-and-Turn / Sheetwise অনুযায়ী দুই পাশ ছেপে কেটে নিন। এভাবে ${f.uniqueLeaves}টা পাতা আলাদা আলাদা ছাপা হবে।`
              : l.seg?.printMode === "wtumble"
                ? `Work-and-Tumble (2-Gripper): উপর-নিচে উল্টে ছাপুন (দুই কিনারায় গ্রিপার), তারপর কেটে এক শিট থেকে ${per}টা পাতা।`
                : l.seg?.printMode === "b2b"
                  ? `Sheetwise: সামনে ও পিছনের আলাদা প্লেটে ছাপুন, তারপর কেটে এক শিট থেকে ${per}টা পাতা।`
                  : `Work-and-Turn: সামনে ছেপে বাম-ডানে উল্টে আবার ছাপুন, তারপর কেটে এক শিট থেকে ${per}টা পাতা।`}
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
    const B = lang === "bn", T = (bn: string, en: string) => B ? bn : en;
    const steps = calOne
      ? T(`সামনে ছাপুন → কেটে আলাদা পাতা করুন → মাসের ক্রমে সাজিয়ে ${desk ? "রিং করুন" : "বাঁধাই করুন"}। পিছন খালি থাকবে।`, `Print the front → cut into leaves → arrange in month order and ${desk ? "ring-bind" : "bind"}. The back stays blank.`)
      : desk
        ? T("সামনে ছাপুন → কাগজ উল্টে উল্টো দিকের নকশা ছাপুন → কেটে শিটের ক্রমে সাজান → রিং করে স্ট্যান্ডে বসান।", "Print the front → turn the sheet and print the reverse design → cut and arrange in sheet order → ring-bind and fit on the stand.")
        : T("সামনে ছাপুন → কাগজ উল্টে পিছনে ছাপুন → কেটে আলাদা পাতা করুন → মাসের ক্রমে সাজিয়ে বাঁধাই।", "Print the front → turn the sheet and print the back → cut into leaves → arrange in month order and bind.");
    const calLabel = (p: number) => calendarCellLabel(d, p, lang === "bn");
    const leafLabel = (p: number) => `${lang === "bn" ? "পাতা" : "Leaf"} ${Math.ceil(p / 2)}`;
    let head = "", list: string[] = [], pics: React.ReactNode = null;
    if (l.forma) {
      const fl = l.forma, size = fl.size, per = (l.wtForma ?? fl).size / 2, start = l.startPage ?? 1;
      const real = l.realPages ?? f.uniquePages;
      head = T(`প্রতি মেশিন শিটে ${per}টা পাতা বসবে → ${fl.count} রকম শিট, প্রতি রকমে আলাদা প্লেট।`, `${per} leaves per machine sheet → ${fl.count} sheet kinds, separate plates for each kind.`);
      list = Array.from({ length: fl.count }, (_, k) => {
        const a = start + k * size, b = Math.min(real, a + size - 1);
        const la = Math.ceil(a / 2), lb = Math.ceil(b / 2);
        return T(`শিট ${k + 1}: পাতা ${la}–${lb} (মাস ${a}–${Math.min(b, calMonths)}${b > calMonths ? " + টপ শিট" : ""})`, `Sheet ${k + 1}: leaves ${la}–${lb} (months ${a}–${Math.min(b, calMonths)}${b > calMonths ? " + top sheet" : ""})`);
      });
      pics = Array.from({ length: fl.count }, (_, k) => (
        <div key={k} className="space-y-1 rounded-lg border-2 border-border p-2">
          <p className="text-sm font-bold">{T("শিট", "Sheet")} {k + 1}</p>
          {l.wtForma && <p className="text-xs font-semibold text-accent-foreground">{T("Work-and-Turn: একটাই প্লেট—বাম অর্ধেকে সামনের মাস, ডান অর্ধেকে পিছনের মাস; ছেপে কাগজ বাম-ডানে উল্টে একই প্লেটে আবার ছাপুন।", "Work-and-Turn: one plate — front months on the left half, back months on the right; print, flip side-to-side and print again on the same plate.")}</p>}
          <FormaSheet size={size} block={fl.block} piece={fl.piece} startPage={start + k * size} lastPage={real} repeatPages={l.calendarRepeatPages} wt={!!l.wtForma} cellLabel={calLabel} subLabel={leafLabel} calendar calendarMethod={calendarLineMethod(l)} />
        </div>
      ));
    } else {
      const per = l.perSheet ?? l.pick?.upsPerSheet ?? 0;
      head = T(`প্রতিটা পাতা আলাদা ছাপা: এক ফুল শিটে একই পাতার ${per} কপি → এভাবে ${leaves}টা পাতা ${leaves} বার আলাদা ছাপা।`, `Each leaf printed separately: ${per} copies of the same leaf per full sheet → ${leaves} leaves, ${leaves} separate runs.`);
      pics = picture(l);
    }
    if (desk) {
      const batches = calendarPrintBatches(d, l);
      const firstBatch = calendarLines.slice(0, Math.max(0, calendarLines.indexOf(l))).reduce((sum, line) => sum + calendarPrintBatches(d, line).length, 0);
      const totalBatches = calendarLines.reduce((sum, line) => sum + calendarPrintBatches(d, line).length, 0);
      const copies = int(f.copies);
      const months = (pages: number[]) => pages.length ? [...new Set(pages.map((p) => calendarSideLabel(d, p, lang === "bn")))].join(", ") : T("পিছন খালি", "Back blank");
      const formaPiece = l.wtForma?.piece ?? l.forma?.piece;
      const fullSheet = formaPiece
        ? <CalendarFullSheet sheetW={num(d.sheetW)} sheetH={num(d.sheetH)} cutsX={formaPiece.cutsX} cutsY={formaPiece.cutsY} pieceW={formaPiece.rawW ?? formaPiece.pieceW} pieceH={formaPiece.rawH ?? formaPiece.pieceH} />
        : picture(l);
      return (
        <div key={`${l.part}-${l.label}`} className="space-y-3 rounded-xl border-2 border-border p-3">
          {firstBatch === 0 && <>
            <p className="text-lg font-extrabold">{deskCustom ? T(`${leaves} শিটের ডেস্ক ক্যালেন্ডার → প্রতিটি শিটের সামনে-পিছনে ছাপা`, `${leaves}-sheet desk calendar → every sheet printed front and back`) : T(`ডেস্ক ক্যালেন্ডার: ${d.calendar ? deskCalendarTitle(d.calendar, true) : ""} → ১২ মাস দুই দিকেই দেখা যাবে`, `Desk calendar: ${d.calendar ? deskCalendarTitle(d.calendar, false) : ""} → all 12 months visible from both sides`)} → {T(`মোট ${leaves}টি আসল শিট`, `Total ${leaves} real sheets`)}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {Array.from({ length: leaves }, (_, sheet) => {
                const front = deskSides[sheet * 2];
                const back = deskSides[sheet * 2 + 1];
                return <div key={sheet} className="overflow-hidden rounded-lg border-2 border-primary/50 bg-background">
                  <p className="bg-primary/10 px-3 py-2 text-sm font-extrabold">{T("আসল শিট", "Real sheet")} {sheet + 1}</p>
                  <div className="grid grid-cols-2 gap-2 p-2 text-center text-xs font-bold">
                    <div className="flex min-h-20 items-center justify-center rounded border-2 border-border bg-primary/5 p-2"><span>{T("সামনে", "Front")}{!deskCustom && <><br />{(B ? front?.bn : front?.en) ?? T("খালি", "Blank")}</>}</span></div>
                    <div className="flex min-h-20 items-center justify-center rounded border-2 border-border bg-accent/10 p-2"><span className="rotate-180">{T("পিছনে", "Back")}{!deskCustom && <><br />{(B ? back?.bn : back?.en) ?? T("খালি", "Blank")}</>}</span></div>
                  </div>
                  <p className="px-2 pb-2 text-center text-[11px] text-muted-foreground">{T("পেছনের নকশা ১৮০° উল্টো বসবে; রিং করার পর সোজা দেখা যাবে", "The back design is placed 180° upside down; it reads upright after ring binding")}</p>
                </div>;
              })}
            </div>
          </>}
          <p className="rounded-lg border-2 border-primary/40 bg-primary/10 px-3 py-2 text-sm font-bold">
            {T(`প্রতিটি রকম শিট ${copies} কপি করে বানাবেন। নিচে মেশিনে কত শিট চালাবেন দেওয়া আছে।`, `Make ${copies} copies of each sheet kind. Machine sheets to run are shown below.`)}
          </p>
          <div className="space-y-2">
            {fullSheet}
            <p className="text-center text-sm font-bold">{T("2. প্রতিটি টুকরায় মাস যেভাবে বসবে", "2. How months sit on each piece")}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {batches.map((batch, k) => (
              <div key={batch.number} className="overflow-hidden rounded-lg border-2 border-primary/50 bg-background">
                <div className="flex flex-wrap items-center justify-between gap-1 bg-primary/10 px-3 py-2">
                  <b>{T("শিট", "Sheet")} {firstBatch + batch.number}</b>
                  <b className="text-primary">{T(`মেশিনে ${int(batch.pressSheets)} শিট`, `${int(batch.pressSheets)} machine sheets`)}</b>
                </div>
                <div className="space-y-1 px-3 py-2 text-sm">
                  <p className="font-semibold">{T(`এই শিট ${copies} ক্যালেন্ডারের জন্য মেশিনে ${int(batch.pressSheets)} বার চলবে`, `This sheet runs ${int(batch.pressSheets)} times on the machine for ${copies} calendars`)}</p>
                  <p><b>{T("সামনের নকশা:", "Front designs:")}</b> {months(batch.front)}</p>
                  <p><b>{T("পিছনের নকশা:", "Back designs:")}</b> {months(batch.back)}</p>
                </div>
                {l.forma && <div className="border-t-2 border-border p-2">
                  <FormaSheet size={l.forma.size} block={l.forma.block} piece={l.forma.piece} startPage={(l.startPage ?? 1) + k * l.forma.size} lastPage={l.realPages ?? f.uniquePages} repeatPages={l.calendarRepeatPages} wt={!calOne && !!l.wtForma} cellLabel={calLabel} subLabel={leafLabel} calendar hideBack={calOne} calendarMethod={calendarLineMethod(l)} />
                </div>}
                {!l.forma && <div className="border-t-2 border-border p-2">{picture(l)}</div>}
              </div>
            ))}
          </div>
        </div>
      );
    }
    return (
      <div key={`${l.part}-${l.label}`} className="space-y-3 rounded-xl border-2 border-border p-3">
        <p className="font-bold">{T(`ক্যালেন্ডারের ${leaves} পাতা, ${calOne ? "শুধু সামনে" : "সামনে-পিছনে"} = ${sides} ডিজাইন`, `${leaves} calendar leaves, ${calOne ? "front only" : "front and back"} = ${sides} designs`)}</p>
        <p className="rounded-lg border-2 border-primary/40 bg-primary/10 px-3 py-2 text-sm font-semibold">{head}</p>
        {list.length > 0 && <ul className="space-y-0.5 text-sm">{list.map((t) => <li key={t}>• {t}</li>)}</ul>}
        <p className="text-xs text-muted-foreground">{calOne ? T("ছবিতে প্রতিটি ঘর একই পাতার সামনের নকশা; পিছন খালি থাকবে।", "Each cell is the front design of a leaf; the back stays blank.") : T("ছবিতে প্রতিটা ঘরে বড় করে মাস, নিচে কোন পাতা। একই পাতার সামনে আর পিছনের মাস একই পাতা নম্বরে থাকে।", "Each cell shows the month in large text and the leaf number below. A leaf’s front and back share the same leaf number.")}</p>
        <div className="mx-auto max-w-3xl space-y-3 overflow-hidden">{pics}</div>
      </div>
    );
  };
  const calExplain = (lines: DLine[]) => {
    const B = lang === "bn", T = (bn: string, en: string) => B ? bn : en;
    const desk = d.calendar?.kind === "desk";
    const finish = calOne
      ? T(`কেটে আলাদা পাতা করুন → মাসের ক্রমে সাজিয়ে ${desk ? "রিং করুন" : "বাঁধাই করুন"}। পিছন খালি থাকবে।`, `Cut into leaves → arrange in month order and ${desk ? "ring-bind" : "bind"}. The back stays blank.`)
      : desk ? T("কেটে শিটের ক্রমে সাজান → রিং করে স্ট্যান্ডে বসান।", "Cut, arrange in sheet order → ring-bind and fit on the stand.")
      : T("কেটে আলাদা পাতা করুন → মাসের ক্রমে সাজিয়ে বাঁধাই করুন।", "Cut into leaves → arrange in month order and bind.");
    return (
      <div className="space-y-5">
        {lines.map((l, i) => {
          const per = l.forma ? (l.wtForma ?? l.forma).size / 2 : Math.round((l.perSheet ?? l.pick?.upsPerSheet ?? 0) / Math.max(1, l.pick?.parts ?? 1));
          let n = 0;
          return (
            <div key={i} className="space-y-4 rounded-xl border-2 border-border p-4">
              {lines.length > 1 && <p className="text-base font-extrabold text-primary">{T("ভাগ", "Part")} {i + 1}: {l.label}</p>}
              <ol className="space-y-4">
                <Item n={++n} title={T("কাগজ ও কাটিং", "Paper & cutting")}>
                  <p>{calendarCutText(d, l, B)}</p>
                  <p>{T(`কিনতে হবে ফুল শিট: ${int(l.fullSheets)}টা`, `Full sheets to buy: ${int(l.fullSheets)}`)}</p>
                </Item>
                <Item n={++n} title={T("মেশিন", "Machine")}>
                  <p>{l.machine?.name}{l.machine?.w ? ` (${l.machine.w}×${l.machine.h})` : ""} · {T(`প্রতি মেশিন শিটে ${per}টা পাতা`, `${per} leaves per machine sheet`)} · {T(`মেশিনে চালানো শিট ${int(l.pressSheets)}`, `${int(l.pressSheets)} machine sheets`)}</p>
                </Item>
                <Item n={++n} title={T("প্লেট", "Plates")}>
                  <p>{T(`মোট ${int(l.plates)}টা প্লেট`, `${int(l.plates)} plates in total`)} · {money(l.plateCost)}</p>
                  {!calOne && <p>{calendarLineMethod(l) === "back-to-back" ? T("Work-and-Turn: সামনে আর পিছনের নকশা একই প্লেটে; তাই প্লেট কম লাগে।", "Work-and-Turn: front and back designs share one plate, so fewer plates.") : T("Sheetwise: সামনের জন্য আলাদা প্লেট, পিছনের জন্য আলাদা প্লেট।", "Sheetwise: separate plates for the front and for the back.")}</p>}
                </Item>
                <Item n={++n} title={T("ছাপা", "Printing")}>
                  {calOne ? <p>{T("শুধু সামনে ছাপুন।", "Print the front only.")}</p> : <p>{calendarPressGuide(d.calendar, B, calendarLineMethod(l))}</p>}
                  <p>{T(`ছাপার খরচ ${money(l.printCost)}`, `Printing cost ${money(l.printCost)}`)}</p>
                </Item>
                <Item n={++n} title={T("কাটা ও সাজানো", "Cutting & arranging")}><p>{finish}</p></Item>
              </ol>
            </div>
          );
        })}
        {d.calendar?.top === "other" && <p className="rounded-lg bg-muted/50 px-3 py-2 text-sm">{T("টপ শিট আলাদা কাগজে — তার হিসাব ও নির্দেশ নিচের টপ শিট ঘরে।", "The top sheet is on other paper — see the top-sheet box below.")}</p>}
      </div>
    );
  };
  const allLines = !chosen ? [] : cal ? [...calendarLines, ...(chosen.inner?.lines ?? [])] : cardLines(chosen);
  const bookParts: CardPart[] = !cal ? chosen?.parts ?? [] : [];
  const mainLines = !chosen ? [] : cal ? allLines : [...(chosen.unique?.lines ?? []), ...(chosen.inner?.lines ?? [])];
  /** Pages added to fill the last forma of a part (sewn binding); shown so the shop knows the blanks. */
  const blanksOf = (p: CardPart) => {
    const ls = [...(p.card.unique?.lines ?? []), ...(p.card.inner?.lines ?? [])];
    if (!ls.length || !ls.every((l) => l.forma)) return 0;
    return Math.max(0, ls.reduce((a, l) => a + l.forma!.size * l.forma!.count, 0) - p.pages);
  };
  const lineState = (l: DLine) => bookParts.find((p) => [...(p.card.unique?.lines ?? []), ...(p.card.inner?.lines ?? [])].includes(l))?.state ?? d;
  const sumL = (g: (l: DLine) => number) => allLines.reduce((a, l) => a + g(l), 0);

  return (
    <div className="mb-6 space-y-4">
      {d.calendar ? <CalendarStep d={d} set={set} bn={lang === "bn"} /> : (
      <StepBox n={1} title="ডাইরির তথ্য" hint="পাতার মাপ, কপি আর বাঁধাই দিন">
        <div className="space-y-4">
          <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-end">
            <PresetSelect label="পাতার মাপ — প্রচলিত মাপ" options={sizes.map((z) => ({ id: z.id, label: z.name, w: z.w, h: z.h }))}
              w={d.pageW} h={d.pageH} onPick={(o) => set({ pageW: String(o.w), pageH: String(o.h) })}
              onW={(v) => set({ pageW: clean(v) })} onH={(v) => set({ pageH: clean(v) })} />
            {field("copies", "কপি (কত ডাইরি)", "250")}
          </div>

          <div>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold">বাঁধাই কেমন?</p>
              <LayoutTip
                anchor="book-forma"
                en="Folded signatures (saddle-stitch or glue/sewn) work in multiples of 4 pages. Allow ~2–3 mm spine milling margin for glue binding, watch page creep in thick saddle-stitched books, and keep paper grain parallel to the spine."
                bn="ফর্মা ভাঁজের (সেলাই/গ্লু/পিন) বইয়ে পৃষ্ঠা 4-এর গুণিতক হয়। গ্লু বাইন্ডিংয়ে স্পাইনে 2–3 mm মিলিং মার্জিন রাখুন, মোটা পিন-বইয়ে ভেতরের পাতা বেরিয়ে আসা (creep) খেয়াল রাখুন এবং কাগজের গ্রেইন স্পাইনের সমান্তরালে রাখুন।"
              />
            </div>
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

          <div className="space-y-3 rounded-xl border-2 border-primary/40 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><p className="font-bold">বইয়ের পৃষ্ঠাগুলো সাজান</p><p className="text-xs text-muted-foreground">শুরু থেকে শেষ পর্যন্ত কোন অংশে কত পৃষ্ঠা, কোন কাগজ ও কেমন ডিজাইন হবে লিখুন।</p></div>
              <span />
            </div>
            {hasBook && <>
              <p className="rounded-md bg-primary/5 px-3 py-2 text-sm font-semibold">বইয়ে মোট {book.reduce((a, x) => a + bookPartPages(x), 0)} পৃষ্ঠা — নিচে সংখ্যা লিখলেই পৃষ্ঠা-ক্রম নিজে তৈরি হবে।</p>
              <div className="space-y-3">
                {book.map((b, j) => {
                  const sameAs = b.designId ? book.slice(0, j).findIndex((x) => x.designId === b.designId) : -1;
                  // Without its own choice a main-paper part follows the notebook's stored design, so show that real one.
                  const baseMode = b.paper >= 0 ? (inserts[b.paper]?.distinct ? "unique" : "same")
                    : d.pageNumbers || d.designMode === "unique" ? "unique" : d.designMode === "pair" ? "cycle2" : d.designMode === "cycle" ? `cycle${d.cycleCount ?? 2}` : "same";
                  const modeValue = b.designMode === "cycle" ? `cycle${b.cycleCount ?? 2}` : b.designMode ?? baseMode;
                  const partFront = b.front?.trim() || d.innerFront || "1";
                  const partBack = b.back?.trim() || d.innerBack || "1";
                  const partSameColour = modeValue === "same" ? sameArtworkColour(partFront, partBack) : null;
                  const range = ranges.find((x) => x.part === j);
                  const tone = `var(--${["piece", "combo", "work-blue", "rough", "accent", "home-icon-red"][j % 6]})`;
                  return <div key={j} className="relative mt-10 space-y-3 rounded-xl border-4 border-l-[10px] bg-background p-4 pt-6 shadow-md first:mt-4" style={{ borderColor: `hsl(${tone})` }}>
                    <span className="absolute -top-4 left-3 rounded-full px-4 py-1 text-base font-extrabold shadow" style={{ background: `hsl(${tone})`, color: "hsl(var(--primary-foreground))" }}>অংশ {j + 1}</span>
                    <div className="flex items-center justify-between gap-2"><b style={{ color: `hsl(${tone})` }}>{b.name || `অংশ ${j + 1}`} <span className="text-xs font-semibold text-muted-foreground">{range ? `· পৃষ্ঠা ${range.from}–${range.to}` : ""}</span></b><div className="flex gap-1">
                      <button type="button" aria-label="ভাগ কপি করুন" title="ভাগ কপি করুন" className="inline-flex h-10 items-center gap-1 rounded-md border-2 border-input bg-background px-3 text-sm font-semibold hover:bg-muted" onClick={() => setBook([...book.slice(0, j + 1), { ...b }, ...book.slice(j + 1)])}><Copy className="h-4 w-4" />কপি</button>
                      <button type="button" aria-label="ভাগ মুছুন" className="h-10 rounded border-2 border-destructive/50 px-3 text-destructive" onClick={() => setBook(book.filter((_, k) => k !== j))}>✕</button>
                    </div></div>
                    <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                      <label className="text-xs text-muted-foreground">অংশের নাম<input className={`${inp} mt-1 w-full text-foreground`} value={b.name ?? ""} placeholder="যেমন: শুরুর পৃষ্ঠা" onChange={(ev) => setBook(book.map((x, k) => k === j ? { ...x, name: ev.target.value } : x))} /></label>
                      <fieldset className="min-w-0"><legend className="text-xs text-muted-foreground">কত পৃষ্ঠা বা পাতা</legend><div className="mt-1 flex min-w-0">
                        <div className="grid shrink-0 grid-cols-2 overflow-hidden rounded-l-md border-2 border-r-0 border-border">
                          {(["pages", "leaves"] as const).map((unit) => <button key={unit} type="button" className={`min-h-11 px-3 text-sm font-bold ${((b.unit ?? "pages") === unit) ? "bg-primary text-primary-foreground" : "bg-background"}`} onClick={() => setBook(book.map((x, k) => k === j ? { ...x, unit } : x))}>{unit === "pages" ? "পৃষ্ঠা" : "পাতা"}</button>)}
                        </div>
                        <input aria-label={`অংশ ${j + 1} সংখ্যা`} className="h-11 min-w-0 w-24 rounded-r-md border-2 border-border bg-background px-3 text-base text-foreground outline-none focus:border-primary" inputMode="numeric" value={b.pages} onChange={(ev) => setBook(book.map((x, k) => k === j ? { ...x, pages: clean(ev.target.value) } : x))} />
                      </div></fieldset>
                    </div>
                    <label className="block text-xs text-muted-foreground">কাগজের মাপ — সেটিং থেকে বাছুন
                      <select className={`${inp} mt-1 w-full text-foreground`} value="" onChange={(ev) => {
                        if (ev.target.value === "own") return setPartPaper(j, { sheetW: "", sheetH: "", sheetPrice: "" });
                        const pp = papers.find((x) => x.id === ev.target.value);
                        if (pp) setPartPaper(j, { sheetW: String(pp.w), sheetH: String(pp.h), sheetPrice: paperSheetPrice(pp) || paperOf(b.paper).sheetPrice });
                      }}>
                        <option value="">{papers.length ? "প্রচলিত কাগজ বাছুন" : "সেটিং-এ কাগজের তালিকা নেই"}</option>
                        {papers.map((pp) => <option key={pp.id} value={pp.id}>{pp.name || `${pp.w}×${pp.h}`} · {pp.w}×{pp.h}</option>)}
                        <option value="own">নিজের মাপ/দাম</option>
                      </select>
                    </label>
                    {!(num(paperOf(b.paper).sheetW) > 0 && num(paperOf(b.paper).sheetH) > 0 && num(paperOf(b.paper).sheetPrice) > 0) && <p className="text-xs font-semibold text-destructive">অংশ {j + 1}-এর কাগজের মাপ ও দাম দিন — না দিলে হিসাব হবে না</p>}
                    <div className="grid grid-cols-3 gap-2">
                      <label className="text-xs text-muted-foreground">ফুল কাগজের চওড়া<UnitInput className={`${inp} mt-1 w-full text-foreground`} value={paperOf(b.paper).sheetW} onChange={(value) => setPartPaper(j, { sheetW: value })} /></label>
                      <label className="text-xs text-muted-foreground">ফুল কাগজের লম্বা<UnitInput className={`${inp} mt-1 w-full text-foreground`} value={paperOf(b.paper).sheetH} onChange={(value) => setPartPaper(j, { sheetH: value })} /></label>
                      <label className="text-xs text-muted-foreground">দাম ৳/শিট<DraftNum className={`${inp} mt-1 w-full text-foreground`} value={paperOf(b.paper).sheetPrice} onChange={(v) => setPartPaper(j, { sheetPrice: v })} /></label>
                    </div>
                    <div><p className="mb-1 text-xs text-muted-foreground">ডিজাইন কেমন</p><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {([{ value: "same", label: "সব পৃষ্ঠায় একই ডিজাইন" }, { value: "cycle2", label: "2টি ডিজাইন পালা করে", count: 2 }, { value: "cycle3", label: "3টি ডিজাইন পালা করে", count: 3 }, { value: "cycle4", label: "4টি ডিজাইন পালা করে", count: 4 }, { value: "unique", label: "প্রতিটি পৃষ্ঠা আলাদা" }] as const).map((choice) => <button key={choice.value} type="button" className={chip(modeValue === choice.value)} onClick={() => {
                        const mode = choice.value.startsWith("cycle") ? "cycle" : choice.value as BookPart["designMode"];
                        const cycleCount = choice.value.startsWith("cycle") ? Number(choice.value.slice(5)) as 2 | 3 | 4 : undefined;
                        const colour = b.front?.trim() || d.innerFront || "1";
                        setBook(book.map((x, k) => k === j ? { ...x, designMode: mode, cycleCount, ...(mode === "same" ? { front: colour, back: colour } : {}), designId: !x.designId ? nextDesignId() : x.designId } : x));
                      }}><span className="block font-semibold">{choice.label}</span>{"count" in choice && designPreview(choice.count)}</button>)}
                    </div>
                    {j > 0 && <label className="mt-2 block text-xs text-muted-foreground">অথবা আগের অংশের হুবহু একই ছাপা<select className={`${inp} mt-1 w-full text-foreground`} value={sameAs >= 0 ? `as${sameAs}` : ""} onChange={(ev) => {
                      if (!ev.target.value) return; const src = book[Number(ev.target.value.slice(2))];
                      setBook(book.map((x, k) => k === j ? { ...x, designMode: src.designMode, cycleCount: src.cycleCount, designId: src.designId, front: src.front, back: src.back, paper: src.paper } : x));
                    }}><option value="">বাছাই করুন</option>{book.slice(0, j).map((x, k) => x.designId ? <option key={k} value={`as${k}`}>অংশ {k + 1}{x.name ? ` (${x.name})` : ""}-এর মতো</option> : null)}</select></label>}
                    </div>
                    <div><p className="mb-1 text-xs text-muted-foreground">ছাপা কোন পাশে?</p><div className="grid grid-cols-2 gap-2">
                      {([{ v: "both", l: "দুই পাশে" }, { v: "front", l: "শুধু সামনে (পিছন খালি)" }] as const).map((o) => <button key={o.v} type="button" className={chip((b.sides ?? "both") === o.v)} onClick={() => setBook(book.map((x, k) => k === j ? { ...x, sides: o.v, ...(o.v === "front" ? { back: "0" } : { back: x.front?.trim() || d.innerFront || "1" }), designId: x.designId || nextDesignId() } : x))}><span className="block font-semibold">{o.l}</span></button>)}
                    </div></div>
                    {b.sides === "front" ? <label className="block text-xs text-muted-foreground">সামনে কয় রং<input className={`${inp} mt-1 w-28 text-foreground`} inputMode="numeric" value={b.front ?? ""} placeholder={d.innerFront || "1"} onChange={(ev) => setBook(book.map((x, k) => k === j ? { ...x, front: clean(ev.target.value), back: "0" } : x))} /><span className="mt-1 block">শুধু সামনে ছাপা — পিছন খালি, এক পাশের ছাপা হিসাব</span></label> :
                    <div className={`grid gap-2 ${partSameColour !== null ? "grid-cols-1 sm:grid-cols-[7rem_1fr]" : "grid-cols-2 sm:grid-cols-[7rem_7rem_1fr]"}`}>
                      {partSameColour !== null ? <label className="text-xs text-muted-foreground">কয় রং<input className={`${inp} mt-1 w-full text-foreground`} inputMode="numeric" value={partSameColour} onChange={(ev) => { const value = clean(ev.target.value); setBook(book.map((x, k) => k === j ? { ...x, front: value, back: value } : x)); }} /></label> : <>
                        <label className="text-xs text-muted-foreground">সামনে রং<input className={`${inp} mt-1 w-full text-foreground`} inputMode="numeric" value={b.front ?? ""} placeholder={d.innerFront || "1"} onChange={(ev) => setBook(book.map((x, k) => k === j ? { ...x, front: clean(ev.target.value) } : x))} /></label>
                        <label className="text-xs text-muted-foreground">পিছনে রং<input className={`${inp} mt-1 w-full text-foreground`} inputMode="numeric" value={b.back ?? ""} onChange={(ev) => setBook(book.map((x, k) => k === j ? { ...x, back: clean(ev.target.value) } : x))} /></label>
                      </>}
                    </div>}
                    <div className="flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{b.sides === "front" ? "" : partSameColour !== null ? "একই ছাপা সব পৃষ্ঠায় বারবার হবে" : "পিছনে 0 = ওই ভাগের পিছন খালি"}</span><div className="flex gap-1"><button type="button" disabled={j === 0} className="h-10 rounded border-2 border-border px-3 disabled:opacity-40" onClick={() => { const next = [...book]; [next[j - 1], next[j]] = [next[j], next[j - 1]]; setBook(next); }}>↑</button><button type="button" disabled={j === book.length - 1} className="h-10 rounded border-2 border-border px-3 disabled:opacity-40" onClick={() => { const next = [...book]; [next[j + 1], next[j]] = [next[j], next[j + 1]]; setBook(next); }}>↓</button></div></div>
                  </div>;
                })}
              </div>
              <button type="button" className="min-h-11 rounded-md border-2 border-dashed border-primary px-3 py-2 text-sm font-semibold text-primary" onClick={() => { const last = book[book.length - 1]; setBook([...book, { pages: "", paper: last ? last.paper : -1, name: "", designMode: "same", designId: nextDesignId() }]); }}>+ আরেক অংশ যোগ করুন</button>
              {ranges.length > 0 && <div className="flex overflow-hidden rounded-lg border-2 border-border text-[11px] font-semibold">{ranges.map((r, k) => <div key={k} className={`${tone(r.paper)} min-w-[3.5rem] border-r border-background px-1 py-1.5 text-center leading-tight`} style={{ flexGrow: r.to - r.from + 1 }}><div className="truncate">{r.name}</div><div>{r.from}–{r.to}</div></div>)}</div>}
            </>}
            <label className="block text-xs text-muted-foreground">{lang === "bn" ? "ডিজাইনার/প্রেসের নির্দেশ (ঐচ্ছিক)" : "Designer/press instruction (optional)"}<textarea className="mt-1 min-h-12 w-full rounded-md border-2 border-border bg-background p-2 text-sm text-foreground outline-none focus:border-primary" value={d.specialInstruction ?? ""} onChange={(e) => set({ specialInstruction: e.target.value })} placeholder={lang === "bn" ? "লোগোর অবস্থান, মার্জিন, নম্বর শুরু বা অন্য দরকারি নির্দেশ" : "Logo position, margin, starting number or another production note"} /></label>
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

      <StepBox n={2} title={d.calendar ? "কাগজ ও মেশিন" : "মেশিন"} hint={d.calendar ? "বড় শিটের মাপ ও দাম দিন; টিক দেওয়া সব মেশিনে হিসাব করে সস্তাটা বাছা হবে" : "টিক দেওয়া সব মেশিনে হিসাব করে সস্তাটা বাছা হবে"}>
        <PaperMachineBox sheetW={d.sheetW} sheetH={d.sheetH} sheetPrice={d.sheetPrice} noRate={noRate}
          machineOnly={!d.calendar}
          onSheet={(p) => set(Object.fromEntries(Object.entries(p).map(([k, v]) => [k, clean(String(v))])) as Partial<DiaryState>)}>
          <PressExtrasRow spare={d.spare} gripper={d.gripper} margin={d.margin} gap={d.gap} onChange={(p) => set(p as Partial<DiaryState>)}
            gapOff={!d.calendar && d.binding === "forma" ? "ফর্মায় গ্যাপ লাগে না — এটা হিসাবে কাজ করবে না (স্পাইরাল/খোলা পাতায় কাজ করে)" : undefined} />
        </PaperMachineBox>
        {((num(d.sheetW) > 0 && Math.min(num(d.sheetW), num(d.sheetH) || 99) < 3) || (num(d.pageW) > 0 && Math.min(num(d.pageW), num(d.pageH) || 99) < 1)) && (
          <p className="mt-2 rounded-md border-2 border-destructive bg-destructive/10 p-2 text-sm font-bold text-destructive">{lang === "bn" ? "মাপ খুব ছোট দেখাচ্ছে — মাপ কি ইঞ্চিতে দিয়েছেন? উপরের একক (in / mm / cm) একবার দেখে নিন।" : "The size looks too small — did you enter it in inches? Please check the unit above (in / mm / cm)."}</p>
        )}
        {!ready && <p className="mt-2 text-sm text-muted-foreground">{d.calendar ? "পাতার মাপ, কপি আর বড় শিটের মাপ ও দাম দিলেই নিচে মেশিনের তুলনা আসবে।" : "পাতার মাপ, কপি এবং প্রতিটি অংশের পৃষ্ঠা ও কাগজ দিলেই নিচে মেশিনের তুলনা আসবে।"}</p>}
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
                    {!!c.plateDiff && <div className="text-muted-foreground">{lang === "bn" ? `Work-and-Turn-এর চেয়ে ${Math.abs(c.plateDiff)}টা প্লেট ${c.plateDiff > 0 ? "বেশি" : "কম"}` : `${Math.abs(c.plateDiff)} plates ${c.plateDiff > 0 ? "more" : "fewer"} than Work-and-Turn`}</div>}
                    {c.mixed && c.parts && !cal && <div>{c.parts.map((p) => `${p.name}: ${p.card.label}`).join(" · ")}</div>}
                    {c.mixed && !c.parts && <div>{cal ? `ভাগ অনুযায়ী মেশিন: ${[...new Set(c.unique?.lines.map((line) => line.machine.name) ?? [])].join(" + ")}` : `ভেতরের পাতা ${c.inner?.machine.name}-তে, আলাদা পৃষ্ঠা ${c.unique?.machine.name}-তে`}</div>}
                    <div>প্লেট {cardLines(c).reduce((x, l) => x + l.plates, 0)} · ফুল শিট {int(cardLines(c).reduce((x, l) => x + l.fullSheets, 0))}</div>
                    <div className="text-sm font-bold">{money(c.total)}</div>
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
          <div className="space-y-8">
            {mainLines.map((l) => layoutLine(l))}
            {bookParts.map((p, i) => {
              const ls = [...(p.card.unique?.lines ?? []), ...(p.card.inner?.lines ?? [])];
              const blanks = blanksOf(p);
              return (
                <div key={`bp-${i}`} className="space-y-2 rounded-xl border-4 border-l-[10px] p-3 shadow-md" style={{ borderColor: `hsl(var(--${["piece", "combo", "work-blue", "rough", "accent", "home-icon-red"][i % 6]}))` }}>
                  <p className="inline-block rounded-full px-4 py-1 text-base font-extrabold" style={{ background: `hsl(var(--${["piece", "combo", "work-blue", "rough", "accent", "home-icon-red"][i % 6]}))`, color: "hsl(var(--primary-foreground))" }}>{lang === "bn" ? "অংশ" : "Part"} {i + 1}: {p.name} <span className="text-sm font-semibold opacity-90">· {lang === "bn" ? "পৃষ্ঠা" : "pages"} {p.at || p.pages} · {formatIn(num(p.state.sheetW), unit)}×{formatIn(num(p.state.sheetH), unit)} {UNIT_LABEL_SHORT[unit]} · {p.card.label}</span></p>
                  {blanks > 0 && <p className="rounded-lg bg-accent/15 px-3 py-1.5 text-xs font-semibold">{lang === "bn" ? `${p.pages} পৃষ্ঠা ফর্মায় পুরো করতে শেষে ${blanks}টি খালি পৃষ্ঠা থাকবে।` : `To fill the last forma, ${blanks} blank pages are added at the end.`}</p>}
                  {ls.map((l, k) => layoutLine(l, p.state, `bp-${i}-${k}`))}
                </div>
              );
            })}
            {!d.calendar && d.binding !== "forma" && (
          <div className="mt-3">
            <OwnCutBox bn u={UNIT_LABEL_SHORT[unit]} w={d.cutW ?? ""} h={d.cutH ?? ""} status={quickOwnCut(num(d.cutW ?? ""), num(d.cutH ?? ""), num(d.sheetW), num(d.sheetH), machines)} extra={0} onChange={(cutW, cutH) => set({ cutW, cutH })} />
            {(d.cutW || d.cutH) && <p className="mt-1 text-[11px] text-muted-foreground">যে মেশিনে এই মাপ ঢোকে না বা পাতা বসে না, সেখানে সফটওয়্যারের সেরা কাটিং ধরা হবে।</p>}
          </div>
        )}
            {!cal && chosen.alt && chosen.unique && (
              <button type="button" onClick={() => set({ uniMethod: d.uniMethod ? "" : (chosen.alt!.method as "forma" | "leaflet") })}
                className="w-full rounded-xl border-2 border-dashed border-border p-3 text-left text-sm hover:bg-muted/50">
                <p className="font-semibold">{`আলাদা পৃষ্ঠা অন্যভাবে: ${methodL(chosen.alt.method)}`}</p>
                <p>{money(chosen.alt.total)} — {Math.abs(chosen.alt.total - chosen.unique.total) < 0.5 ? <span>একই দাম</span> : chosen.alt.total > chosen.unique.total
                  ? <span className="text-destructive">{money(chosen.alt.total - chosen.unique.total)} বেশি</span>
                  : <span className="text-primary">{money(chosen.unique.total - chosen.alt.total)} কম</span>}
                  <span className="text-xs text-muted-foreground"> · চাপলে এটাই বাছাই হবে{d.uniMethod ? " (আবার চাপলে সস্তায় ফিরবে)" : ""}</span></p>
                <div className="mt-2 max-w-sm">{chosen.alt.lines[0] && picture(chosen.alt.lines[0], true)}</div>
              </button>
            )}
          </div>
        </StepBox>
      )}


      {chosen && cal && chosen.alt && chosen.unique && (() => {
        const alt = chosen.alt, diff = alt.total - chosen.unique.total, B = lang === "bn";
        return (
          <StepBox n={5} title={B ? "অন্য উপায়" : "Other way"} hint={B ? "শুধু তুলনার জন্য — চাইলে এই উপায়ে করতে পারেন" : "For comparison — you can switch to it"}>
            <div className="space-y-3 rounded-xl border-2 border-dashed border-border p-4">
              <p className="text-base font-bold">{methodL(alt.method, true)}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <div className="rounded-lg border border-border bg-background p-2.5"><div className="text-[11px] text-muted-foreground">{B ? "দাম" : "Cost"}</div><div className="font-bold tabular-nums">{money(alt.total)}</div></div>
                <div className="rounded-lg border border-border bg-background p-2.5"><div className="text-[11px] text-muted-foreground">{B ? "তুলনা" : "Difference"}</div><div className={`font-bold ${Math.abs(diff) < 0.5 ? "" : diff > 0 ? "text-destructive" : "text-primary"}`}>{Math.abs(diff) < 0.5 ? (B ? "একই দাম" : "Same") : `${money(Math.abs(diff))} ${diff > 0 ? (B ? "বেশি" : "more") : (B ? "কম" : "less")}`}</div></div>
                <div className="rounded-lg border border-border bg-background p-2.5"><div className="text-[11px] text-muted-foreground">{B ? "প্লেট" : "Plates"}</div><div className="font-bold tabular-nums">{int(alt.lines.reduce((x, l) => x + l.plates, 0))}</div></div>
              </div>
              {alt.lines[0] && <details className="rounded-lg border border-border p-2"><summary className="cursor-pointer text-sm font-semibold">{B ? "ছবি দেখুন" : "Show picture"}</summary><div className="mt-2 max-w-sm">{picture(alt.lines[0], true)}</div></details>}
              <button type="button" onClick={() => set({ uniMethod: d.uniMethod ? "" : (alt.method as "forma" | "leaflet") })}
                className="rounded-lg border-2 border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/10">
                {d.uniMethod ? (B ? "সস্তা উপায়ে ফিরুন" : "Back to cheaper way") : (B ? "এই উপায়ে করুন" : "Use this way")}
              </button>
            </div>
          </StepBox>
        );
      })()}

      {chosen && (
        <StepBox n={cal ? (chosen?.alt && chosen?.unique ? 6 : 5) : 5} title="সব কাজের জন্য খরচ" hint="লেমিনেশন, বাইন্ডিং, ওয়ারো, হ্যাঙ্গার… — কাগজ, প্লেট, ছাপার রেট মেশিন থেকে আসে">
          <div className="space-y-2">
            <CostLinesEditor lines={s.extras} onChange={(extras) => upd({ extras })} ctx={costCtx} />
            {extrasAdded > 0 && <div className="flex justify-between border-t border-foreground/15 pt-1.5 text-sm"><span>বাড়তি খরচ মোট</span><b className="tabular-nums">{money(extrasAdded)}</b></div>}
          </div>
        </StepBox>
      )}

      {chosen && (
        <StepBox n={cal ? (chosen?.alt && chosen?.unique ? 7 : 6) : 6} title={cal ? "পুরো ক্যালেন্ডারের শিট, কাটিং ও ছাপার সারাংশ" : "পুরো ডাইরির শিট, কাটিং ও ছাপার সারাংশ"} hint={`বাছাই: ${chosen.label}`} tone="price">
          <div className="space-y-4">
            <DetailedSummary partWord="ভাগ"
              title={cal ? "পুরো ক্যালেন্ডারের শিট, কাটিং ও ছাপার সারাংশ" : "পুরো ডাইরির শিট, কাটিং ও ছাপার সারাংশ"}
              perLabel={cal ? "প্রতি ক্যালেন্ডার" : "প্রতি ডাইরি"}
              steps={[
                `কাগজ আনা: মোট বড় শিট ${int(sumL((l) => l.fullSheets))}টা (${(sumL((l) => l.fullSheets) / 500).toFixed(2)} রিম)`,
                `কাটিং ও মেশিন: ${Array.from(allLines.reduce((m, l) => { const k = l.machine?.name || "মেশিন"; m.set(k, (m.get(k) ?? 0) + 1); return m; }, new Map<string, number>())).map(([k, c]) => `${k}-এ ${c} ভাগ`).join(" + ")} — মেশিনে ছাপার কাগজ ${int(sumL((l) => l.pressSheets))}`,
                `ছাপার ধরন: প্রতিটা ভাগের নিচে আলাদা লেখা আছে`,
              ]}
              stats={[
                { label: "মোট বড় শিট কিনতে হবে", value: int(sumL((l) => l.fullSheets)), sub: `${(sumL((l) => l.fullSheets) / 500).toFixed(2)} রিম` },
                (() => {
                  const spareUnits = sumL((l) => (l.wtForma ?? l.forma)?.count ?? l.runs ?? 1);
                  const sp = Math.max(0, Math.round(num(d.spare ?? "")));
                  return { label: "অতিরিক্ত বড় শিট (ওয়েস্টেজ)", value: int(sp * spareUnits), sub: sp ? `প্রতি ফর্মা/রান ${int(sp)} × ${spareUnits}` : "মেকরেডি/নষ্ট" };
                })(),
                { label: "মেশিনে ছাপার কাগজ", value: Array.from(allLines.reduce((m, l) => { const k = l.machine?.name || "মেশিন"; m.set(k, (m.get(k) ?? 0) + l.pressSheets); return m; }, new Map<string, number>())).map(([k, c]) => `${int(c)} ${k}-এ`).join(" · ") || int(sumL((l) => l.pressSheets)), sub: `মোট ${int(sumL((l) => l.pressSheets))}` },
                { label: "মোট প্লেট", value: Array.from(allLines.reduce((m, l) => { const k = l.machine?.name || "মেশিন"; m.set(k, (m.get(k) ?? 0) + l.plates); return m; }, new Map<string, number>())).filter(([, c]) => c > 0).map(([k, c]) => `${int(c)}টা ${k} প্লেট`).join(" + ") || int(sumL((l) => l.plates)) },
                { label: "মোট ভাগ", value: Array.from(allLines.reduce((m, l) => { const k = l.machine?.name || "মেশিন"; m.set(k, (m.get(k) ?? 0) + 1); return m; }, new Map<string, number>())).map(([k, c]) => `${c}টা ${k}-এ`).join(" · ") || allLines.length, sub: `মোট ${allLines.length}টা ভাগ` },
              ]}
              prices={(() => {
                const base = sumL((l) => l.paper + l.plateCost + l.printCost);
                const rest = Math.round((chosen.total - base) * 100) / 100;
                const spareUnits = sumL((l) => (l.wtForma ?? l.forma)?.count ?? l.runs ?? 1);
                const sp = Math.max(0, Math.round(num(d.spare ?? "")));
                return [
                  { label: sp > 0 ? `কাগজ (মোট ওয়েস্টেজ ${int(sp * spareUnits)} বড় শিট যুক্ত)` : "কাগজ", amount: sumL((l) => l.paper) }, { label: "প্লেট", amount: sumL((l) => l.plateCost) }, { label: "ছাপা", amount: sumL((l) => l.printCost) },
                  ...(Math.abs(rest) > 0.01 ? [{ label: "বাঁধাই ও অন্যান্য (ভাগের ভেতরে)", amount: rest }] : []),
                  ...extras.filter((e) => e.total > 0).map((e, k) => ({ label: (e as { name?: string }).name || `ইনসার্ট ${k + 1}`, amount: e.total })),
                  ...s.extras.map((e) => ({ label: e.label || "বাড়তি খরচ", amount: costLineAmount(e, costCtx) })),
                ];
              })()}
              total={chosen.total + extraTotal + extrasAdded}
              perPiece={f.copies > 0 ? Math.round(((chosen.total + extraTotal + extrasAdded) / f.copies) * 100) / 100 : undefined}
              machines={Array.from(allLines.reduce((m, l) => {
                const k = l.machine?.name || "মেশিন"; const g = m.get(k) ?? { name: `${k}${l.machine?.w ? ` (${l.machine.w}×${l.machine.h})` : ""}`, parts: 0, plates: 0, sheets: 0, plateCost: 0, printCost: 0 };
                g.parts += 1; g.plates += l.plates; g.sheets! += l.pressSheets; g.plateCost! += l.plateCost; g.printCost! += l.printCost; m.set(k, g); return m;
              }, new Map<string, { name: string; parts: number; plates: number; sheets?: number; plateCost?: number; printCost?: number }>()).values())}
              parts={allLines.map((l) => ({
                title: `${l.label} · ${l.machine?.name || "মেশিন"}`,
                lines: [
                  cal && l.part === "unique" ? calendarCutText(d, l, lang === "bn") : diaryCutText(lineState(l), l, lang === "bn"),
                  `মোট বড় শিট কিনতে হবে ${int(l.fullSheets)} · মেশিনে ছাপার কাগজ ${int(l.pressSheets)}`,
                  ...((l.wtForma?.piece ?? l.forma?.piece) ? [`প্রতিটা বড় শিট থেকে ${(l.wtForma?.piece ?? l.forma?.piece)!.parts}টা কাগজ কাটা যায় · মেশিনে যাওয়া কাগজের মাপ ${formatIn((l.wtForma?.piece ?? l.forma?.piece)!.pieceW, unit)}×${formatIn((l.wtForma?.piece ?? l.forma?.piece)!.pieceH, unit)} ${UNIT_LABEL_SHORT[unit]}`] : []),
                  `প্লেট ${int(l.plates)}টা · প্লেট ${money(l.plateCost)} · ছাপা ${money(l.printCost)}`,
                  `কাগজের দাম ${money(l.paper)} · এই ভাগের মোট ${money(l.total)}`,
                ],
              }))}
              note={allLines.some((l) => (l.wtForma?.piece ?? l.forma?.piece)?.trimmed) ? trimPaperNote(lang === "bn") : undefined}
              totals={[
                { label: "মোট প্লেট", value: int(sumL((l) => l.plates)) },
                { label: "মোট বড় শিট কিনতে হবে", value: `${int(sumL((l) => l.fullSheets))} (${(sumL((l) => l.fullSheets) / 500).toFixed(2)} রিম)` },
                { label: "কাগজ", value: money(sumL((l) => l.paper)) },
                { label: "প্লেট", value: money(sumL((l) => l.plateCost)) },
                { label: "ছাপা", value: money(sumL((l) => l.printCost)) },
                ...(Math.abs(chosen.total - sumL((l) => l.paper + l.plateCost + l.printCost)) > 0.01 ? [{ label: "অন্যান্য খরচ", value: money(chosen.total - sumL((l) => l.paper + l.plateCost + l.printCost)) }] : []),
                { label: "মোট", value: money(chosen.total), strong: true },
              ]} />
            {bookParts.map((p, i) => <p key={`bc-${i}`} className="text-right text-sm font-bold">অংশ {i + 1} ({p.name}) মোট: {money(p.card.total)}</p>)}
            <div className="flex items-end justify-between border-t-2 border-primary/30 pt-3">
              <span className="text-sm text-muted-foreground">মোট</span>
              <span className="text-2xl font-extrabold text-primary tabular-nums">{money(chosen.total)}</span>
            </div>
            {extras.filter((e) => e.card).map((e, i) => (
              <div key={i} className="flex justify-between text-sm"><span>+ {cal ? `টপ শিট (${e.ins.name}, ${e.card!.label})` : `${e.ins.name} (${e.ins.pages} পৃষ্ঠা, ${e.card!.label})`}</span><b>{money(e.total)}</b></div>
            ))}
            {(extraTotal > 0 || extrasAdded > 0) && (
              <div className="flex items-end justify-between rounded-lg bg-primary/10 p-3">
                <span className="text-sm font-semibold">{cal ? "সব মিলিয়ে পুরো ক্যালেন্ডার" : "সব মিলিয়ে পুরো ডাইরি"}</span>
                <span className="text-2xl font-extrabold text-primary tabular-nums">{money(chosen.total + extraTotal + extrasAdded)}</span>
              </div>
            )}
            {!cal && <p className="text-xs text-muted-foreground">কভার লাগলে নিচে "একক যেকোনো কাজে ছাপার অংশ" যোগ করুন — সব মোটে যোগ হবে।</p>}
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
          <StepBox n={7} title="টপ শিট" hint="ক্যালেন্ডারের সবার উপরের 1টা পাতা — নিজের কাগজ ও দামে আলাদা হিসাব">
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
                  {e.lines.map((l, k) => <p key={k} className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-semibold break-words">{calendarCutText({ ...d, calendar: undefined, sheetW: ins.sheetW, sheetH: ins.sheetH }, l, lang === "bn")}</p>)}
                  {e.lines[0] && <div className="max-w-sm">{picture(e.lines[0], true)}</div>}
                </div>
              ) : <p className="text-sm text-muted-foreground">শিটের মাপ আর দাম দিলে হিসাব আসবে।</p>}
            </div>
          </StepBox>
        );
      })()}
      {ready && !cal && !hasBook && (
        <StepBox n={7} title="বইয়ের মাঝে অন্য কাগজের পাতা" hint="যেমন অফসেটের মাঝে আর্ট পেপারের পাতা — প্রতিটা কাগজ আলাদা হিসাব, সস্তা মেশিনে">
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

/** Draws hidden formas only when asked, 10 at a time, so 300+ page books don't freeze phones. */
function MoreFormas({ total, render }: { total: number; render: (k: number) => ReactNode }) {
  const [shown, setShown] = useState(0);
  return <div className="space-y-2">
    {Array.from({ length: Math.min(shown, total) }, (_, k) => render(k))}
    {shown < total && <button type="button" onClick={() => setShown((v) => v + 10)} className="w-full rounded-lg border border-border p-2 text-xs font-bold text-primary">
      {shown === 0 ? `বাকি ${total}টা ফর্মা দেখুন` : `আরও ${Math.min(10, total - shown)}টা দেখুন (বাকি ${total - shown})`}
    </button>}
    {shown > 0 && <button type="button" onClick={() => setShown(0)} className="text-xs text-muted-foreground underline">লুকান</button>}
  </div>;
}
