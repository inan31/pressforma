import { spineMm as spineCalcMm } from "@/lib/spine";
import UnitToggle from "@/components/UnitToggle";
import UnitInput from "@/components/UnitInput";
import StoredUnitInput from "@/components/StoredUnitInput";
import { useUnit } from "@/lib/useUnit";
import { formatIn, UNIT_LABEL } from "@/lib/units";
// Colour laser / photocopy page: an order of parts (sheet jobs / books) + extra costs + profit/VAT.
// Own engine (src/lib/laser); saves in digital_jobs with engine "laser". Old single-tab saves open as one part.
import { useEffect, useMemo, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, FileText, Save, Download, Eye, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StepBox, StepGuide } from "@/components/press/StepUI";
import PerPieceAsk from "@/components/press/PerPieceAsk";
import { computeSheets, comparePapers, computeBook, rankBookOptions, parseNum, type SheetItem, type LaserPaper, type LaserRates } from "@/lib/laser/compute";
import { bookSummary } from "@/lib/laser/bookSummary";
import { loadRates } from "@/lib/laser/rates";
import { buildLaserPDF, type PdfRow } from "@/lib/laser/pdf";
import { saveDigital } from "@/lib/digital/saves";
import { digitalSaveNamed } from "@/lib/digital/saveRules";
import { stashJobBridge } from "@/lib/quotation/fromJob";
import { sellingPrice } from "@/lib/press/selling";
import { taka } from "@/lib/press/engine";
import LaserLayout, { toneVar } from "./LaserLayout";
import PdfPreview from "@/components/press/PdfPreview";
import { sheetDrawing, coverDrawing, packedDrawings } from "@/lib/laser/layout";
import { sizeText, type DrawingPlan, type Fmt } from "@/lib/laser/geometry";
import { txPdf as tx } from "@/lib/autoTx";
import { pdfCur } from "@/lib/currency";
import { consumeAiLaserBridge } from "@/lib/ai/estimator/apply";
import { useAuth } from "@/hooks/useAuth";
import { useRequireAccount } from "@/components/auth/GuestDialogs";

const DRAFT = "laser-draft-v1";
const nid = () => Math.random().toString(36).slice(2, 10);
type Extra = { id: string; label: string; amount: string };
type PaperIn = { paperId: string; w: string; h: string; one: string; two: string };
type SheetIn = PaperIn & { items: SheetItem[]; margin: string; gap: string; waste: string; packing?: "together" | "separate" };
type BookIn = { packing?: "repeat" | "sequential"; creaseOn?: boolean; creaseCost?: string; creasePer?: "copy" | "job"; arrangement?: "cut" | "fold"; colorPageNumbers?: string; margin?: string; gap?: string; spineMm?: string; gsm?: string; spineExtra?: string; bindType?: "pin" | "glue"; coverBleedMm?: string; pages: string; bookW: string; bookH: string; copies: string; duplex: boolean; mode: "color" | "bw" | "mixed"; colorPages: string; inner: PaperIn; bwOne: string; bwTwo: string; cover: boolean; coverPaper: PaperIn; coverSides: "1" | "2"; lam: boolean; lamRate: string; bindingId: string; bindingRate: string; coverExtras?: Extra[] };
type Part = { id: string; kind: "sheet" | "book"; name: string; sheet: SheetIn; book: BookIn; extras?: Extra[] };
type Draft = {
  jobName: string; customer: string; parts: Part[]; active: string;
  extras: Extra[]; profit: string; extraPct: string; status?: "draft" | "final"; savedId?: string | null;
};
const BOOK_SIZES = [{ l: "A4", w: 8.27, h: 11.69 }, { l: "A5", w: 5.83, h: 8.27 }, { l: "Letter", w: 8.5, h: 11 }, { l: "Legal", w: 8.5, h: 14 }];
const pin = (p?: LaserPaper): PaperIn => ({ paperId: p?.id ?? "", w: String(p?.w ?? ""), h: String(p?.h ?? ""), one: String(p?.one ?? ""), two: String(p?.two ?? "") });
const blank = (): SheetItem => ({ id: nid(), name: "", w: "", h: "", qty: "", sides: "1" });

function freshSheet(): SheetIn { return { ...pin(), items: [blank()], margin: "", gap: "", waste: "", packing: "together" }; }
/** New books start blank: no paper, rate or binding is pre-selected — the user fills every box. */
function freshBook(): BookIn {
  return { packing: "repeat", creaseOn: false, creaseCost: "", creasePer: "copy", arrangement: "cut", colorPageNumbers: "", margin: "", gap: "", spineMm: "", gsm: "", spineExtra: "", coverBleedMm: "", pages: "", bookW: "", bookH: "", copies: "", duplex: true, mode: "color", colorPages: "", inner: pin(), bwOne: "", bwTwo: "", cover: false, coverPaper: pin(), coverSides: "1", lam: false, lamRate: "", bindingId: "", bindingRate: "" };
}
/** Spine mm: typed value wins; otherwise pages × GSM ÷ 2000 + extra (shop rule). Size only, never price. */
function effSpineMm(bk: BookIn): number {
  if (bk.bindType === "pin") return 0;
  const typed = parseNum(bk.spineMm);
  if (bk.spineMm && bk.spineMm.trim() !== "") return typed;
  const pages = parseNum(bk.pages), gsm = parseNum(bk.gsm);
  if (!(pages > 0) || !(gsm > 0)) return 0;
  return Math.round((spineCalcMm(pages, gsm) + Math.max(0, parseNum(bk.spineExtra))) * 10) / 10;
}
const newPart = (kind: Part["kind"]): Part => ({ id: nid(), kind, name: "", sheet: freshSheet(), book: freshBook() });
function fresh(): Draft {
  const p = newPart("sheet");
  return { jobName: "", customer: "", parts: [p], active: p.id, extras: [], profit: "", extraPct: "" };
}
type Legacy = Partial<Draft> & { tab?: "sheet" | "book"; sheet?: Partial<SheetIn>; book?: Partial<BookIn> };
/** Old saves had one tab (sheet or book); they open as a single part with the same numbers. Missing packing = "separate". */
function normalizeDraft(d0: Legacy): Draft {
  const f = fresh();
  const fixPart = (p: { id?: string; kind?: Part["kind"]; name?: string; sheet?: Partial<SheetIn>; book?: Partial<BookIn> }): Part => ({
    id: p.id || nid(), kind: p.kind === "book" ? "book" : "sheet", name: p.name ?? "",
    sheet: { ...freshSheet(), ...(p.sheet ? { packing: "separate" as const } : {}), ...p.sheet } as SheetIn,
    book: { ...freshBook(), ...(p.book ? { cover: true } : {}), ...p.book } as BookIn,
  });
  const parts = Array.isArray(d0.parts) && d0.parts.length ? d0.parts.map(fixPart) : [fixPart({ kind: d0.tab ?? "sheet", sheet: d0.sheet, book: d0.book })];
  const { tab: _t, sheet: _s, book: _b, ...rest } = d0;
  return { ...f, ...rest, parts, active: parts.some((p) => p.id === d0.active) ? d0.active! : parts[0].id } as Draft;
}
function loadDraft(): Draft {
  try { const d = JSON.parse(localStorage.getItem(DRAFT) || "null"); if (d && (d.parts || (d.sheet && d.book))) return normalizeDraft(d); } catch { /* ignore */ }
  return fresh();
}
const paperOf = (p: PaperIn) => ({ w: parseNum(p.w), h: parseNum(p.h), one: parseNum(p.one), two: parseNum(p.two) });
const layOf = (s: SheetIn) => ({ margin: parseNum(s.margin), gap: parseNum(s.gap), wastePct: parseNum(s.waste) });
const bookInput = (bk: BookIn) => ({
  pages: parseNum(bk.pages), bookW: parseNum(bk.bookW), bookH: parseNum(bk.bookH), copies: parseNum(bk.copies), duplex: bk.duplex,
  mode: bk.mode, colorPages: parseNum(bk.colorPages), inner: paperOf(bk.inner), bwOne: parseNum(bk.bwOne), bwTwo: parseNum(bk.bwTwo),
  cover: bk.cover ? { paper: paperOf(bk.coverPaper), sides: (bk.coverSides === "2" ? 2 : 1) as 1 | 2, lam: bk.lam, lamPerSheet: parseNum(bk.lamRate) } : null,
  bindingRate: parseNum(bk.bindingRate), arrangement: bk.arrangement ?? "cut", colorPageNumbers: bk.colorPageNumbers, margin: parseNum(bk.margin), gap: parseNum(bk.gap), spineMm: effSpineMm(bk), coverBleedMm: parseNum(bk.coverBleedMm),
  packing: bk.packing ?? "sequential", crease: { on: !!bk.creaseOn, cost: parseNum(bk.creaseCost), per: bk.creasePer ?? "copy" },
});
/** Everything one part costs and draws — pure, from saved inputs only. */
const sumEx = (l?: Extra[]) => (l ?? []).reduce((a, e) => a + parseNum(e.amount), 0);
/** A part with only "অন্যান্য খরচ" (no printing) still counts — its cost is just those lines. */
function calcPart(p: Part, fmt: Fmt) {
  const own = sumEx(p.extras);
  const r = calcPrint(p, fmt);
  const coverEx = p.kind === "book" && p.book.cover ? sumEx(p.book.coverExtras) : 0;
  const empty = p.kind === "sheet" ? !p.sheet.items.some((i) => parseNum(i.w) || parseNum(i.h) || parseNum(i.qty)) : !(parseNum(p.book.pages) || parseNum(p.book.copies));
  const onlyEx = empty && (own + coverEx) !== 0;
  return { ...r, own, coverEx, onlyEx, printCost: onlyEx ? 0 : r.cost, cost: (onlyEx ? 0 : r.cost) + own + coverEx, ready: r.ready || onlyEx };
}
function calcPrint(p: Part, fmt: Fmt) {
  if (p.kind === "sheet") {
    const paper = paperOf(p.sheet), lay = layOf(p.sheet);
    const sr = computeSheets(p.sheet.items, paper, lay, p.sheet.packing ?? "separate");
    const drawings: DrawingPlan[] = sr.forms ? packedDrawings(sr.forms, sr.lines, paper.w, paper.h, fmt) : sr.lines.filter((l) => l.ups > 0).map((l, i) => sheetDrawing(l, paper.w, paper.h, lay.margin, lay.gap, i, fmt));
    return { sr, br: null, cost: sr.cost, ready: sr.lines.length > 0 && sr.fits, drawings };
  }
  const bk = p.book, br = computeBook(bookInput(bk));
  const drawings: DrawingPlan[] = (br.rep ? br.rep.forms : br.plan.sheets).flatMap((s) => s.back ? [s.front, s.back] : [s.front]);
  if (bk.cover && br.coverUps) drawings.push(coverDrawing(parseNum(bk.coverPaper.w), parseNum(bk.coverPaper.h), parseNum(bk.bookW), parseNum(bk.bookH), effSpineMm(bk), parseNum(bk.coverBleedMm), fmt));
  return { sr: null, br, cost: br.total, ready: br.pages > 0 && br.copies > 0 && br.fits, drawings };
}
/** Part title numbered within its own kind (sheet parts and book parts are counted separately). */
const partTitle = (p: Part, n: number) => p.name.trim() || `অংশ ${n + 1}`;

