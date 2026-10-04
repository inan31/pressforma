import { compareDiary, diaryCutText, emptyDiary, pickedCard, type DiaryState } from "@/lib/diary/compute";
import { loadMachines } from "@/lib/magazine/machines";
import { useRoughParts } from "@/components/press/RoughParts";
import type { JobPdfSegment } from "@/lib/press/jobPdf";
import { ResetButton } from "@/components/press/StepUI";
import { sellingPrice } from "@/lib/press/selling";
// Job — multi-segment press calculator.
// Each segment (cover / inside pages / insert …) has its own full costing,
// and every segment rolls up into one grand total.

import { useEffect, useMemo, useState } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import { quotationLinesFromGang, stashJobBridge } from "@/lib/quotation/fromJob";
import { Calculator, Download, Plus, X, Copy, NotebookPen, LayoutGrid, Save, FileText, Eye, FolderOpen, Trash2, Wand2, BookOpen, BookMarked, ArrowLeft } from "lucide-react";
import Magazine from "@/pages/Magazine";
import { useI18n } from "@/lib/i18n";
import { emptyGang, computeGang } from "@/lib/gang/compute";
import AutoGang, { type AutoInitial } from "@/components/gang/AutoGang";
import { listGang, deleteGang, isAutoSave, type GangSave } from "@/lib/gang/saves";
import { toast } from "sonner";
import { taka } from "@/lib/press/engine";
import JobSegment from "@/components/press/JobSegment";
import DiaryPart from "@/components/press/DiaryPart";
import BlankCalc from "@/components/press/BlankCalc";
import PdfPreview from "@/components/press/PdfPreview";
import { saveJob, loadJobSave, listJobSaves, type SavedJob } from "@/lib/press/jobSaves";
import { Button } from "@/components/ui/button";
import {
  computeSegment, grandTotals, firstSegment, newSegment, duplicateSegment,
  loadSegments, saveSegments, num, normalizeSegment,
  type SegmentState, type SegmentKind,
} from "@/lib/press/segment";
import { loadOrders, captureActive, switchTo, addOrder, removeOrder, resetActive, orderLabel, openMode, orderMode, type OrderStore } from "@/lib/job/orders";

const readMeta = (): { jobName?: string; customer?: string; savedId?: string | null; diaryProfit?: string; diaryExtra?: string } => {
  try { return JSON.parse(localStorage.getItem("job-meta-v1") || "{}"); } catch { return {}; }
};