function PaperPick({ value, onChange, papers, label, kinds }: { value: PaperIn; onChange: (p: PaperIn) => void; papers: LaserPaper[]; label: string; kinds?: LaserPaper["kind"][] }) {
  const { unit } = useUnit();
  const list = kinds ? papers.filter((p) => kinds.includes(p.kind)) : papers;
  return (
    <div className="space-y-2">
      <label className="flex flex-col gap-1 text-sm font-semibold">{label}
        <select className="h-10 rounded-md border-2 border-border bg-background px-2 text-sm" value={value.paperId} onChange={(e) => onChange(pin(papers.find((p) => p.id === e.target.value)))}>
          <option value="">নিজের মাপ/দাম</option>
          {list.map((p) => <option key={p.id} value={p.id}>{p.name} — {formatIn(p.w,unit)}×{formatIn(p.h,unit)} {UNIT_LABEL[unit]}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3 text-xs text-muted-foreground sm:grid-cols-4">
        <label className="flex flex-col gap-1">চওড়া ({UNIT_LABEL[unit]})<UnitInput className="h-11 w-full min-w-0" value={value.w} onChange={(v) => onChange({ ...value, paperId: "", w: v })} /></label>
        <label className="flex flex-col gap-1">লম্বা ({UNIT_LABEL[unit]})<UnitInput className="h-11 w-full min-w-0" value={value.h} onChange={(v) => onChange({ ...value, paperId: "", h: v })} /></label>
        <label className="flex flex-col gap-1">শুধু সামনে / শিট ৳<Input className="h-11 w-full min-w-0" inputMode="decimal" value={value.one} onChange={(e) => onChange({ ...value, one: e.target.value })} /></label>
        <label className="flex flex-col gap-1">সামনে-পেছনে / শিট ৳<Input className="h-11 w-full min-w-0" inputMode="decimal" value={value.two} onChange={(e) => onChange({ ...value, two: e.target.value })} /></label>
      </div>
    </div>
  );
}

export default function LaserPrint({ onDraft, onOpenSaved, onReset }: { onDraft?: () => void; onOpenSaved?: (data: unknown, id: string) => void; onReset?: () => void }) {
  void onReset;
  const { unit } = useUnit();
  const fmt: Fmt = (n) => `${formatIn(n, unit)} ${UNIT_LABEL[unit]}`;
  const openingSaved = useRef(false);
  const draftCallback = useRef(onDraft); draftCallback.current = onDraft;
  const navigate = useNavigate();
  const [d, setD] = useState<Draft>(loadDraft);
  const [rates, setRates] = useState<LaserRates>(loadRates);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<ArrayBuffer | null>(null);
  const [showCmp, setShowCmp] = useState(false);
  const [showCover, setShowCover] = useState(false);
  const [showBookCmp, setShowBookCmp] = useState(false);
  useEffect(() => {
    const raw = sessionStorage.getItem("pf-open-laser");
    if (!raw) return;
    sessionStorage.removeItem("pf-open-laser");
    try { const o = JSON.parse(raw) as { id: string; data: Draft }; if (onOpenSaved) { openingSaved.current = true; onOpenSaved(o.data, o.id); } else setD(normalizeDraft({ ...o.data, savedId: o.id })); toast.success("হিসাব খোলা হয়েছে"); } catch { /* ignore */ }
  }, []);
  useEffect(() => {
    const b = consumeAiLaserBridge();
    if (!b) return;
    const p = newPart(b.kind);
    p.name = b.jobName;
    if (b.kind === "book") {
      p.book = { ...freshBook(), pages: b.pages, bookW: b.w, bookH: b.h, copies: b.qty, duplex: b.sides === "2" };
    } else {
      p.sheet = { ...freshSheet(), items: [{ id: nid(), name: b.jobName, w: b.w, h: b.h, qty: b.qty, sides: b.sides }] };
    }
    setD({ jobName: b.jobName, customer: "", parts: [p], active: p.id, extras: [], profit: "", extraPct: "" });
    toast.success("AI Smart Estimator values applied — pick paper & per-sheet rates");
  }, []);
  useEffect(() => { if (openingSaved.current) return; localStorage.setItem(DRAFT, JSON.stringify(d)); draftCallback.current?.(); }, [d]);
  useEffect(() => {
    const on = () => setRates(loadRates());
    window.addEventListener("pf-laser-rates", on); window.addEventListener("pf:settings-changed", on); window.addEventListener("storage", on);
    return () => { window.removeEventListener("pf-laser-rates", on); window.removeEventListener("pf:settings-changed", on); window.removeEventListener("storage", on); };
  }, []);
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const { user } = useAuth();
  const { requireAccount } = useRequireAccount();
  const cur = d.parts.find((p) => p.id === d.active) ?? d.parts[0];
  const kind = cur.kind;
  const setPart = (p: Partial<Part>) => setD((x) => ({ ...x, parts: x.parts.map((q) => (q.id === cur.id ? { ...q, ...p } : q)) }));
  const setSheet = (p: Partial<SheetIn>) => setD((x) => ({ ...x, parts: x.parts.map((q) => (q.id === cur.id ? { ...q, sheet: { ...q.sheet, ...p } } : q)) }));
  const setBook = (p: Partial<BookIn>) => setD((x) => ({ ...x, parts: x.parts.map((q) => (q.id === cur.id ? { ...q, book: { ...q.book, ...p } } : q)) }));
  const setItem = (id: string, p: Partial<SheetItem>) => setSheet({ items: cur.sheet.items.map((i) => (i.id === id ? { ...i, ...p } : i)) });
  const addPart = (k: Part["kind"]) => { const p = newPart(k); setD((x) => ({ ...x, parts: [...x.parts, p], active: p.id })); };
  const removePart = (id: string) => { if (!confirm("এই অংশটা মুছে ফেলবেন?")) return; setD((x) => { const parts = x.parts.filter((p) => p.id !== id); const gone = x.parts.find((p) => p.id === id); return { ...x, parts, active: x.active === id ? (parts.find((p) => p.kind === gone?.kind) ?? parts[0]).id : x.active }; }); };

  const results = useMemo(() => d.parts.map((p) => calcPart(p, fmt)), [d.parts, unit]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Only parts of the selected kind (sheet OR book) count — the two never mix in totals, save or PDF. */
  const vis = d.parts.map((p, i) => ({ p, i })).filter((x) => x.p.kind === kind);
  const nOf = (i: number) => vis.findIndex((x) => x.i === i);
  const ci = Math.max(0, d.parts.findIndex((p) => p.id === cur.id));
  const res = results[ci];
  const sheet = cur.sheet;
  const lay = layOf(sheet);
  const sheetPaper = paperOf(sheet);
  const sr = res.sr ?? computeSheets([], sheetPaper, lay);
  const curKind = rates.papers.find((p) => p.id === sheet.paperId)?.kind;
  const cmp = useMemo(() => (showCmp && kind === "sheet" && curKind ? comparePapers(sheet.items, rates.papers, curKind, lay, sheet.packing ?? "separate") : []), [showCmp, kind, sheet, rates, curKind]); // eslint-disable-line react-hooks/exhaustive-deps
  const bk = cur.book;
  const br = res.br ?? computeBook(bookInput(bk));
  const bookOpts = useMemo(() => kind !== "book" || bk.mode === "bw" || !(parseNum(bk.pages) > 0) ? [] : rankBookOptions({ pages: parseNum(bk.pages), bookW: parseNum(bk.bookW), bookH: parseNum(bk.bookH), copies: parseNum(bk.copies), duplex: bk.duplex, mode: bk.mode, colorPages: parseNum(bk.colorPages), inner: paperOf(bk.inner), bwOne: parseNum(bk.bwOne), bwTwo: parseNum(bk.bwTwo), bindingRate: 0, colorPageNumbers: bk.colorPageNumbers, margin: parseNum(bk.margin), gap: parseNum(bk.gap) }, rates.papers).slice(0, 6), [kind, bk, rates]);
  const drawings = res.drawings;
  const coverDescription = `মলাট ${formatIn(br.cover.openW,unit)}×${formatIn(br.cover.openH,unit)} ${UNIT_LABEL[unit]} · স্পাইন ${formatIn(effSpineMm(bk)/25.4,unit)} ${UNIT_LABEL[unit]}`;
  const bindName = rates.bindings.find((b) => b.id === bk.bindingId)?.name ?? "বাঁধাই";
  const extrasSum = d.extras.reduce((a, e) => a + parseNum(e.amount), 0);
  const partsSum = vis.reduce((a, x) => a + results[x.i].cost, 0);
  const production = Math.round((partsSum + extrasSum) * 100) / 100;
  const grand = sellingPrice(production, d.profit, d.extraPct);
  const factor = production ? grand / production : 1;
  const rp = (n: number) => Math.round(n * factor * 100) / 100;
  /** Which shared sheet designs (1-based, as in the layout titles) an item sits on. */
  const formsOf = (idx: number) => (sr.forms ?? []).map((f, k) => (f.items[idx] ? k + 1 : 0)).filter(Boolean);

  const rows = (): PdfRow[] => {
    const out: PdfRow[] = [];
    vis.forEach(({ p, i: pi }, vn) => {
      const r = results[pi];
      const pre = vis.length > 1 ? `${p.name.trim() || tx(`অংশ ${vn + 1}`)} — ` : "";
      if (r.onlyEx) { /* extras only */ } else if (p.kind === "sheet" && r.sr) {
        const pp = paperOf(p.sheet), s = r.sr;
        for (const l of s.lines) out.push({ text: `${pre}${l.name || tx("কালার প্রিন্ট")} — ${formatIn(l.w,unit)}×${formatIn(l.h,unit)} ${UNIT_LABEL[unit]}, ${tx(l.sides === 2 ? "দুই পিঠ" : "এক পিঠ")}`, qty: tx(`${l.qty} পিস`), amount: rp(l.cost), note: tx(s.forms ? `${formatIn(pp.w,unit)}×${formatIn(pp.h,unit)} ${UNIT_LABEL[unit]} শিট, অন্য কাজের সাথে একসাথে ছাপা · নিজের ভাগ ${l.sheets} শিট` : `${formatIn(pp.w,unit)}×${formatIn(pp.h,unit)} ${UNIT_LABEL[unit]} শিটে ${l.ups}টা · ${l.sheets} শিট${l.wasteSheets ? ` (নষ্ট ${l.wasteSheets})` : ""} × ${pdfCur()} ${l.rate}`) });
      } else if (p.kind === "book" && r.br) {
        const b = p.book, x = r.br;
        const kindTxt = b.mode === "color" ? "কালার" : b.mode === "bw" ? "সাদা-কালো" : `মিশ্র (${x.colorPages} কালার, ${x.bwPages} সাদা-কালো)`;
        const bind = rates.bindings.find((q) => q.id === b.bindingId)?.name ?? "বাঁধাই";
        out.push({ text: `${pre}${tx(`বই — ${x.pages} পৃষ্ঠা, ${formatIn(parseNum(b.bookW),unit)}×${formatIn(parseNum(b.bookH),unit)} ${UNIT_LABEL[unit]}, ${kindTxt}, ${b.duplex ? "দুই পিঠে" : "এক পিঠে"} ছাপা`)}`, qty: tx(`${x.copies} কপি`), amount: rp(x.inner), note: tx(`প্রতি কপি ${x.leaves} পাতা · মোট ${bookSummary(x, b.arrangement === "fold", b.duplex).sheets} শিট · ${b.arrangement === "fold" ? "দুই পাতা একসাথে, মাঝে ভাঁজ করা সিট" : "ভাঁজ ছাড়া আলাদা আলাদা সিঙ্গেল পাতা"}`) });
        if (b.cover) out.push({ text: `${pre}${tx(`মলাট ${formatIn(x.cover.openW,unit)}×${formatIn(x.cover.openH,unit)} ${UNIT_LABEL[unit]} — ${b.coverSides === "2" ? "দুই পিঠ" : "এক পিঠ"}`)}`, qty: tx(`${x.coverSheets} শিট`), amount: rp(x.coverCost), note: tx(`এক শিটে ${x.coverUps}টা মলাট`) });
        if (x.lamCost) out.push({ text: `${pre}${tx("মলাটে লেমিনেশন")}`, qty: tx(`${x.coverSheets} শিট`), amount: rp(x.lamCost) });
        if (x.crease) out.push({ text: `${pre}${tx("স্পাইনে ক্রিজিং / ডাই কাটিং")}`, qty: b.creasePer === "job" ? "1" : tx(`${x.copies} কপি`), amount: rp(x.crease) });
        if (x.binding) out.push({ text: `${pre}${bind}`, qty: tx(`${x.copies} কপি`), amount: rp(x.binding) });
        if (b.cover) for (const e of b.coverExtras ?? []) if (parseNum(e.amount)) out.push({ text: `${pre}${tx("মলাট")} — ${e.label || tx("অন্যান্য")}`, qty: "1", amount: rp(parseNum(e.amount)) });
      }
      for (const e of p.extras ?? []) if (parseNum(e.amount)) out.push({ text: `${pre}${e.label || tx("অন্যান্য")}`, qty: "1", amount: rp(parseNum(e.amount)) });
    });
    for (const e of d.extras) if (parseNum(e.amount)) out.push({ text: e.label || tx("অন্যান্য"), qty: "1", amount: rp(parseNum(e.amount)) });
    return out;
  };

  const ready = vis.length > 0 && vis.every((x) => results[x.i].ready);
  const notReady = () => { const i = vis.find((x) => !results[x.i].ready)?.i ?? -1; return i >= 0 ? `${partTitle(d.parts[i], nOf(i))} — আগে মাপ, সংখ্যা আর কাগজ ঠিক করুন` : "আগে মাপ, সংখ্যা আর কাগজ ঠিক করুন"; };
  const allDrawings = () => vis.flatMap(({ p, i }) => results[i].drawings.map((g) => (vis.length > 1 ? { ...g, title: `${partTitle(p, nOf(i))} · ${g.title}` } : g)));
  const pdf = async (showCost: boolean, showPreview = false) => {
    if (!ready) return toast.error(notReady());
    if (!showPreview && !digitalSaveNamed(d.jobName, d.customer)) return toast.error("কাজের নাম বা কাস্টমারের নাম লিখুন");
    setBusy(true);
    try {
      const title = tx(kind === "book" ? "বই প্রিন্ট কোটেশন" : "কালার প্রিন্ট কোটেশন");
      const doc = await buildLaserPDF({ title, jobName: d.jobName, customer: d.customer, rows: rows(), grand, showCost, production, layouts: showCost ? allDrawings().map((g) => ({ ...g, title: tx(g.title), note: tx(g.note), legend: g.legend?.map((x) => ({ ...x, label: tx(x.label) })) })) : undefined, fmt });
      if (showPreview) setPreview(doc.output("arraybuffer"));
      else {
        if (user) {
          const id = await saveDigital(d.savedId ?? null, d.jobName.trim(), d.customer.trim(), { ...d, status: "final", savedId: undefined, engine: "laser" }, grand);
          set({ savedId: id, status: "final" });
        }
        doc.save(`${(d.jobName || d.customer || "laser").replace(/\s+/g, "-")}${showCost ? "-cost" : ""}.pdf`);
        toast.success(user ? "PDF ডাউনলোড — হিসাব সেভ হয়েছে" : "PDF ডাউনলোড হয়েছে");
      }
    } catch { toast.error("PDF বা সেভ হয়নি — ইন্টারনেট ও সদস্যপদ দেখুন"); }
    finally { setBusy(false); }
  };
  const toBill = () => {
    if (!ready) return toast.error(notReady());
    const lines = rows().map((r) => ({ id: nid(), description: r.text, qty: 1, unitPrice: r.amount, total: r.amount }));
    stashJobBridge({ source: "job", jobName: d.jobName.trim(), paperLabel: "", variantLabel: "", lines, customer: d.customer ? { name: d.customer } : undefined });
    navigate("/quotation?from=job");
  };
  void toBill; void FileText; void Eye;
  const save = async (status: "draft" | "final") => {
    if (!digitalSaveNamed(d.jobName, d.customer)) return toast.error("কাজের নাম বা কাস্টমারের নাম লিখুন");
    if (!(await requireAccount())) return;
    setBusy(true);
    try { const id = await saveDigital(d.savedId ?? null, d.jobName.trim(), d.customer.trim(), { ...d, status, savedId: undefined, engine: "laser" }, grand); set({ savedId: id, status }); toast.success("হিসাব সেভ হয়েছে"); }
    catch { toast.error("সেভ করা যায়নি"); } finally { setBusy(false); }
  };
  const summary = bookSummary(br, bk.arrangement === "fold", bk.duplex);
  const fitError = !br.plan.valid ? br.plan.error : (br.rep ? !br.rep.fit.ups : !br.plan.fit.ups)
    ? (bk.arrangement === "fold" ? "ভাঁজের জন্য দুই পৃষ্ঠার খোলা অংশ এই শিটে বসছে না — বড় কাগজ বাছুন" : "বইয়ের এক পাতার মাপ এই শিটে বসছে না — বড় কাগজ বাছুন")
    : bk.cover && !br.coverUps ? "খোলা মলাট এই কাগজে বসছে না — মলাটের বড় কাগজ বাছুন" : "";
  const n0 = kind === "sheet" ? 4 : 5; // layout step number
  const coverPlan = kind === "book" && bk.cover && br.coverUps ? coverDrawing(parseNum(bk.coverPaper.w), parseNum(bk.coverPaper.h), parseNum(bk.bookW), parseNum(bk.bookH), effSpineMm(bk), parseNum(bk.coverBleedMm), fmt) : null;
  void sizeText;

  return (
    <div className="container space-y-8 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold">কালার লেজার / ফটোকপি</h1><Button variant="outline" size="sm" onClick={() => { if (confirm("এই অর্ডারের সব লেখা মুছে নতুন করে শুরু করবেন?")) setD(fresh()); }}><RotateCcw className="h-4 w-4" /> রিসেট</Button></div>
      <UnitToggle />
      <StepGuide steps={kind === "sheet" ? ["কাজের তালিকা", "কাগজ", "মাপ ও সংখ্যা", "লেআউট", "খরচ", "অন্যান্য খরচ ও দাম", "সেভ"] : ["কাজের তালিকা", "বইয়ের মাপ ও পাতা", "ভেতরের কাগজ", "মলাট", "লেআউট", "খরচ", "অন্যান্য খরচ ও দাম", "সেভ"]} />
      <StepBox n={1} title="কাজের তালিকা" hint="শিট বা বই বাছুন। যেটা বাছবেন, শুধু সেটার অংশগুলো মিলিয়ে দাম হবে।">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-semibold">কাস্টমার<Input value={d.customer} onChange={(e) => set({ customer: e.target.value })} /></label>
          <label className="flex flex-col gap-1 text-sm font-semibold">কাজের নাম<Input value={d.jobName} onChange={(e) => set({ jobName: e.target.value })} /></label>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2" role="tablist" aria-label="শিট না বই">
          {(["sheet", "book"] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={kind === k} data-ro-ok
              onClick={() => { if (kind === k) return; const f = d.parts.find((p) => p.kind === k); if (f) set({ active: f.id }); else addPart(k); }}
              className={`min-h-12 rounded-lg border-2 text-base font-bold ${kind === k ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}>
              {k === "sheet" ? "শিট" : "বই"}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="অংশ">
          {d.parts.map((p, i) => ({ p, i })).filter((x) => x.p.kind === kind).map(({ p, i }, n) => (
            <div key={p.id} className="relative">
              <button type="button" role="tab" aria-selected={p.id === cur.id} data-ro-ok onClick={() => set({ active: p.id })}
                className={`min-h-12 rounded-lg border-2 border-l-[8px] py-2 pl-3 text-left text-sm ${vis.length > 1 ? "pr-8" : "pr-3"} ${p.id === cur.id ? "bg-primary/10 font-bold" : "bg-background"}`} style={{ borderColor: toneVar(i) }}>
                <span className="block">অংশ {n + 1}{p.name.trim() ? `: ${p.name.trim()}` : ""}</span>
                <span className="block text-xs text-muted-foreground">{results[i].ready ? taka(results[i].cost) : "তথ্য দিন"}</span>
              </button>
              {vis.length > 1 && <button type="button" aria-label="অংশ মুছুন" className="absolute right-1 top-1 rounded p-1 text-destructive hover:bg-destructive/10" onClick={() => removePart(p.id)}><X className="h-4 w-4" /></button>}
            </div>
          ))}
          <Button variant="outline" className="min-h-12 border-dashed" onClick={() => addPart(kind)}><Plus className="h-4 w-4" /> অংশ বাড়ান</Button>
        </div>
        <label className="mt-3 flex flex-col gap-1 text-xs text-muted-foreground">নাম (ইচ্ছা হলে)<Input className="h-9 max-w-xs" value={cur.name} onChange={(e) => setPart({ name: e.target.value })} /></label>
      </StepBox>

      {kind === "sheet" ? (
        <>
          <StepBox n={2} title="কাগজ বাছুন" hint="দোকানে যে কাটা শিট আছে">
            <PaperPick label="কাগজ / শিট" papers={rates.papers} value={sheet} onChange={(p) => setSheet(p)} />
            <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
              <label className="flex flex-col gap-1">চারপাশে খালি ({UNIT_LABEL[unit]})<UnitInput className="h-9 w-24" value={sheet.margin} onChange={(v) => setSheet({ margin: v })} /></label>
              <label className="flex flex-col gap-1">প্রতিটা প্রোডাক্টের মাঝে গ্যাপ<UnitInput className="h-9 w-24" value={sheet.gap} onChange={(v) => setSheet({ gap: v })} /></label>
              <label className="flex flex-col gap-1">নষ্ট শিট %<Input className="h-9 w-24" inputMode="decimal" value={sheet.waste} onChange={(e) => setSheet({ waste: e.target.value })} /></label>
            </div>
            <label className="mt-3 flex items-center gap-2 rounded-lg border-2 border-primary/40 bg-primary/5 p-2 text-sm font-semibold"><input type="checkbox" className="h-5 w-5" checked={(sheet.packing ?? "separate") === "together"} onChange={(e) => setSheet({ packing: e.target.checked ? "together" : "separate" })} />সব কাজ এক শিটে সাজাও (কাগজ বাঁচে)</label>
          </StepBox>
          <StepBox n={3} title="কাজগুলো লিখুন" hint={`মাপ ${UNIT_LABEL[unit]} · প্রতিটা কাস্টমারের কাজ আলাদা লাইনে`}>
            <div className="space-y-3">
              {sheet.items.map((it, k) => {
                const li = sr.lines.findIndex((x) => x.id === it.id);
                const l = li >= 0 ? sr.lines[li] : undefined;
                return (
                  <div key={it.id} className="rounded-lg border-2 border-l-[8px] p-3" style={{ borderColor: toneVar(k) }}>
                    <div className="flex flex-wrap items-end gap-2 text-xs text-muted-foreground">
                      <span className="grid h-7 w-7 place-items-center rounded-full text-xs font-bold text-primary-foreground" style={{ background: toneVar(k) }}>{k + 1}</span>
                      <label className="flex flex-col gap-1">নাম<Input className="h-9 w-36" value={it.name} onChange={(e) => setItem(it.id, { name: e.target.value })} placeholder="যেমন কার্ড" /></label>
                      <label className="flex flex-col gap-1">চওড়া<UnitInput className="h-9 w-16" value={it.w} onChange={(v) => setItem(it.id, { w: v })} /></label>
                      <label className="flex flex-col gap-1">লম্বা<UnitInput className="h-9 w-16" value={it.h} onChange={(v) => setItem(it.id, { h: v })} /></label>
                      <label className="flex flex-col gap-1">কয়টা<Input className="h-9 w-20" inputMode="numeric" value={it.qty} onChange={(e) => setItem(it.id, { qty: e.target.value })} /></label>
                      <label className="flex flex-col gap-1">ছাপা
                        <select className="h-9 rounded-md border border-border bg-background px-2 text-sm text-foreground" value={it.sides} onChange={(e) => setItem(it.id, { sides: e.target.value as "1" | "2" })}><option value="1">এক পিঠ</option><option value="2">দুই পিঠ</option></select>
                      </label>
                      {sheet.items.length > 1 && <Button size="icon" variant="ghost" className="text-destructive" aria-label="কাজ মুছুন" onClick={() => setSheet({ items: sheet.items.filter((x) => x.id !== it.id) })}><Trash2 className="h-4 w-4" /></Button>}
                    </div>
                    {l && !l.ups && <p className="mt-2 text-sm font-semibold text-destructive">এই মাপ শিটে বসে না — বড় কাগজ বাছুন</p>}
                    {l && l.ups > 0 && sr.fits && <p className="mt-2 text-sm">{sr.forms ? <>{l.qty}টা · ছাপার শিট {formsOf(li).join(", ")}-এ বসেছে · নিজের ভাগ <b>{taka(l.cost)}</b></> : <>{l.qty}টা · এক শিটে {l.ups}টা · {l.sheets} শিট · <b>{taka(l.cost)}</b></>}</p>}
                  </div>
                );
              })}
              <Button variant="outline" onClick={() => setSheet({ items: [...sheet.items, blank()] })}><Plus className="h-4 w-4" /> আরেকটা কাজ যোগ করুন</Button>
              {curKind && sr.lines.length > 0 && <div>
                <button type="button" data-ro-ok className="rounded-md border-2 border-success/60 px-3 py-1.5 text-sm font-semibold text-success" onClick={() => setShowCmp((v) => !v)}>{showCmp ? "অন্য মাপের কাগজ বন্ধ করুন" : "অন্য মাপের কাগজে কত পড়বে — দেখুন"}</button>
                {showCmp && cmp.length > 0 && (
                  <div className="mt-2 rounded-lg border-2 border-success/40 bg-success/10 p-3 text-sm">
                    <ul className="space-y-0.5">{cmp.map((c, i) => <li key={c.paper.id} className="flex justify-between gap-2"><span>{i === 0 ? "সবচেয়ে কম: " : ""}{c.paper.name} — {c.sheets} শিট</span><span className="flex items-center gap-2"><b>{taka(c.cost)}</b>{c.paper.id !== sheet.paperId && <button type="button" className="text-xs text-primary underline" onClick={() => setSheet(pin(c.paper))}>এটা নিন</button>}</span></li>)}</ul>
                  </div>
                )}
              </div>}
            </div>
          </StepBox>
        </>
      ) : (
        <>
          <StepBox n={2} title="বইয়ের তথ্য">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <label className="flex min-w-0 flex-col gap-1">ভেতরের মোট পৃষ্ঠা (মলাট বাদে)<Input aria-label="ভেতরের মোট পৃষ্ঠা" inputMode="numeric" value={bk.pages} onChange={e => setBook({ pages: e.target.value })} placeholder="যেমন 32" /></label>
              <label className="flex min-w-0 flex-col gap-1">বইয়ের কপি সংখ্যা<Input aria-label="বইয়ের কপি সংখ্যা" inputMode="numeric" value={bk.copies} onChange={e => setBook({ copies: e.target.value })} /></label>
              <label className="col-span-2 flex flex-col gap-1">বইয়ের শেষ মাপ
                <select className="h-11 rounded-md border border-border bg-background px-2" value={BOOK_SIZES.find(s => String(s.w) === bk.bookW && String(s.h) === bk.bookH)?.l ?? ""} onChange={e => { const size = BOOK_SIZES.find(x => x.l === e.target.value); if (size) setBook({ bookW: String(size.w), bookH: String(size.h) }); }}>
                  <option value="">নিজের মাপ</option>{BOOK_SIZES.map(size => <option key={size.l} value={size.l}>{size.l}</option>)}
                </select>
              </label>
              <label className="flex min-w-0 flex-col gap-1">চওড়া ({UNIT_LABEL[unit]})<UnitInput value={bk.bookW} onChange={v => setBook({ bookW: v })} /></label>
              <label className="flex min-w-0 flex-col gap-1">লম্বা ({UNIT_LABEL[unit]})<UnitInput value={bk.bookH} onChange={v => setBook({ bookH: v })} /></label>
            </div>
            <fieldset className="mt-4"><legend className="mb-2 text-sm font-semibold">বইয়ের পাতা কীভাবে তৈরি করবেন?</legend><div className="grid grid-cols-2 gap-2">
              {([["cut", "ভাঁজ ছাড়া আলাদা আলাদা সিঙ্গেল পাতা"], ["fold", "দুই পাতা একসাথে, মাঝে ভাঁজ করা সিট"]] as const).map(([v, label]) => <Button key={v} variant={(bk.arrangement ?? "cut") === v ? "default" : "outline"} aria-pressed={(bk.arrangement ?? "cut") === v} className="h-auto min-h-11 whitespace-normal" onClick={() => setBook({ arrangement: v })}>{label}</Button>)}
            </div></fieldset>
            <fieldset className="mt-4"><legend className="mb-2 text-sm font-semibold">ভেতরের ছাপা</legend><div className="grid grid-cols-2 gap-2">
              {([[true, "সামনে-পেছনে"], [false, "শুধু সামনে"]] as const).map(([v, label]) => <Button key={label} variant={bk.duplex === v ? "default" : "outline"} aria-pressed={bk.duplex === v} className="h-auto min-h-11 whitespace-normal" onClick={() => setBook({ duplex: v })}>{label}</Button>)}
            </div></fieldset>
            {br.pages > 0 && <div role="status" className="mt-3 border-l-4 border-primary bg-primary/5 px-3 py-3 text-sm">
              {bk.arrangement === "fold" ? <p><b>{br.pages} পৃষ্ঠা = {summary.sections}টি {summary.pagesPerSection}-পৃষ্ঠার অংশ প্রতি বই</b></p> : <p><b>{br.pages} পৃষ্ঠা = {summary.leaves} পাতা প্রতি বই</b></p>}
              {!bk.duplex && <p className="mt-1 text-destructive">পেছন ফাঁকা থাকবে{bk.arrangement === "fold" ? " — এটি সাধারণ সামনে-পেছনে ছাপা ভাঁজের বই নয়" : ""}।</p>}
              {br.plan.blankPages > 0 && <p className="mt-1">শেষে {br.plan.blankPages}টি বাড়তি ফাঁকা পৃষ্ঠা।</p>}
            </div>}
            <fieldset className="mt-4"><legend className="mb-2 text-sm font-semibold">ছাপার রং</legend><div className="flex flex-wrap gap-2">
              {([["color", "কালার"], ["bw", "সাদা-কালো / ফটোকপি"], ["mixed", "মিশ্র"]] as const).map(([v, label]) => <Button key={v} variant={bk.mode === v ? "default" : "outline"} aria-pressed={bk.mode === v} onClick={() => setBook({ mode: v })}>{label}</Button>)}
            </div></fieldset>
            {bk.mode === "mixed" && <div className="mt-3 space-y-2">
              <label className="flex flex-col gap-1 text-sm">কালার পৃষ্ঠার নম্বর<Input placeholder="যেমন 1, 4, 7-10" value={bk.colorPageNumbers ?? ""} onChange={e => setBook({ colorPageNumbers: e.target.value })} /></label>
              {bk.arrangement !== "fold" && !bk.colorPageNumbers?.trim() && <label className="flex flex-col gap-1 text-sm">নম্বর জানা না থাকলে কালার পৃষ্ঠা কয়টি<Input inputMode="numeric" value={bk.colorPages} onChange={e => setBook({ colorPages: e.target.value })} /></label>}
              {!br.plan.valid && <p className="text-sm text-destructive">{br.plan.error}</p>}
            </div>}
          </StepBox>
          <StepBox n={3} title="ভেতরের কাগজ">

            {bookOpts.length > 0 && <button type="button" data-ro-ok className="mb-3 rounded-md border-2 border-success/60 px-3 py-1.5 text-sm font-semibold text-success" onClick={() => setShowBookCmp((v) => !v)}>{showBookCmp ? "কাগজের তুলনা বন্ধ করুন" : "অন্য কাগজে খরচ কত — দেখুন"}</button>}
            {showBookCmp && bookOpts.length > 0 && <div className="mb-4 overflow-x-auto rounded-lg border-2 border-border">
              <p className="border-b-2 border-border bg-muted/40 px-3 py-2 text-sm font-bold">ভেতরের ছাপার খরচ তুলনা</p>
              <table className="w-full text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th className="p-2">কাগজ</th><th className="p-2">সাজানো</th><th className="p-2">সেট / শিট</th><th className="p-2">মোট শিট</th><th className="p-2">ভেতরের খরচ</th><th className="p-2"></th></tr></thead>
                <tbody>{bookOpts.map((o, i) => <tr key={o.paper.id + o.arrangement} className="border-t border-border">
                  <td className="p-2">{o.paper.name} {formatIn(o.paper.w,unit)}×{formatIn(o.paper.h,unit)}{i === 0 && <span className="ml-1 rounded bg-primary px-1.5 text-xs text-primary-foreground">সবচেয়ে সস্তা</span>}</td>
                  <td className="p-2">{o.arrangement === "fold" ? "মাঝে ভাঁজ করা সিট" : "আলাদা সিঙ্গেল পাতা"}</td><td className="p-2">{o.ups} সেট</td><td className="p-2">{o.sheets}</td><td className="p-2 font-semibold">{taka(o.cost)}</td>
                  <td className="p-2"><Button size="sm" variant={bk.inner.paperId === o.paper.id && (bk.arrangement ?? "cut") === o.arrangement && bk.packing === "repeat" ? "default" : "outline"} onClick={() => setBook({ packing: "repeat", arrangement: o.arrangement, inner: { paperId: o.paper.id, w: String(o.paper.w), h: String(o.paper.h), one: String(o.paper.one), two: String(o.paper.two) } as PaperIn })}>বাছুন</Button></td>
                </tr>)}</tbody></table>
            </div>}
            {bk.mode !== "bw" && <PaperPick label="কালার পাতার কাগজ ও রেট" papers={rates.papers} kinds={["offset", "art"]} value={bk.inner} onChange={(p) => setBook({ inner: p })} />}
            {bk.mode !== "color" && <div className="mt-3 flex flex-wrap items-end gap-2 text-xs text-muted-foreground">
              <span className="w-full text-sm font-semibold text-foreground">সাদা-কালো / ফটোকপি রেট (প্রতি শিট)</span>
              {bk.mode === "bw" && <label className="flex flex-col gap-1">শিট চওড়া<UnitInput className="h-9 w-20" value={bk.inner.w} onChange={(v) => setBook({ inner: { ...bk.inner, paperId: "", w: v } })} /></label>}
              {bk.mode === "bw" && <label className="flex flex-col gap-1">শিট লম্বা<UnitInput className="h-9 w-20" value={bk.inner.h} onChange={(v) => setBook({ inner: { ...bk.inner, paperId: "", h: v } })} /></label>}
              <label className="flex flex-col gap-1">এক পিঠ ৳<Input className="h-9 w-20" inputMode="decimal" value={bk.bwOne} onChange={(e) => setBook({ bwOne: e.target.value })} /></label>
              <label className="flex flex-col gap-1">দুই পিঠ ৳<Input className="h-9 w-20" inputMode="decimal" value={bk.bwTwo} onChange={(e) => setBook({ bwTwo: e.target.value })} /></label>
            </div>}
          </StepBox>
          <details className="text-xs text-muted-foreground"><summary className="cursor-pointer text-sm font-semibold text-primary">শিটে চারপাশে খালি / পাতার মাঝে গ্যাপ (দরকার হলে)</summary>
            <div className="mt-2 flex flex-wrap gap-3">
              <label className="flex flex-col gap-1">চারপাশে খালি ({UNIT_LABEL[unit]})<UnitInput className="w-24" value={bk.margin ?? "0"} onChange={v => setBook({ margin: v })} /></label>
              <label className="flex flex-col gap-1">পাতার মাঝে গ্যাপ<UnitInput className="w-24" value={bk.gap ?? "0"} onChange={v => setBook({ gap: v })} /></label>
            </div>
          </details>
          <StepBox n={4} title="মলাট" hint="বাঁধাই, স্টেপলার, লেমিনেশন — নিচে 'অন্যান্য খরচ'-এ লিখুন">
            <label className="flex items-center gap-2 text-base font-semibold"><input type="checkbox" className="h-5 w-5" checked={bk.cover} onChange={(e) => setBook({ cover: e.target.checked })} /> মলাট আলাদা কাগজে ছাপা হবে</label>
            {bk.cover && <div className="mt-3 space-y-3">
              <PaperPick label="মলাটের কাগজ" papers={rates.papers} kinds={["art", "offset"]} value={bk.coverPaper} onChange={(p) => setBook({ coverPaper: p })} />
              <select className="h-10 rounded-md border-2 border-border bg-background px-2 text-sm" value={bk.coverSides} onChange={(e) => setBook({ coverSides: e.target.value as "1" | "2" })}><option value="1">মলাট এক পিঠে ছাপা</option><option value="2">মলাট দুই পিঠে ছাপা</option></select>
              <p className="text-sm">খোলা মলাট {formatIn(br.cover.printW,unit)}×{formatIn(br.cover.printH,unit)} {UNIT_LABEL[unit]}{br.coverUps ? ` · এক শিটে ${br.coverUps}টা` : ""}</p>
              <div className="flex flex-wrap items-end gap-3 text-xs text-muted-foreground">
                <label className="flex flex-col gap-1">বাঁধাই<select className="h-10 rounded-md border-2 border-border bg-background px-2 text-sm" value={bk.bindType ?? "glue"} onChange={(e) => setBook({ bindType: e.target.value as "pin" | "glue" })}><option value="glue">গ্লু / পারফেক্ট (স্পাইন আছে)</option><option value="pin">পিন / স্টেপলার (স্পাইন নেই)</option></select></label>
                {bk.bindType !== "pin" && <label className="flex flex-col gap-1">ভেতরের কাগজের GSM<input inputMode="decimal" className="h-10 w-24 rounded-md border-2 border-border bg-background px-2 text-sm" value={bk.gsm ?? ""} placeholder="80" onChange={(e) => setBook({ gsm: e.target.value })} /></label>}
                {bk.bindType !== "pin" && <label className="flex flex-col gap-1">স্পাইন নিজে লিখুন ({UNIT_LABEL[unit]}) — ফাঁকা = নিজে হিসাব<StoredUnitInput className="w-24" inchesPerUnit={1 / 25.4} value={bk.spineMm ?? ""} onChange={v => setBook({ spineMm: v })} /></label>}
                <label className="flex flex-col gap-1">চারপাশে কাটার বাড়তি ({UNIT_LABEL[unit]})<StoredUnitInput className="w-24" inchesPerUnit={1 / 25.4} value={bk.coverBleedMm ?? "0"} onChange={v => setBook({ coverBleedMm: v })} /></label>
              </div>
              <p className="text-sm font-semibold">{bk.bindType === "pin" ? "পিন বাঁধাই — স্পাইন লাগে না।" : effSpineMm(bk) > 0 ? `স্পাইন: ${formatIn(effSpineMm(bk)/25.4,unit)} ${UNIT_LABEL[unit]}${!(bk.spineMm ?? "").trim() ? ` (${parseNum(bk.pages)} পৃষ্ঠা, ${parseNum(bk.gsm)} GSM থেকে)` : ""} — মলাটের মাপে যোগ হয়েছে` : "স্পাইন হিসাব করতে ভেতরের কাগজের GSM দিন।"}</p>
              {bk.bindType === "pin" && parseNum(bk.pages) > 200 && <p className="text-xs font-semibold text-destructive">২০০-র বেশি পৃষ্ঠায় পিন বাঁধাই কঠিন — গ্লু বাঁধাই ভালো।</p>}
              <p className="text-xs text-muted-foreground">{coverDescription}</p>
              {coverPlan && <div>
                <button type="button" data-ro-ok className="rounded-md border-2 border-primary/60 px-3 py-1.5 text-sm font-semibold text-primary" onClick={() => setShowCover((v) => !v)}>{showCover ? "মলাটের লেআউট বন্ধ করুন" : "মলাটের লেআউট দেখুন"}</button>
                {showCover && <div className="mt-2"><LaserLayout plans={[coverPlan]} framed /></div>}
              </div>}
              <ExtrasEditor title="মলাটের অন্যান্য খরচ" list={bk.coverExtras ?? []} onChange={(l) => setBook({ coverExtras: l })} />
            </div>}
            {(bk.lam || !!bk.creaseOn || parseNum(bk.bindingRate) > 0) && <div className="mt-3 rounded-lg border-2 border-dashed border-border p-3 text-sm">
              <p className="mb-2 font-semibold">পুরোনো সেভের খরচ (নতুন কাজে এগুলো 'অন্যান্য খরচ'-এ লিখবেন)</p>
              <div className="flex flex-wrap items-center gap-3">
                {bk.lam && <label className="flex items-center gap-2"><input type="checkbox" checked onChange={() => setBook({ lam: false })} /> লেমিনেশন {taka(br.lamCost)}</label>}
                {!!bk.creaseOn && <label className="flex items-center gap-2"><input type="checkbox" checked onChange={() => setBook({ creaseOn: false })} /> ক্রিজিং {taka(br.crease)}</label>}
                {parseNum(bk.bindingRate) > 0 && <label className="flex items-center gap-2"><input type="checkbox" checked onChange={() => setBook({ bindingRate: "0" })} /> {bindName} {taka(br.binding)}</label>}
              </div>
            </div>}
          </StepBox>
        </>
      )}

      <StepBox n={n0} title={`লেআউট — ${partTitle(cur, nOf(ci))}`}>
        {!res.ready && kind === "book" && fitError && <p className="mb-3 text-sm font-semibold text-destructive">{fitError}</p>}
        {res.onlyEx ? <p className="text-sm text-muted-foreground">এই অংশে শুধু অন্যান্য খরচ আছে — ছাপার লেআউট নেই।</p> : res.ready ? <LaserLayout plans={drawings} unknown={kind === "book" && br.plan.unknown} framed /> : <p className="text-sm text-muted-foreground">মাপ, সংখ্যা ও কাগজ ঠিক হলে লেআউট দেখা যাবে।</p>}
      </StepBox>
      <StepBox n={n0 + 1} title={`এই অংশের খরচ — ${partTitle(cur, nOf(ci))}`} tone="price">
        {kind === "sheet" ? <div className="divide-y divide-border">{sr.lines.map((l, i) => <div key={l.id} className="flex flex-wrap justify-between gap-3 py-3 text-sm"><div><b>কাজ {i + 1}{l.name ? ` · ${l.name}` : ""}</b><p className="text-muted-foreground">{sr.forms ? <>{l.qty}টা · ছাপার শিট {formsOf(i).join(", ")}-এ · নিজের ভাগ {l.sheets} শিট</> : <>এক শিটে {l.ups}টা{l.turned ? " (ঘুরিয়ে)" : ""} · {l.sheets} শিট{l.wasteSheets ? ` (নষ্ট ${l.wasteSheets})` : ""}</>}</p></div><p>{sr.forms ? null : <>{l.sheets} × ৳{l.rate} = </>}<b className="text-primary">{taka(l.cost)}</b></p></div>)}{sr.lines.length > 0 && <p className="py-3 text-sm font-bold">মোট {sr.sheets} শিট · {taka(sr.cost)}</p>}</div> : <>{br.pages > 0 && (
            <div className="rounded-lg border-2 border-primary/40 bg-primary/5 p-4 text-sm space-y-1">
              {!br.fits ? <p className="font-semibold text-destructive">{fitError}</p> : <>
                <p>প্রতি বই <b>{br.pages} পৃষ্ঠা</b> · {bk.arrangement === "fold" ? `${summary.sections}টি ভাঁজের অংশ` : `${br.leaves} পাতা`} · {br.copies} কপি</p>
                {br.rep ? <p><b>{br.rep.forms.length}টি অংশ × {br.rep.perForm} শিট = {summary.sheets} শিট</b> · এক শিটে একই অংশ {br.rep.fit.ups} সেট</p> : <p>ভেতরের মোট শিট: <b>{summary.sheets}</b></p>}
                <p>{bk.duplex ? "ভেতরে সামনে-পেছনে ছাপা" : "ভেতরে শুধু সামনে ছাপা; পেছন ফাঁকা"}</p>
                {summary.colorSheets > 0 && <p>কালার ছাপা আছে: {summary.colorSheets} শিট</p>}
                {summary.bwOnlySheets > 0 && <p>শুধু সাদা-কালো: {summary.bwOnlySheets} শিট</p>}
                {br.crease > 0 && <p>স্পাইনে ক্রিজিং / ডাই কাটিং: {taka(br.crease)}</p>}
                <p>ভেতরের পাতা: {taka(br.inner)}</p>
                {bk.cover && <p>মলাট: {br.coverSheets} শিট ({br.coverUps}টা করে) = {taka(br.coverCost)}{br.lamCost ? ` + লেমিনেশন ${taka(br.lamCost)}` : ""}</p>}
                {br.binding > 0 && <p>{bindName}: {taka(br.binding)}</p>}
                <p className="text-base">প্রতি কপি <b>{taka(br.perCopy)}</b> · মোট <b className="text-primary">{taka(br.total)}</b></p>
              </>}
            </div>
          )}</>}
        <ExtrasEditor title="এই অংশের অন্যান্য খরচ" hint="ছাপা ছাড়া শুধু খরচ লিখলেও চলবে" list={cur.extras ?? []} onChange={(l) => setPart({ extras: l })} />
        {(res.own + res.coverEx) !== 0 && <p className="mt-2 text-sm font-bold">এই অংশের মোট: <span className="text-primary">{taka(res.cost)}</span></p>}
      </StepBox>

      <StepBox n={n0 + 2} title="অন্যান্য খরচ ও মোট দাম" hint="সব কাজ মিলিয়ে — বাঁধাই, স্টেপলার, লেমিনেশন, কাটিং, ডিজাইন যা লাগে, নাম আর টাকা লিখুন" tone="price">
        <div className="space-y-2">
          {d.extras.map((e, li) => (
            <div key={e.id} className="flex gap-2 relative mt-3 rounded-lg border-2 border-l-[8px] p-2 pt-4" style={{ borderColor: toneVar(li) }}>
              <span className="absolute -top-3 left-2 rounded-full px-2.5 py-0.5 text-xs font-bold shadow" style={{ background: toneVar(li), color: "hsl(var(--primary-foreground))" }}>খরচ {li + 1}</span>
              <Input value={e.label} placeholder="যেমন বাঁধাই / স্টেপলার / লেমিনেশন" onChange={(v) => set({ extras: d.extras.map((x) => (x.id === e.id ? { ...x, label: v.target.value } : x)) })} />
              <Input className="w-28" inputMode="decimal" value={e.amount} placeholder="৳" onChange={(v) => set({ extras: d.extras.map((x) => (x.id === e.id ? { ...x, amount: v.target.value } : x)) })} />
              <Button size="icon" variant="ghost" className="text-destructive" aria-label="মুছুন" onClick={() => set({ extras: d.extras.filter((x) => x.id !== e.id) })}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => set({ extras: [...d.extras, { id: nid(), label: "", amount: "" }] })}><Plus className="h-4 w-4" /> খরচ যোগ</Button>
        </div>
        <div className="mt-4 space-y-1 border-t-2 border-border pt-3 text-sm">
          {vis.map(({ p, i }) => <div key={p.id} className="flex justify-between gap-2"><span>{partTitle(p, nOf(i))}</span><span className="tabular-nums">{results[i].ready ? taka(results[i].cost) : "—"}</span></div>)}
          {extrasSum !== 0 && <div className="flex justify-between gap-2"><span>অন্যান্য খরচ</span><span className="tabular-nums">{taka(extrasSum)}</span></div>}
          <div className="flex justify-between gap-2 border-t border-border pt-2 text-base font-bold"><span>মোট খরচ</span><span className="tabular-nums">{taka(production)}</span></div>
        </div>
        <div className="flex flex-wrap gap-3 pt-3 text-xs text-muted-foreground">
          <label className="flex flex-col gap-1">লাভ %<Input className="h-9 w-20" inputMode="decimal" value={d.profit} onChange={(e) => set({ profit: e.target.value })} /></label>
          <label className="flex flex-col gap-1">ভ্যাট / বাড়তি % (লাভের পরে)<Input className="h-9 w-20" inputMode="decimal" value={d.extraPct} onChange={(e) => set({ extraPct: e.target.value })} /></label>
        </div>
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-border pt-2">
          <span className="font-bold">বিক্রি দাম</span>
          <span className="text-2xl font-bold text-primary">{taka(grand)}</span>
        </div>
        <div className="mt-3"><PerPieceAsk total={grand} /></div>
      </StepBox>

      <StepBox n={n0 + 3} title="সেভ ও PDF">
        <p className="text-xs text-muted-foreground">এই অর্ডারের খসড়া এই ডিভাইসে মনে রাখা হচ্ছে</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Button variant="outline" onClick={() => save("draft")} disabled={busy}><Save /> সেভ কোটেশন (ড্রাফট)</Button>
          <Button variant="outline" className="border-success text-success" onClick={() => save("final")} disabled={busy}><Save /> সেভ কোটেশন (ফাইনাল)</Button>
          <Button className="sm:col-span-2" disabled={!ready || busy} onClick={() => pdf(false)}><Download /> PDF ডাউনলোড করুন</Button>
        </div>
      </StepBox>
      {preview && <PdfPreview data={preview} fileName={`${d.jobName || "laser"}-cost.pdf`} bn onClose={() => setPreview(null)} onDownload={() => { setPreview(null); pdf(true); }} />}
    </div>
  );
}

function ExtrasEditor({ title, hint, list, onChange }: { title: string; hint?: string; list: Extra[]; onChange: (l: Extra[]) => void }) {
  return (
    <div className="mt-4 space-y-2 rounded-lg border-2 border-dashed border-border p-3">
      <p className="text-sm font-semibold">{title}{hint && <span className="block text-xs font-normal text-muted-foreground">{hint}</span>}</p>
      {list.map((e) => (
        <div key={e.id} className="flex gap-2">
          <Input value={e.label} placeholder="যেমন বাঁধাই / লেমিনেশন" onChange={(v) => onChange(list.map((x) => (x.id === e.id ? { ...x, label: v.target.value } : x)))} />
          <Input className="w-28" inputMode="decimal" value={e.amount} placeholder="৳" onChange={(v) => onChange(list.map((x) => (x.id === e.id ? { ...x, amount: v.target.value } : x)))} />
          <Button size="icon" variant="ghost" className="text-destructive" aria-label="মুছুন" onClick={() => onChange(list.filter((x) => x.id !== e.id))}><Trash2 className="h-4 w-4" /></Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => onChange([...list, { id: nid(), label: "", amount: "" }])}><Plus className="h-4 w-4" /> খরচ যোগ</Button>
    </div>
  );
}