export default function Job() {
  const { lang } = useI18n();
  const bn = lang !== "en";
  const [params, setParams] = useSearchParams();
  const [store, setStore] = useState<OrderStore>(() => {
    const s = loadOrders();
    const urlMode = new URLSearchParams(window.location.search).get("mode");
    const cur = s.orders.find((o) => o.id === s.activeId)!;
    return urlMode && urlMode !== orderMode(cur) ? openMode(s, urlMode) : s;
  });
  const [resetNonce, setResetNonce] = useState(0);
  const syncUrl = (s: OrderStore) => {
    const o = s.orders.find((x) => x.id === s.activeId);
    const p = new URLSearchParams();
    p.set("mode", o?.data["job-mode-v1"] || "single");
    setParams(p, { replace: true });
  };
  const go = (fn: (s: OrderStore) => OrderStore) => { const n = fn(store); setStore(n); syncUrl(n); };
  const curMode = orderMode(store.orders.find((o) => o.id === store.activeId)!);
  const mine = store.orders.filter((o) => orderMode(o) === curMode);
  const tabs = (
    <div className="mb-4 rounded-2xl border-[3px] border-foreground/35 bg-card p-3 shadow-[0_2px_6px_hsl(var(--foreground)/0.08)]">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-base font-bold">{bn ? "চলমান অর্ডার (প্রতি কাস্টমার আলাদা ট্যাব)" : "Open orders"}</h2>
        <span className="text-xs text-muted-foreground">{bn ? "ট্যাবে চাপলে সেই কাস্টমারের হিসাব খুলবে" : "Tap a tab to open"}</span>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {mine.map((o, i) => {
          const { title } = orderLabel(o, i);
          const on = o.id === store.activeId;
          return (
            <div key={o.id} className={`relative flex shrink-0 items-stretch rounded-xl border-[3px] ${on ? "border-primary bg-primary text-primary-foreground" : "border-foreground/30 bg-card hover:border-primary"}`}>
              <button type="button" onClick={() => !on && go((s) => switchTo(s, o.id))} className="min-w-32 max-w-56 px-3 py-2.5 pr-8 text-left">
                <span className="block truncate text-sm font-bold">{title}</span>
              </button>
              <button type="button" aria-label={bn ? "অর্ডার মুছুন" : "Remove order"}
                onClick={() => {
                  if (!window.confirm(bn ? `"${title}" অর্ডারটা মুছবেন?` : "Remove this order?")) return;
                  go((s) => removeOrder(s, o.id));
                }}
                className={`absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full ${on ? "hover:bg-primary-foreground/20" : "text-muted-foreground hover:text-destructive"}`}>
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
        <button type="button" onClick={() => go((s) => addOrder(s))}
          className="flex shrink-0 items-center gap-1 rounded-xl border-[3px] border-dashed border-foreground/40 px-3 py-2 text-sm font-bold hover:border-primary">
          <Plus className="h-4 w-4" /> {bn ? "নতুন অর্ডার" : "New order"}
        </button>
        <button type="button" onClick={() => go((s) => addOrder(s, true))}
          className="flex shrink-0 items-center gap-1 rounded-xl border-2 border-foreground/30 px-3 py-2 text-sm hover:border-primary">
          <Copy className="h-4 w-4" /> {bn ? "এটা কপি" : "Copy this"}
        </button>
      </div>
    </div>
  );
  // Switching kind opens that kind's own last-used order (or a fresh one) — kinds never mix.
  const newOrderInMode = (m: string) => go((s) => { const n = addOrder(s); localStorage.setItem("job-mode-v1", m); return captureActive(n); });
  if (!params.get("mode") && !params.get("load")) {
    return (
      <div className={`container py-8 ${bn ? "font-bn" : ""}`}>
        <h1 className="mb-1 font-display text-2xl font-bold">{bn ? "জব ক্যালকুলেটর" : "Job Calculator"}</h1>
        <p className="mb-6 text-sm text-muted-foreground">{bn ? "কোন ধরনের কাজ? একটা বাছুন — সেখান থেকেই কাজ শুরু হবে।" : "Pick a kind of work to start."}</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {jobTypes(bn).map((t) => (
            <button key={t.k} type="button" onClick={() => go((s) => openMode(s, t.k))}
              className="flex min-h-36 flex-col items-start gap-3 rounded-2xl border-[3px] border-foreground/30 bg-card p-5 text-left transition-colors hover:border-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground"><t.icon className="h-7 w-7" /></span>
              <span className="block text-xl font-bold text-foreground">{t.l}</span>
              <span className="block text-sm text-muted-foreground">{t.d}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }
  return <JobInner key={`${store.activeId}:${resetNonce}`} tabs={tabs} onBack={() => setParams(new URLSearchParams(), { replace: false })} onReset={() => { const n = resetActive(store); localStorage.removeItem(`rough-parts-v1:${store.activeId}:${curMode}`); setStore(n); setResetNonce((v) => v + 1); setParams(new URLSearchParams({ mode: curMode }), { replace: true }); }} onNewInMode={newOrderInMode} onMeta={() => setStore((s) => captureActive(s))} />;
}

function jobTypes(bn: boolean) {
  return [
    { k: "single" as const, icon: Calculator, l: bn ? "একক জব" : "Single job", d: bn ? "ছাপার কাজের হিসাব — কভার, ভেতরের পাতা, লিফলেট" : "One printed job" },
    { k: "many" as const, icon: LayoutGrid, l: bn ? "এক শিটে অনেক কাজ" : "Many jobs, one sheet", d: bn ? "হাতে সাজানো গ্যাং — কাজগুলো নিজে লিখবেন" : "Hand-arranged gang" },
    { k: "auto" as const, icon: Wand2, l: bn ? "অটো গ্যাং" : "Auto gang", d: bn ? "কাজগুলো দিন, সফটওয়্যার নিজেই সাজায়" : "Auto-arranged gang" },
    { k: "magazine" as const, icon: BookOpen, l: bn ? "ম্যাগাজিন / বই" : "Magazine / book", d: bn ? "পৃষ্ঠা দিন, ফর্মা ও মেশিন বাছুন" : "Pages, forma and machine" },
    { k: "diary" as const, icon: BookMarked, l: bn ? "ডাইরি / নোটবুক" : "Diary / notebook", d: bn ? "একই ছাপার পাতা + আলাদা শুরুর পৃষ্ঠা" : "Same-print leaves + unique first pages" },
    { k: "blank" as const, icon: NotebookPen, l: bn ? "ব্ল্যাংক হিসাব" : "Blank pad", d: bn ? "খালি খাতায় নিজের মতো হিসাব" : "Freehand scratch calc" },
  ];
}

function JobInner({ onMeta, tabs, onBack, onReset, onNewInMode }: { onMeta: () => void; tabs: React.ReactNode; onBack: () => void; onReset: () => void; onNewInMode: (m: string) => void }) {
  const { lang } = useI18n();
  const bn = lang !== "en";

  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const loadId = params.get("load");

  const saved = useMemo(() => loadSegments(), []);
  type JobMode = "single" | "many" | "auto" | "blank" | "magazine" | "diary";
  const modeFromUrl = (m: string | null): JobMode =>
    m === "many" || m === "auto" || m === "blank" || m === "magazine" || m === "diary" ? m : "single";
  const [mode] = useState<JobMode>(() =>
    modeFromUrl(new URLSearchParams(window.location.search).get("mode") ?? localStorage.getItem("job-mode-v1"))
  );
  const meta0 = useMemo(readMeta, []);
  const [savedId, setSavedId] = useState<string | null>(loadId ?? meta0.savedId ?? null);
  const [savedStage, setSavedStage] = useState<"draft" | "final">("draft");
  const [jobName, setJobName] = useState(meta0.jobName ?? "");
  const [customer, setCustomer] = useState(meta0.customer ?? "");
  const [diaryProfit, setDiaryProfit] = useState(meta0.diaryProfit ?? "");
  const [diaryExtra, setDiaryExtra] = useState(meta0.diaryExtra ?? "");
  useEffect(() => {
    localStorage.setItem("job-meta-v1", JSON.stringify({ jobName, customer, savedId, diaryProfit, diaryExtra }));
    onMeta();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobName, customer, savedId, diaryProfit, diaryExtra]);
  const [copies, setCopies] = useState(saved?.copies ?? "");
  const rough = useRoughParts(JSON.parse(localStorage.getItem("job-orders-v1") || "{}").activeId || "current", mode, bn);
  const [segments, setSegments] = useState<SegmentState[]>(
    () => saved?.segments ?? [firstSegment("")]
  );
  const [activeId, setActiveId] = useState<string>(() => saved?.segments?.[0]?.id ?? "");
  const [previewData, setPreviewData] = useState<ArrayBuffer | null>(null);

  // Open a saved quotation from the cloud (/job?load=<id>)
  useEffect(() => {
    if (!loadId) return;
    let alive = true;
    loadJobSave(loadId)
      .then((rec) => {
        if (!alive || !rec) return;
        setSavedId(rec.id);
        setSavedStage(rec.status);
        setJobName(rec.jobName);
        setCustomer(rec.customer);
        setCopies(rec.copies);
        if (rec.segments.length) {
          setSegments(rec.segments);
          setActiveId(rec.segments[0].id);
        }
      })
      .catch(() => toast.error(bn ? "হিসাবটি খোলা গেল না" : "Could not open that quote"));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadId]);

  // Old hand-arranged gang save opened from the Gang page → becomes a gang part here.
  useEffect(() => {
    const raw = sessionStorage.getItem("job-import-gang");
    if (!raw) return;
    sessionStorage.removeItem("job-import-gang");
    try {
      const g = JSON.parse(raw);
      const seg = normalizeSegment({ ...newSegment(g.name || "", undefined, "gang"), gang: { ...emptyGang(), ...g } });
      setSegments((ss) => {
        const blank = ss.length === 1 && (ss[0].kind ?? "print") === "print" && !ss[0].qty && !ss[0].prodW;
        return blank ? [seg] : [...ss, seg];
      });
      setActiveId(seg.id);
      if (g.name) setJobName((n) => n || g.name);
      if (g.customer) setCustomer((c) => c || g.customer);
      toast.success(bn ? "পুরোনো গ্যাং Job-এর অংশ হিসেবে খুলেছে" : "Old gang opened as a Job part");
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // "এক শিটে অনেক কাজ" মোডে সরাসরি গ্যাং অংশ খুলবে (না থাকলে নতুন হবে)।
  const hasGang = segments.some((s) => (s.kind ?? "print") === "gang");
  useEffect(() => {
    if (mode !== "many" || hasGang) return;
    addSegment("gang");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, hasGang]);
  useEffect(() => {
    if (mode !== "many") return;
    if (segments.some((s) => s.id === activeId && (s.kind === "material" || s.kind === "cost"))) return;
    const g = segments.find((s) => (s.kind ?? "print") === "gang");
    if (g && g.id !== activeId) setActiveId(g.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, hasGang]);

  // ডাইরি মোডে প্রথম অংশ সবসময় ডাইরির অংশ (না থাকলে নতুন হবে)।
  const hasDiary = segments.some((s) => s.kind === "diary");
  useEffect(() => {
    if (mode !== "diary" || hasDiary) return;
    const d = newSegment(bn ? "ডাইরি / নোটবুক" : "Diary / notebook", undefined, "diary");
    setSegments((ss) => {
      const blank = ss.length === 1 && (ss[0].kind ?? "print") === "print" && !ss[0].qty && !ss[0].prodW;
      return blank ? [d] : [d, ...ss];
    });
    setActiveId(d.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, hasDiary]);

  // অটো গ্যাং — পুরোনো /gang পাতা থেকে সরে এসেছে।
  const [autoInit, setAutoInit] = useState<AutoInitial | null>(null);
  const [autoSaves, setAutoSaves] = useState<GangSave[] | null>(null);
  const openAutoList = async () => {
    try { setAutoSaves(await listGang()); } catch { toast.error(bn ? "তালিকা আনা যায়নি" : "Could not list saved layouts"); }
  };


  useEffect(() => {
    if (!segments.some((s) => s.id === activeId)) setActiveId(segments[0]?.id ?? "");
  }, [segments, activeId]);

  useEffect(() => {
    saveSegments(segments, copies);
  }, [segments, copies]);



  const results = useMemo(() => segments.map(computeSegment), [segments]);
  const totals = useMemo(
    () => grandTotals(segments, results, num(copies)),
    [segments, results, copies]
  );

  const activeIdx = Math.max(0, segments.findIndex((s) => s.id === activeId));
  const active = segments[activeIdx];
  const activeResult = results[activeIdx];

  const upd = (patch: Partial<SegmentState>) =>
    setSegments((ss) => ss.map((s) => (s.id === active.id ? { ...s, ...patch } : s)));

  function addSegment(kind: SegmentKind = "print") {
    const base = [...segments].reverse().find((x) => (x.kind ?? "print") === "print");
    const s = newSegment("", base, kind);
    setSegments((ss) => mode === "many" && ss.length === 1 && (ss[0].kind ?? "print") === "print" && !ss[0].qty && !ss[0].prodW
      ? [s] : [...ss, s]);
    setActiveId(s.id);
  }

  function sendToQuotation() {
    const lines = segments.flatMap((sg, i) => {
      if (sg.kind === "gang" && sg.gang) return quotationLinesFromGang(computeGang(sg.gang));
      const c = results[i]?.cost;
      const q = num(sg.qty);
      if (!c || c.grandTotal <= 0 || (sg.kind !== "cost" && q <= 0)) return [];
      const lineQty = sg.kind === "cost" ? 1 : q;
      const label = sg.kind === "material" ? (bn ? "প্রিন্টিং ছাড়া কাগজ/মাল কাটিংয়ের হিসাব" : "Paper/material cutting (no printing)")
        : sg.kind === "cost" ? (bn ? "বাড়তি খরচ" : "Extra costs") : sg.kind === "diary" ? jobName || (bn ? "ডাইরি / নোটবুক" : "Diary / notebook") : jobName || (bn ? "ছাপার কাজ" : "Print job");
      return [{ id: crypto.randomUUID(), description: sg.name || label, qty: lineQty, unitPrice: Math.round((c.grandTotal / lineQty) * 100) / 100 }];
    });
    if (!lines.length) { toast.error(bn ? "কোটেশনে পাঠানোর মতো দাম নেই" : "Nothing priced yet"); return; }
    stashJobBridge({ source: "job", jobName: jobName.trim(), paperLabel: "", variantLabel: "", lines, customer: customer ? { name: customer } : undefined });
    navigate("/quotation?from=job");
  }

  async function handleSave(stage: "draft" | "final", silent = false) {
    try {
      const rec = await saveJob({
        id: savedId ?? undefined,
        jobName: jobName.trim(),
        customer: customer.trim(),
        copies,
        segments,
        grandTotal: totals.grandTotal,
        status: stage,
      });
      setSavedId(rec.id);
      setSavedStage(stage);
      if (params.get("load") !== rec.id) {
        params.set("load", rec.id);
        setParams(params, { replace: true });
      }
      if (!silent)
        toast.success(
          stage === "final"
            ? bn ? "ফাইনাল কোটেশন সেভ হয়েছে" : "Final quotation saved"
            : bn ? "ড্রাফট সেভ হয়েছে" : "Draft saved",
        );
      return true;
    } catch {
      toast.error(bn ? "সেভ করা গেল না" : "Could not save");
      return false;
    }
  }



  function copySegment() {
    if (!active) return;
    const s = duplicateSegment(active, `${active.name} ${bn ? "(কপি)" : "(copy)"}`);
    setSegments((ss) => [...ss, s]);
    setActiveId(s.id);
  }

  function removeSegment(id: string) {
    if (segments.length <= 1) {
      toast.info(bn ? "অন্তত একটি অংশ থাকতে হবে" : "At least one segment is required");
      return;
    }
    setSegments((ss) => ss.filter((s) => s.id !== id));
  }

  const pdfFileName = () => {
    const name = jobName.trim() || (bn ? "প্রিন্টিং জব" : "Printing job");
    const safe = name.replace(/[^\p{L}\p{N}_-]+/gu, "-").slice(0, 40) || "job";
    return `${safe}-cost-sheet.pdf`;
  };

  async function buildDoc() {
    const usable = segments
      .map((s, i) => ({ s, r: results[i] }))
      .filter((x) => x.r.cost && ((x.s.kind ?? "print") !== "print" ? x.r.cost.grandTotal > 0 : !!x.r.picked));
    if (usable.length === 0) {
      toast.error(bn ? "হিসাব করার মতো কিছু নেই" : "Nothing to export yet");
      return null;
    }
    const { buildJobPDF } = await import("@/lib/press/jobPdf");
    const { drawGangBody, gangBodyHeight } = await import("@/lib/gang/pdf");
    const name = jobName.trim() || (bn ? "প্রিন্টিং জব" : "Printing job");
    return buildJobPDF({
      bn,
      jobName: name,
      copies: num(copies),
      ...(mode === "diary" ? { profitPct: diaryProfit, extraPct: diaryExtra } : {}),
      segments: usable.flatMap(({ s, r }): JobPdfSegment[] => {
        if (!r.cost) return [];
        if (s.kind === "gang" && s.gang && r.gang) {
          const g = s.gang, gr = r.gang;
          return [{
            kind: "gang" as const, name: s.name || (bn ? "এক শিটে অনেক কাজ" : "Many jobs, one sheet"),
            qty: gr.rows.reduce((a, row) => a + row.need, 0), prodW: 0, prodH: 0,
            sheetW: num(g.sheetW), sheetH: num(g.sheetH), sheetPrice: num(g.paperPrice), machineW: 0, machineH: 0,
            pieceW: 0, pieceH: 0, parts: 0, cutsX: 0, cutsY: 0, upsPerPiece: 0, upsPerSheet: 0, cost: r.cost,
            draw: (doc: Parameters<typeof drawGangBody>[0], x: number, y: number, w: number) => drawGangBody(doc, x, y + 10, w, g, gr) + 10,
            drawH: gangBodyHeight(gr), profitPct: g.markup, extraPct: g.extraPct,
          }];
        }
        const front = num(s.colorsFront ?? "");
        const back = num(s.colorsBack ?? "") || front;
        if (s.kind === "diary") {
          const dd = { ...emptyDiary(), ...(s.diary ?? {}) } as DiaryState;
          const card = pickedCard(dd, compareDiary(dd, loadMachines()));
          const texts = card ? [...(card.unique?.lines ?? []), ...(card.inner?.lines ?? [])].map((l) => `${l.part === "unique" ? "Unique pages" : "Inner pages"}: ${diaryCutText(dd, l, false)}`) : [];
          return [{
            kind: "diary" as const, name: s.name || (bn ? "ডাইরি / নোটবুক" : "Diary / notebook"),
            qty: num(s.qty), prodW: num(dd.pageW), prodH: num(dd.pageH), sheetW: num(dd.sheetW), sheetH: num(dd.sheetH), sheetPrice: num(dd.sheetPrice),
            machineW: 0, machineH: 0, pieceW: 0, pieceH: 0, parts: 0, cutsX: 0, cutsY: 0, upsPerPiece: 0, upsPerSheet: 0, cost: r.cost,
            draw: (doc, x, y, w) => {
              doc.setFontSize(9); doc.setTextColor(24, 24, 34);
              let yy = y + 12;
              texts.forEach((t) => { const ls = doc.splitTextToSize(t, w); doc.text(ls, x, yy); yy += ls.length * 12 + 4; });
              return yy - y;
            },
            drawH: 20 + texts.length * 30,
          }];
        }
        return [{
        kind: s.kind ?? "print",
        name: s.name || (s.kind === "material" ? (bn ? "প্রিন্টিং ছাড়া কাগজ/মাল কাটিংয়ের হিসাব" : "Paper/material cutting (no printing)") : s.kind === "cost" ? (bn ? "বাড়তি খরচ" : "Extra costs") : (bn ? "ছাপার অংশ" : "Print part")),
        qty: num(s.qty),
        prodW: num(s.prodW), prodH: num(s.prodH),
        sheetW: num(s.sheetW), sheetH: num(s.sheetH), sheetPrice: num(s.sheetPrice),
        machineW: num(s.machineW), machineH: num(s.machineH),
        pieceW: r.picked?.pieceW ?? 0, pieceH: r.picked?.pieceH ?? 0, parts: r.picked?.parts ?? 0,
        cutsX: r.picked?.cutsX ?? 0, cutsY: r.picked?.cutsY ?? 0,
        upsPerPiece: r.effectiveUpsPerPiece, upsPerSheet: r.effectiveUpsPerPiece * (r.picked?.parts ?? 0),
        cost: r.cost, profitPct: s.profitPct, extraPct: s.extraPct,
        mode: s.printMode ?? "single",
        colorsFront: front,
        colorsBack: back,
        sides: r.sides,
        effectivePlateCount: r.effPlateCount,
        effectiveImpressions: r.effImpressions,
         foldKind: s.foldKind ?? "flat",
         triFoldStyle: s.triFoldStyle ?? "roll",
         foldInset: num(s.foldInset ?? "0.12"),
      }];
      }),
    });
  }

  async function downloadPdf() {
    try {
      const doc = await buildDoc();
      if (!doc) return;
      doc.save(pdfFileName());
      // Downloading the PDF confirms the job → save it as Final.
      await handleSave("final", true);
      toast.success(
        bn ? "PDF ডাউনলোড — ফাইনাল হিসেবে সেভ হয়েছে" : "PDF downloaded — saved as Final",
      );
    } catch {
      toast.error(bn ? "PDF তৈরি করা গেল না" : "Could not build the PDF");
    }
  }

  async function openPreview() {
    try {
      const doc = await buildDoc();
      if (!doc) return;
      setPreviewData(doc.output("arraybuffer") as ArrayBuffer);
    } catch {
      toast.error(bn ? "PDF তৈরি করা গেল না" : "Could not build the PDF");
    }
  }

  function closePreview() {
    setPreviewData(null);
  }



  const curType = jobTypes(bn).find((t) => t.k === mode)!;
  return (
    <div className={`container py-6 ${bn ? "font-bn" : ""}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 rounded-md border-2 border-foreground/30 bg-card px-3 py-2 text-sm font-bold hover:border-primary">
          <ArrowLeft className="h-4 w-4" />{bn ? "কাজের ধরন বাছাইয়ে ফিরুন" : "Back to work types"}
        </button>
        <ResetButton onReset={onReset} />
      </div>
      <div className="flex items-center gap-2 mb-5">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-primary text-primary-foreground">
          <curType.icon className="h-5 w-5" />
        </span>
        <div>
          <h1 className="font-display text-xl font-bold leading-tight">{curType.l}</h1>
          <p className="text-xs text-muted-foreground">{curType.d}</p>
        </div>
      </div>

      {tabs}
      <section className="mb-8 rounded-2xl border-[3px] border-primary/60 bg-primary/5 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold"><span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-sm font-extrabold text-primary-foreground">1</span>{bn ? "কাজের তথ্য" : "Job details"}</h2>
          <div className="flex flex-wrap gap-2">
            {(mode === "single" || mode === "many" || mode === "diary") && (
              <button type="button" onClick={async () => { if (await handleSave("draft")) navigate("/quotes"); }}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:bg-primary/90">
                <Save className="h-4 w-4" />{bn ? "সেভ করুন" : "Save"}
              </button>
            )}
            <button type="button" onClick={() => navigate("/quotes")} className="inline-flex items-center gap-1.5 rounded-md border-2 border-foreground/30 bg-card px-3 py-2 text-sm font-semibold hover:border-primary"><FolderOpen className="h-4 w-4" />{bn ? "আগের সেভ খুলুন" : "Open saved"}</button>
          </div>
        </div>
        <div className={`grid gap-3 ${mode === "single" || mode === "many" || mode === "diary" ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">{bn ? "কাস্টমার" : "Customer"}</span>
          <input className="w-full rounded-md border-2 border-border bg-background px-2.5 py-2 text-base outline-none focus:border-primary"
            value={customer} placeholder={bn ? "যেমন: রহিম স্টোর" : "e.g. Rahim Store"} onChange={(e) => setCustomer(e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">{bn ? "কাজের নাম" : "Job name"}</span>
          <input className="w-full rounded-md border-2 border-border bg-background px-2.5 py-2 text-base outline-none focus:border-primary"
            value={jobName} placeholder={bn ? "যেমন: ভিজিটিং কার্ড" : "e.g. Visiting card"} onChange={(e) => setJobName(e.target.value)} />
        </label>
        {(mode === "single" || mode === "many" || mode === "diary") && (
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">{bn ? "কপি সংখ্যা (ঐচ্ছিক)" : "Copies (optional)"}</span>
            <input type="text" inputMode="decimal" className="w-full rounded-md border-2 border-border bg-background px-2.5 py-2 text-base outline-none focus:border-primary"
              value={copies} placeholder={bn ? "যেমন: 1000" : "e.g. 1000"} onChange={(e) => setCopies(e.target.value.replace(/[^\d.]/g, ""))} />
          </label>
        )}
        </div>
      </section>

      <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-sm font-extrabold text-primary-foreground">2</span>{bn ? "হিসাব করুন" : "Calculate"}</h2>
      {mode === "magazine" ? (
        <Magazine jobName={jobName} onJobNameChange={setJobName} embedded />
      ) : mode === "auto" ? (
        <>
          <section className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={openAutoList} className="border-2 border-foreground/30">
              <FolderOpen className="h-4 w-4" /> {bn ? "সেভ করা লেআউট" : "Saved layouts"}
            </Button>
          </section>

          {autoSaves && (
            <section className="mb-6 rounded-2xl border-[3px] border-foreground/35 bg-card p-4">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-bold text-foreground">{bn ? "সেভ করা লেআউট" : "Saved layouts"}</h2>
                <button className="text-sm text-muted-foreground" onClick={() => setAutoSaves(null)}>{bn ? "বন্ধ" : "Close"}</button>
              </div>
              {autoSaves.length === 0 ? (
                <p className="text-sm text-muted-foreground">{bn ? "এখনো কিছু সেভ হয়নি" : "Nothing saved yet"}</p>
              ) : (
                <div className="divide-y divide-border">
                  {autoSaves.map((sv) => (
                    <div key={sv.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                      <div className="min-w-0">
                        <b>{sv.name || "নামহীন"}</b>
                        {sv.customer && <span className="text-muted-foreground"> — {sv.customer}</span>}
                        <div className="text-xs text-muted-foreground">
                          {new Date(sv.updatedAt).toLocaleString("en-GB")} · {sv.createdByEmail} ·{" "}
                          <span className={sv.status === "final" ? "font-semibold text-primary" : ""}>
                            {sv.status === "final" ? (bn ? "ফাইনাল" : "Final") : (bn ? "ড্রাফট" : "Draft")}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <b>{taka(sv.grandTotal)}</b>
                        <Button size="sm" variant="outline" onClick={() => {
                          if (isAutoSave(sv.data)) {
                            setAutoInit({ state: sv.data.auto, fixed: sv.data.fixed ?? "", manual: sv.data.manual, id: sv.id, key: Date.now() });
                          } else {
                            sessionStorage.setItem("job-import-gang", JSON.stringify(sv.data));
                            onNewInMode("many");
                          }
                          window.scrollTo({ top: 0 });
                        }}>{bn ? "খুলুন" : "Open"}</Button>
                        <Button size="icon" variant="ghost" className="text-destructive" onClick={async () => {
                          if (!confirm(bn ? "মুছে ফেলবেন?" : "Delete?")) return;
                          try { await deleteGang(sv.id); setAutoSaves(autoSaves.filter((x) => x.id !== sv.id)); } catch { toast.error(bn ? "মুছা যায়নি" : "Could not delete"); }
                        }}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          <AutoGang key={autoInit?.key ?? 0} initial={autoInit} onSaved={() => { listGang().then(setAutoSaves).catch(() => {}); }} />
        </>
      ) : mode === "blank" ? (
        <BlankCalc bn={bn} />
      ) : (
      <>
      {/* Segment picker */}
      <section className="mb-8 overflow-hidden rounded-2xl border-[3px] border-foreground/35 bg-card shadow-[0_2px_6px_hsl(var(--foreground)/0.08)]">
        <div className="border-b-2 border-foreground/20 bg-primary/10 px-4 py-3">
          <h2 className="text-lg font-bold text-foreground">{mode === "many" ? (bn ? "এক শিটে অনেক কাজ — কাজগুলো" : "Many jobs, one sheet") : (bn ? "এই অর্ডারের হিসাবগুলো" : "Calculations in this order")}</h2>
          <p className="text-sm text-muted-foreground">{bn ? "সাধারণত একটা ছাপার অংশই যথেষ্ট। কভার/ভেতরের পাতা আলাদা হলে, বা কাটিং/বাড়তি খরচ লাগলে নিচ থেকে যোগ করুন।" : "Usually one print part is enough."}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
          {segments.map((s, i) => ({ s, i })).filter(({ s }) => mode === "many" ? s.kind === "gang" || s.kind === "material" || s.kind === "cost" : mode === "single" ? s.kind !== "gang" && s.kind !== "diary" : true).sort((a, b) => mode === "many" ? Number(b.s.kind === "gang") - Number(a.s.kind === "gang") : mode === "diary" ? Number(b.s.kind === "diary") - Number(a.s.kind === "diary") : 0).map(({ s, i }, displayIndex) => {
            const isActive = s.id === active?.id;
            const total = results[i]?.cost?.grandTotal ?? 0;
            const label = s.name || (s.kind === "material" ? (bn ? "প্রিন্টিং ছাড়া কাগজ/মাল কাটিংয়ের হিসাব" : "Paper/material cutting (no printing)") : s.kind === "cost" ? (bn ? "বাড়তি খরচ" : "Extra costs") : s.kind === "gang" ? (bn ? "ছাপার অংশ" : "Print part") : s.kind === "diary" ? (bn ? "ডাইরি / নোটবুক" : "Diary / notebook") : (bn ? "ছাপার অংশ" : "Print part"));
            return (
              <div key={s.id} className="relative">
                <button type="button" onClick={() => { rough.close(); setActiveId(s.id); }} aria-current={isActive ? "true" : undefined}
                  className={`flex h-full min-h-24 w-full flex-col items-start gap-1 rounded-xl border-[3px] px-3 py-3 pr-9 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${isActive ? "border-primary bg-primary text-primary-foreground shadow-md" : "border-foreground/30 bg-card text-foreground hover:border-primary hover:bg-primary/5"}`}>
                  <span className={`text-xs font-semibold uppercase tracking-wide ${isActive ? "text-primary-foreground/85" : "text-muted-foreground"}`}>
                     {bn ? `অংশ ${displayIndex + 1}` : `Part ${displayIndex + 1}`}
                  </span>
                  <span className="text-base font-bold leading-snug break-words">{label}</span>
                  <span className={`text-sm font-semibold tabular-nums ${isActive ? "text-primary-foreground" : "text-muted-foreground"}`}>{taka(total)}</span>
                  {isActive && (
                    <span className="mt-1 rounded-full bg-primary-foreground px-2 py-0.5 text-xs font-bold text-primary">
                      {bn ? "খোলা আছে" : "Open now"}
                    </span>
                  )}
                </button>
                {segments.length > 1 && (
                  <button type="button" onClick={() => removeSegment(s.id)}
                    aria-label={`${bn ? "মুছুন" : "Remove"}: ${label}`} title={bn ? "অংশ মুছুন" : "Remove part"}
                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-foreground/20 bg-card text-muted-foreground hover:border-destructive hover:text-destructive">
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            );
          })}
          {rough.tabs}
        </div>

        <div className="border-t-2 border-dashed border-foreground/20 bg-muted/40 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div><h3 className="text-base font-bold text-foreground">{bn ? "আর কিছু লাগবে? (ঐচ্ছিক)" : "Need more? (optional)"}</h3><p className="text-xs text-muted-foreground">{bn ? "ব্ল্যাংক বাদে বাকি তিন ধরনের অংশের দাম শেষের মোট হিসাবে যোগ হবে।" : "All parts except blank are added to the final total."}</p></div>
            <Button type="button" variant="outline" onClick={copySegment} className="h-auto min-h-10 whitespace-normal border-2 border-foreground/30">
              <Copy className="h-4 w-4" /> {bn ? "খোলা অংশটা কপি করুন" : "Duplicate open part"}
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {([
              ...(mode === "many" ? [["gang", bn ? "ছাপার অংশ" : "Print part", bn ? "এক শিটে অনেক কাজ সাজিয়ে ছাপা" : "Print many jobs on one sheet"]] : [["print", bn ? "ছাপার অংশ" : "Print part", mode === "diary" ? (bn ? "কভার বা অন্য ছাপা" : "Cover or other print") : (bn ? "কাগজে ছাপা হবে এমন কিছু" : "Something printed on paper")]]),
              ["material", bn ? "প্রিন্টিং ছাড়া কাগজ/মাল কাটিংয়ের হিসাব" : "Paper/material cutting (no printing)", bn ? "শিটে কত পিস কাটবে ও কাগজ/মালের দাম" : "Pieces cut from each sheet and material cost"],
              ["cost", bn ? "বাড়তি খরচ" : "Extra costs", bn ? "বাঁধাই, ডেলিভারি ইত্যাদি খরচ" : "Binding, delivery and other costs"],
            ] as [SegmentKind, string, string][]).map(([k, l, d]) => (
              <button key={k} type="button" onClick={() => addSegment(k)}
                className="flex items-center gap-3 rounded-xl border-2 border-dashed border-foreground/40 bg-card px-3 py-3 text-left transition-colors hover:border-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Plus className="h-6 w-6" />
                </span>
                <span className="min-w-0">
                  <span className="block font-bold text-foreground">{l}</span>
                  <span className="block text-xs text-muted-foreground">{d}</span>
                </span>
              </button>
            ))}
            {rough.addButton}
          </div>
        </div>
      </section>


      {rough.editor}
      {!rough.activeId && active && activeResult && (active.kind === "diary"
        ? <DiaryPart s={active} bn={bn} upd={upd} onCopies={setCopies} />
        : <JobSegment s={active} r={activeResult} bn={bn} upd={upd} />
      )}

      {/* Grand total */}
      <section className="mt-6 overflow-hidden rounded-2xl border-2 border-primary/50 bg-card shadow-[0_1px_3px_hsl(var(--foreground)/0.05)]">
        <div className="border-b-2 border-primary/30 bg-primary/10 px-4 py-3">
          <h2 className="text-lg font-bold">
            {bn ? "সব অংশ মিলিয়ে মোট" : "All segments — total"}
          </h2>
        </div>
        <div className="p-4">

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-xs">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                <th className="py-1.5 pr-2">{bn ? "অংশ" : "Part"}</th>
                <th className="py-1.5 px-2 text-right">{bn ? "ফুল শিট" : "Full sheets"}</th>
                <th className="py-1.5 px-2 text-right">{bn ? "কাগজ" : "Paper"}</th>
                <th className="py-1.5 px-2 text-right">{bn ? "প্লেট" : "Plate"}</th>
                <th className="py-1.5 px-2 text-right">{bn ? "ছাপা" : "Printing"}</th>
                <th className="py-1.5 px-2 text-right">{bn ? "ফিনিশিং+অন্যান্য" : "Finishing+other"}</th>
                <th className="py-1.5 pl-2 text-right">{bn ? "মোট" : "Total"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {totals.rows.map((r) => (
                <tr key={r.id}>
                   <td className="py-2 pr-2 font-semibold">{r.name || (() => { const k = segments.find((x) => x.id === r.id)?.kind; return k === "material" ? (bn ? "প্রিন্টিং ছাড়া কাগজ/মাল কাটিংয়ের হিসাব" : "Paper/material cutting (no printing)") : k === "cost" ? (bn ? "বাড়তি খরচ" : "Extra costs") : k === "gang" ? (bn ? "ছাপার অংশ" : "Print part") : k === "diary" ? (bn ? "ডাইরি / নোটবুক" : "Diary / notebook") : (bn ? "ছাপার অংশ" : "Print part"); })()}</td>
                  <td className="py-2 px-2 text-right tabular-nums">{r.fullSheets}</td>
                  <td className="py-2 px-2 text-right tabular-nums">{taka(r.paper)}</td>
                  <td className="py-2 px-2 text-right tabular-nums">{taka(r.plate)}</td>
                  <td className="py-2 px-2 text-right tabular-nums">{taka(r.printing)}</td>
                  <td className="py-2 px-2 text-right tabular-nums">{taka(r.otherTotal)}</td>
                  <td className="py-2 pl-2 text-right font-bold tabular-nums">{taka(r.total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-border">
                <td className="py-2 pr-2 font-bold">{bn ? "সর্বমোট" : "Grand total"}</td>
                <td className="py-2 px-2 text-right tabular-nums">{totals.fullSheets}</td>
                <td className="py-2 px-2 text-right tabular-nums">{taka(totals.paper)}</td>
                <td className="py-2 px-2 text-right tabular-nums">{taka(totals.plate)}</td>
                <td className="py-2 px-2 text-right tabular-nums">{taka(totals.printing)}</td>
                <td className="py-2 px-2 text-right tabular-nums">{taka(totals.otherTotal)}</td>
                <td className="py-2 pl-2 text-right text-base font-extrabold text-primary tabular-nums">
                  {taka(totals.grandTotal)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {totals.perCopy !== null && (
          <div className="mt-3 flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-xs">
            <span className="text-muted-foreground">
              {bn ? `প্রতি কপি (${num(copies)} কপি)` : `Per copy (${num(copies)} copies)`}
            </span>
            <span className="text-base font-bold tabular-nums">{taka(totals.perCopy)}</span>
          </div>
        )}

        <p className="mt-2 text-[10px] text-muted-foreground">
          {bn
            ? "প্রতিটা অংশের কাগজ ও দাম আলাদা সারিতে দেখানো হচ্ছে।"
            : "Sheet size and price can differ per segment — each row shows its own figures."}
        </p>
        {mode === "diary" && <>
          <label className="mt-3 block text-sm">{bn ? "লাভ %" : "Profit %"}<input inputMode="decimal" className="mt-1 block w-28 rounded-md border-2 border-border bg-background px-2 py-2" value={diaryProfit} onChange={(e) => setDiaryProfit(e.target.value)} /></label>
          <label className="mt-3 block text-sm">{bn ? "ভ্যাট / বাড়তি % (লাভের পরে)" : "VAT / extra % (after profit)"}<input inputMode="decimal" className="mt-1 block w-28 rounded-md border-2 border-border bg-background px-2 py-2" value={diaryExtra} onChange={(e) => setDiaryExtra(e.target.value)} /></label>
          {(num(diaryProfit) !== 0 || num(diaryExtra) !== 0) && <div className="mt-3 flex justify-between border-t border-border pt-2 font-bold"><span>{bn ? "বিক্রি দাম" : "Selling price"}</span><span>{taka(sellingPrice(totals.grandTotal, diaryProfit, diaryExtra))}</span></div>}
        </>}

        <div className="sticky bottom-2 z-10 mt-3 grid gap-2 rounded-xl border-2 border-border bg-card/95 p-2 backdrop-blur sm:grid-cols-2">
          <button onClick={() => handleSave("draft")}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-semibold hover:bg-muted">
            <Save className="h-4 w-4" />
            {bn ? "সেভ কোটেশন (ড্রাফট)" : "Save Quotation (Draft)"}
          </button>
          <button onClick={() => handleSave("final")}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-600/40 bg-emerald-600/10 px-4 py-2.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600/20">
            <Save className="h-4 w-4" />
            {bn ? "সেভ কোটেশন (ফাইনাল)" : "Save Quotation (Final)"}
          </button>
          <button onClick={openPreview}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-primary/40 bg-primary/5 px-4 py-2.5 text-sm font-semibold text-primary hover:bg-primary/10">
            <Eye className="h-4 w-4" />
            {bn ? "PDF প্রিভিউ" : "PDF preview"}
          </button>
          <button onClick={downloadPdf}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">
            <Download className="h-4 w-4" />
            {bn ? "PDF ডাউনলোড করুন" : "Download PDF"}
          </button>
        </div>
        <button onClick={sendToQuotation}
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-semibold hover:bg-muted">
          <FileText className="h-4 w-4" />
          {bn ? "কোটেশনে পাঠান (প্রতিটা কাজ আলাদা লাইনে)" : "Send to quotation"}
        </button>
        <Link to="/quotes"
          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
          <FileText className="h-3.5 w-3.5" />
          {bn ? "সেভ করা কোটেশনগুলো দেখুন" : "See saved quotations"}
        </Link>
        <button type="button" onClick={onBack} className="mt-5 flex items-center gap-2 text-sm font-semibold text-primary hover:underline"><ArrowLeft className="h-4 w-4" />{bn ? "কাজের ধরন বাছাইয়ে ফিরুন" : "Back to work types"}</button>
        </div>

      </section>
      </>
      )}
      {(mode === "magazine" || mode === "auto" || mode === "blank") && <Button type="button" variant="outline" className="mt-6" onClick={onBack}><ArrowLeft className="h-4 w-4" />{bn ? "কাজের ধরন বাছাইয়ে ফিরুন" : "Back to work types"}</Button>}

      {previewData && (
        <PdfPreview
          data={previewData}

          fileName={pdfFileName()}
          bn={bn}
          onClose={closePreview}
          onDownload={downloadPdf}
        />
      )}
    </div>
  );
}

