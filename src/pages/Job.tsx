import { drawText, splitText } from "@/lib/quotation/pdfText";
import { jobTypes, workIconTone } from "@/lib/workTypes";
import PaperCutting from "@/pages/PaperCutting";
import DigitalPrint from "@/components/digital/DigitalPrint";
import LaserPrint from "@/components/laser/LaserPrint";
import UnitToggle from "@/components/UnitToggle";
import { usePdfName, joinName, todayTag } from "@/lib/pdfName";
import BoxPart from "@/components/press/BoxPart";
import { emptyCalendar, applyBook, bookOrderText, calendarCutText, calendarPrintBatches, calendarLineMethod, calendarPressGuide, calendarSideLabel, deskCalendarTitle, computeInserts, insertState, compareDiary, isBookMode, diaryCutText, diaryDesignSpec, emptyDiary, pickedCard, type DiaryState } from "@/lib/diary/compute";
import { loadMachines, useMachines } from "@/lib/magazine/machines";
import { PRESETS_EVENT } from "@/lib/settings/presets";

let RESULT_MEMO = new WeakMap<SegmentState, ReturnType<typeof computeSegment>>();
if (typeof window !== "undefined") {
  const reset = () => { RESULT_MEMO = new WeakMap(); };
  window.addEventListener(PRESETS_EVENT, reset); window.addEventListener("storage", reset);
}
import { useRoughParts } from "@/components/press/RoughParts";
import type { JobPdfSegment } from "@/lib/press/jobPdf";
import { ResetButton } from "@/components/press/StepUI";
import { sellingPrice } from "@/lib/press/selling";
import QtyCompare from "@/components/press/QtyCompare";
// Job — multi-segment press calculator.
// Each segment (cover / inside pages / insert …) has its own full costing,
// and every segment rolls up into one grand total.

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams, Link, useNavigate, useLocation } from "react-router-dom";
import { quotationLinesFromGang, stashJobBridge } from "@/lib/quotation/fromJob";
import { Calculator, Download, Plus, X, Copy, NotebookPen, LayoutGrid, Save, FileText, Eye, FolderOpen, Wand2, BookOpen, BookMarked, ArrowLeft, Ruler, Scissors, Package, CalendarDays, Printer, Settings, Sparkles } from "lucide-react";
import Spine from "@/pages/Spine";
import Magazine from "@/pages/Magazine";
import { useI18n } from "@/lib/i18n";
import { emptyGang, computeGang } from "@/lib/gang/compute";
import AutoGang from "@/components/gang/AutoGang";
import { toast } from "sonner";
import { taka } from "@/lib/press/engine";
import JobSegment from "@/components/press/JobSegment";
import PerPieceAsk from "@/components/press/PerPieceAsk";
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
import { loadOrders, captureActive, switchTo, addOrder, removeOrder, resetActive, orderLabel, openMode, orderMode, openLaserSaved, openDigitalSaved, openBlankSaved, type OrderStore } from "@/lib/job/orders";
import { saveDigital } from "@/lib/digital/saves";
import { blankRecord, blankGrandTotal } from "@/lib/press/blankSaves";
import { loadBlank, type BlankSheet } from "@/lib/press/blank";
import { useRequireAccount } from "@/components/auth/GuestDialogs";
import AiEstimatorDialog from "@/components/ai/AiEstimatorDialog";
import {
  AI_DIARY_BRIDGE_KEY,
  ALL_AI_BRIDGE_KEYS,
  consumeAiBridge,
  consumeAiDiaryBridge,
  diarySegmentFromBridge,
  segmentFromBridge,
  type AiJobBridge,
} from "@/lib/ai/estimator/apply";

const readMeta = (): { jobName?: string; customer?: string; savedId?: string | null; diaryProfit?: string; diaryExtra?: string; blankStage?: "draft" | "final" } => {
  try { return JSON.parse(localStorage.getItem("job-meta-v1") || "{}"); } catch { return {}; }
};

export default function Job() {
  const { lang } = useI18n(); const bn = lang !== 'en';
  const [sp] = useSearchParams(); const loc = useLocation(); const nav = useNavigate();
  const hasMode = !!sp.get("mode");
  const back = () => { if ((loc.state as { fromLanding?: boolean } | null)?.fromLanding) nav(-1); else nav("/job", { replace: true }); };
  return <><div className="container pt-4"><div className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-primary/20 bg-primary/5 p-2 shadow-sm">
    {hasMode && <Button type="button" onClick={back} className="h-11 w-full rounded-lg font-bold sm:w-auto"><ArrowLeft className="h-4 w-4" />{bn ? "কাজের ধরন বাছাইয়ে ফিরুন" : "Back to work types"}</Button>}
    <div className="flex flex-1 gap-2 sm:justify-end">
      <Button asChild className="h-11 flex-1 rounded-lg border-0 bg-success font-bold text-primary-foreground hover:bg-success/90 sm:flex-none sm:min-w-48"><Link to="/quotes"><FolderOpen className="h-4 w-4" />{bn ? 'আগের সেভ করা কাজ' : 'Previous saved work'}</Link></Button>
      <Button asChild variant="outline" className="h-11 flex-1 rounded-lg border-2 border-primary bg-card font-bold text-primary hover:bg-primary/10 sm:flex-none sm:min-w-48"><Link to="/settings"><Settings className="h-4 w-4" />{bn ? 'সেটিং' : 'Settings'}</Link></Button>
    </div></div></div><JobWorkspace /></>;
}

/** A saved job opens in its own tab so unsaved work in the current tab is never overwritten. */
export function openSavedInOwnTab(s: OrderStore, loadId: string | null): OrderStore {
  const pending = loadId || ["pf-open-auto", "pf-open-mag", "job-import-gang", ...ALL_AI_BRIDGE_KEYS].some((k) => sessionStorage.getItem(k));
  if (!pending) return s;
  if (loadId) {
    const hit = s.orders.find((o) => { try { return JSON.parse(o.data["job-meta-v1"] || "{}").savedId === loadId; } catch { return false; } });
    if (hit) return hit.id === s.activeId ? s : switchTo(s, hit.id);
  }
  // The active tab's work lives in these keys; a blank tab can take the saved job directly.
  const empty = ["job-meta-v1", "job-segments-v1", "gang-auto-v1", "magazine-v2"].every((k) => {
    const v = localStorage.getItem(k);
    if (!v || v === "[]" || v === "null") return true;
    try {
      const parsed = JSON.parse(v);
      if (k === "job-meta-v1") return !parsed.jobName && !parsed.customer && !parsed.savedId;
      if (k === "job-segments-v1") {
        const segs = Array.isArray(parsed) ? parsed : parsed?.segments;
        if (!Array.isArray(segs) || segs.length === 0) return true;
        return segs.length === 1 && !segs[0]?.qty && !segs[0]?.prodW && !segs[0]?.box?.qty && !segs[0]?.box?.w && !segs[0]?.diary?.copies;
      }
      if (k === "gang-auto-v1") {
        return !parsed?.name && (!Array.isArray(parsed?.items) || parsed.items.every((it: { qty?: string; w?: string }) => !it.qty && !it.w));
      }
      if (k === "magazine-v2") {
        return !parsed?.name && !parsed?.copies && (!Array.isArray(parsed?.segs) || parsed.segs.every((sg: { pages?: string; pageW?: string }) => !sg.pages && !sg.pageW));
      }
    } catch { return false; }
    return false;
  });
  return empty ? s : addOrder(s);
}

function JobWorkspace() {
  const { lang } = useI18n();
  const bn = lang !== "en";
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const tabStripRef = useRef<HTMLDivElement>(null);
  const [store, setStore] = useState<OrderStore>(() => {
    const s = loadOrders();
    const urlMode = new URLSearchParams(window.location.search).get("mode");
    const cur = s.orders.find((o) => o.id === s.activeId);
    if (!cur) return s;
    const m = urlMode && urlMode !== "spine" && urlMode !== "cutting" && urlMode !== orderMode(cur) ? openMode(s, urlMode) : s;
    return openSavedInOwnTab(m, new URLSearchParams(window.location.search).get("load"));
  });
  const [resetNonce, setResetNonce] = useState(0);
  // Same-page URL tweaks (tab switch, reset) replace the entry and keep the "came from landing" mark.
  const syncUrl = (s: OrderStore) => {
    const o = s.orders.find((x) => x.id === s.activeId);
    const p = new URLSearchParams();
    p.set("mode", o?.data["job-mode-v1"] || "single");
    setParams(p, { replace: true, state: location.state });
  };
  const go = (fn: (s: OrderStore) => OrderStore) => { const n = fn(store); setStore(n); syncUrl(n); };
  const curMode = orderMode(store.orders.find((o) => o.id === store.activeId) ?? store.orders[0]);
  const urlMode = params.get("mode");
  const modePending = !!urlMode && urlMode !== "spine" && urlMode !== "cutting" && urlMode !== curMode;
  // Mode cards are real links, so the URL can change under us (link, Back/Forward, new tab).
  useEffect(() => {
    if (modePending && urlMode) setStore((s) => openMode(s, urlMode));
  }, [modePending, urlMode]);
  // A saved blank pad picked on the saved-work page opens in its own fresh tab.
  useEffect(() => {
    if (urlMode !== "blank" || modePending) return;
    const raw = sessionStorage.getItem("pf-open-blank");
    if (!raw) return;
    sessionStorage.removeItem("pf-open-blank");
    try {
      const p = JSON.parse(raw) as { id: string; data: unknown; jobName?: string; customer?: string };
      go((s) => openBlankSaved(s, p.data, p.id, p.jobName ?? "", p.customer ?? ""));
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlMode, modePending]);
  const onBack = () => {
    if ((location.state as { fromLanding?: boolean } | null)?.fromLanding) navigate(-1);
    else navigate("/job", { replace: true });
  };
  const mine = store.orders.filter((o) => orderMode(o) === curMode);
  // Keep the open order's tab visible on narrow screens (new orders land at the end of the strip).
  useEffect(() => {
    const p = tabStripRef.current; if (!p) return;
    const id = requestAnimationFrame(() => {
      const el = p.querySelector<HTMLElement>("[data-tab-on]"); if (!el) return;
      const left = el.offsetLeft - p.offsetLeft, right = left + el.offsetWidth;
      if (left < p.scrollLeft || right > p.scrollLeft + p.clientWidth) p.scrollTo({ left: Math.max(0, left - 8), behavior: "smooth" });
    });
    return () => cancelAnimationFrame(id);
  }, [store.activeId, mine.length]);
  const tabs = (
    <div className="mb-4 rounded-2xl border-[3px] border-foreground/35 bg-card p-3 shadow-[0_2px_6px_hsl(var(--foreground)/0.08)]">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-base font-bold">{bn ? "চলমান অর্ডার (প্রতি কাস্টমার আলাদা ট্যাব)" : "Open orders"}</h2>
        <span className="text-xs text-muted-foreground">{bn ? "ট্যাবে চাপলে সেই কাস্টমারের হিসাব খুলবে" : "Tap a tab to open"}</span>
      </div>
      <div ref={tabStripRef} className="flex gap-2 overflow-x-auto pb-1">
        {mine.map((o, i) => {
          const { title } = orderLabel(o, i, bn);
          const on = o.id === store.activeId;
          return (
            <div key={o.id} data-tab-on={on ? "1" : undefined} className={`relative flex shrink-0 items-stretch rounded-xl border-[3px] ${on ? "border-primary bg-primary text-primary-foreground" : "border-foreground/30 bg-card hover:border-primary"}`}>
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
  if (!params.get("mode") && !params.get("load")) {
    return (
      <div className={`container py-8 ${bn ? "font-bn" : ""}`}>
        <h1 className="mb-1 font-display text-2xl font-bold">{bn ? "জব ক্যালকুলেটর" : "Job Calculator"}</h1>
        <p className="mb-6 text-sm text-muted-foreground">{bn ? "কোন ধরনের কাজ? একটা বাছুন — সেখান থেকেই কাজ শুরু হবে।" : "Pick a kind of work to start."}</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link to="/ai-estimator"
            className="group flex min-h-36 flex-col items-start gap-3 rounded-2xl border-[3px] border-accent/60 bg-navbar p-5 text-left text-navbar-foreground shadow-sm transition hover:-translate-y-0.5 hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <div className="flex w-full items-center justify-between gap-2">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-accent text-accent-foreground"><Sparkles className="h-7 w-7" /></span>
              <span className="rounded-full border border-accent/50 bg-accent/15 px-2.5 py-0.5 text-[11px] font-bold text-accent">Hybrid AI</span>
            </div>
            <span className="block text-xl font-bold text-navbar-foreground">{bn ? "PressForma AI অ্যাসিস্ট্যান্ট" : "PressForma AI Assistant"}</span>
            <span className="block text-sm text-navbar-foreground/80">{bn ? "যেকোনো প্রেসের কাজ, ছাপার নিয়ম বা অ্যাপ ব্যবহারের প্রশ্ন করুন — এআই সঠিক ক্যালকুলেটর, মাপ ও লেআউট দেখিয়ে দেবে" : "Ask about any print job, press rules, or how to use PressForma — AI guides you to the right calculator and layout"}</span>
          </Link>
          {jobTypes(bn).map((t) => (
            <Link key={t.k} to={`/job?mode=${t.k}`} state={{ fromLanding: true }}
              className="flex min-h-36 flex-col items-start gap-3 rounded-2xl border-[3px] border-foreground/30 bg-card p-5 text-left transition-colors hover:border-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span className={`grid h-14 w-14 place-items-center rounded-2xl ${workIconTone(t.k)}`}><t.icon className="h-7 w-7" /></span>
              <span className="block text-xl font-bold text-foreground">{t.l}</span>
              <span className="block text-sm text-muted-foreground">{t.d}</span>
            </Link>
          ))}
        </div>
      </div>
    );
  }
  if ((urlMode === "laser" || urlMode === "digital") && modePending) return null;
  if (urlMode === "spine" || urlMode === "cutting" || urlMode === "digital" || urlMode === "laser") {
    return (
      <div className={bn ? "font-bn" : ""}>
        {(urlMode === "laser" || urlMode === "digital") && <div className={(urlMode === "laser" || urlMode === "digital") ? "container pt-4" : "mx-auto max-w-3xl px-4 pt-4"}>{tabs}</div>}
        {urlMode === "cutting" ? <PaperCutting /> : urlMode === "digital" ? <DigitalPrint key={`${store.activeId}:${resetNonce}`} onDraft={() => setStore(s => captureActive(s))} onOpenSaved={(data, id) => go(s => openDigitalSaved(s, data, id))} onReset={() => { setStore(s => resetActive(s)); setResetNonce(n => n + 1); }} /> : urlMode === "laser" ? <LaserPrint key={`${store.activeId}:${resetNonce}`} onDraft={() => setStore(s => captureActive(s))} onOpenSaved={(data, id) => go(s => openLaserSaved(s, data, id))} onReset={() => { setStore(s => resetActive(s)); setResetNonce(n => n + 1); }} /> : <Spine />}
        {urlMode !== "cutting" && <div className={(urlMode === "laser" || urlMode === "digital") ? "container" : "mx-auto max-w-3xl px-4"}>
        </div>}
      </div>
    );
  }
  if (modePending) return null;
  return <JobInner key={`${store.activeId}:${resetNonce}`} tabs={tabs} onBack={onBack} onReset={() => { const n = resetActive(store); localStorage.removeItem(`rough-parts-v1:${store.activeId}:${curMode}`); setStore(n); setResetNonce((v) => v + 1); setParams(new URLSearchParams({ mode: curMode }), { replace: true, state: location.state }); }} onMeta={() => setStore((s) => captureActive(s))} />;
}


function JobInner({ onMeta, tabs, onBack, onReset }: { onMeta: () => void; tabs: React.ReactNode; onBack: () => void; onReset: () => void }) {
  const { lang } = useI18n();
  const bn = lang !== "en";
  const { requireAccount } = useRequireAccount();

  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const loadId = params.get("load");

  const saved = useMemo(() => loadSegments(), []);
  type JobMode = "single" | "many" | "auto" | "blank" | "magazine" | "diary" | "calendar" | "box";
  const modeFromUrl = (m: string | null): JobMode =>
    m === "many" || m === "auto" || m === "blank" || m === "magazine" || m === "diary" || m === "calendar" || m === "box" ? m : "single";
  const [mode] = useState<JobMode>(() =>
    modeFromUrl(new URLSearchParams(window.location.search).get("mode") ?? localStorage.getItem("job-mode-v1"))
  );
  const meta0 = useMemo(readMeta, []);
  const [savedId, setSavedId] = useState<string | null>(loadId ?? meta0.savedId ?? null);
  const [savedStage, setSavedStage] = useState<"draft" | "final">(meta0.blankStage === "final" ? "final" : "draft");
  const [jobName, setJobName] = useState(meta0.jobName ?? "");
  const [customer, setCustomer] = useState(meta0.customer ?? "");
  const [diaryProfit, setDiaryProfit] = useState(meta0.diaryProfit ?? "");
  const [diaryExtra, setDiaryExtra] = useState(meta0.diaryExtra ?? "");
  useEffect(() => {
    localStorage.setItem("job-meta-v1", JSON.stringify({ jobName, customer, savedId, diaryProfit, diaryExtra, ...(mode === "blank" ? { blankStage: savedStage } : {}) }));
    onMeta();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobName, customer, savedId, diaryProfit, diaryExtra, savedStage]);
  const [copies, setCopies] = useState(saved?.copies ?? "");
  const machines = useMachines();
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

  // AI Smart Estimator handoff (/ai-estimator -> /job?mode=single)
  function applyAiEstimate(b: AiJobBridge, replaceAll = false) {
    const nextSeg = segmentFromBridge(b);
    const isBlankSeg = (seg: SegmentState | undefined) =>
      !seg || ((seg.kind ?? "print") === "print"
        ? !seg.qty && !seg.prodW
        : seg.kind === "box" && !seg.box?.qty && !seg.box?.w);
    setSegments((ss) => {
      if (replaceAll || (ss.length === 1 && isBlankSeg(ss[0]))) return [nextSeg];
      const idx = ss.findIndex((s) => s.id === activeId);
      if (idx >= 0 && isBlankSeg(ss[idx])) {
        return ss.map((s, i) => (i === idx ? nextSeg : s));
      }
      return [...ss, nextSeg];
    });
    setActiveId(nextSeg.id);
    if (b.jobName) setJobName(b.jobName);
    if (b.qty) setCopies(b.qty);
    toast.success("AI Smart Estimator values applied to calculator");
  }

  useEffect(() => {
    if (mode !== "single") return;
    const b = consumeAiBridge();
    if (!b) return;
    applyAiEstimate(b, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // AI Smart Estimator handoff -> Diary / Calendar
  useEffect(() => {
    if (mode !== "diary" && mode !== "calendar") return;
    const b = consumeAiDiaryBridge();
    if (!b) return;
    const nextSeg = diarySegmentFromBridge(b);
    setSegments([nextSeg]);
    setActiveId(nextSeg.id);
    if (b.jobName) setJobName(b.jobName);
    if (b.copies) setCopies(b.copies);
    toast.success("AI Smart Estimator values applied — pick paper & check details");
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
  const hasBox = segments.some((s) => s.kind === "box");
  useEffect(() => {
    if (mode !== "box" || hasBox) return;
    const d = newSegment(bn ? "বক্স / পেস্টিং" : "Box / pasting", undefined, "box");
    setSegments((ss) => {
      const blank = ss.length === 1 && (ss[0].kind ?? "print") === "print" && !ss[0].qty && !ss[0].prodW;
      return blank ? [d] : [d, ...ss];
    });
    setActiveId(d.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, hasBox]);
  const hasDiary = segments.some((s) => s.kind === "diary");
  useEffect(() => {
    if ((mode !== "diary" && mode !== "calendar") || hasDiary || sessionStorage.getItem(AI_DIARY_BRIDGE_KEY)) return;
    const d = newSegment(mode === "calendar" ? (bn ? "ক্যালেন্ডার" : "Calendar") : (bn ? "ডাইরি / নোটবুক" : "Diary / notebook"), undefined, "diary");
    if (mode === "calendar" && d.diary) d.diary = { ...d.diary, calendar: { ...emptyCalendar(), leaves: "" }, uniFront: "", uniBack: "" };
    setSegments((ss) => {
      const blank = ss.length === 1 && (ss[0].kind ?? "print") === "print" && !ss[0].qty && !ss[0].prodW;
      return blank ? [d] : [d, ...ss];
    });
    setActiveId(d.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, hasDiary]);

  // অটো গ্যাং — পুরোনো /gang পাতা থেকে সরে এসেছে।
  useEffect(() => {
    if (!segments.some((s) => s.id === activeId)) setActiveId(segments[0]?.id ?? "");
  }, [segments, activeId]);

  useEffect(() => {
    saveSegments(segments, copies);
  }, [segments, copies]);



  // A part that did not change keeps its earlier (identical) result; cleared when shop settings change.
  const lastMachinesRef = useRef(machines);
  const results = useMemo(() => {
    if (lastMachinesRef.current !== machines) { RESULT_MEMO = new WeakMap(); lastMachinesRef.current = machines; }
    return segments.map((sg) => {
      const hit = RESULT_MEMO.get(sg);
      if (hit) return hit;
      const r = computeSegment(sg);
      RESULT_MEMO.set(sg, r);
      return r;
    });
  }, [segments, machines]);
  const totals = useMemo(
    () => grandTotals(segments, results, num(copies)),
    [segments, results, copies]
  );

  const activeIdx = Math.max(0, segments.findIndex((s) => s.id === activeId));
  // Only show a part that belongs to this work type (old orders may hold e.g. a diary part in single mode).
  const fitsMode = (k: SegmentKind | undefined) => mode === "many" ? k === "gang" || k === "material" || k === "cost" : mode === "single" ? k !== "gang" && k !== "diary" && k !== "box" : (k !== "diary" || mode === "diary" || mode === "calendar") && (k !== "box" || mode === "box");
  const shownIdx = fitsMode(segments[activeIdx]?.kind) ? activeIdx : segments.findIndex((x) => fitsMode(x.kind));
  const active = shownIdx >= 0 ? segments[shownIdx] : undefined;
  const activeResult = shownIdx >= 0 ? results[shownIdx] : undefined;

  const upd = (patch: Partial<SegmentState>) =>
    setSegments((ss) => ss.map((s) => (s.id === active.id ? { ...s, ...patch } : s)));

  function addSegment(kind: SegmentKind = "print") {
    const base = [...segments].reverse().find((x) => (x.kind ?? "print") === "print");
    const s = newSegment("", base, kind, mode !== "diary" && mode !== "calendar");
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
      const label = sg.kind === "material" ? (bn ? "প্রিন্টিং ছাড়া কাগজ/মাল কাটিং এর হিসাব (বক্স, কার্টন, ফোম ইত্যাদির জন্য)" : "Paper/material cutting, no printing (box, carton, foam etc.)")
        : sg.kind === "cost" ? (bn ? "বাড়তি খরচ" : "Extra costs") : sg.kind === "diary" ? jobName || (bn ? "ডাইরি / নোটবুক" : "Diary / notebook") : sg.kind === "box" ? jobName || (bn ? "বক্স" : "Box") : jobName || (bn ? "ছাপার কাজ" : "Print job");
      const diary = sg.kind === "diary" && sg.diary ? ({ ...emptyDiary(), ...sg.diary } as DiaryState) : undefined;
      const calendarDescription = diary?.calendar?.kind === "desk"
        ? deskCalendarTitle(diary.calendar, bn)
        : "";
      const description = diary ? `${sg.name || label} — ${calendarDescription || diaryDesignSpec(diary, bn)}` : sg.name || label;
      return [{ id: crypto.randomUUID(), description, qty: lineQty, unitPrice: Math.round((c.grandTotal / lineQty) * 100) / 100 }];
    });
    if (!lines.length) { toast.error(bn ? "কোটেশনে পাঠানোর মতো দাম নেই" : "Nothing priced yet"); return; }
    stashJobBridge({ source: "job", jobName: jobName.trim(), paperLabel: "", variantLabel: "", lines, customer: customer ? { name: customer } : undefined });
    navigate("/quotation?from=job");
  }

  /** Blank pads save only when a Save button is pressed — never while typing. */
  async function handleBlankSave(stage: "draft" | "final", sheets: BlankSheet[] = loadBlank() ?? []) {
    if (!(await requireAccount())) return false;
    try {
      const id = await saveDigital(savedId, jobName.trim(), customer.trim(), blankRecord(stage, sheets), blankGrandTotal(sheets));
      setSavedId(id);
      setSavedStage(stage);
      toast.success(stage === "final" ? (bn ? "ফাইনাল সেভ হয়েছে" : "Final saved") : (bn ? "ড্রাফট সেভ হয়েছে" : "Draft saved"));
      return true;
    } catch {
      toast.error(bn ? "সেভ করা গেল না" : "Could not save");
      return false;
    }
  }

  async function handleSave(stage: "draft" | "final", silent = false) {
    if (!(await requireAccount())) return false;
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
        setParams(params, { replace: true, state: location.state });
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

  const pdfName = usePdfName(joinName(mode === "calendar" ? "Calendar" : mode === "diary" ? "Diary" : mode === "box" ? "Box" : "Job", jobName, customer, todayTag()), bn);
  const pdfFileName = () => pdfName.fileName;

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
      ...((mode === "diary" || mode === "calendar") || mode === "box" ? { profitPct: diaryProfit, extraPct: diaryExtra } : {}),
      segments: usable.flatMap(({ s, r }): JobPdfSegment[] => {
        if (!r.cost) return [];
        if (s.kind === "gang" && s.gang && r.gang) {
          const g = s.gang, gr = r.gang;
          return [{
            kind: "gang" as const, name: s.name || (bn ? "এক শিটে অনেক কাজ — ছাপার অংশ" : "Many jobs, one sheet — print part"),
            qty: gr.rows.reduce((a, row) => a + row.need, 0), prodW: 0, prodH: 0,
            sheetW: num(g.sheetW), sheetH: num(g.sheetH), sheetPrice: num(g.paperPrice), machineW: 0, machineH: 0,
            pieceW: 0, pieceH: 0, parts: 0, cutsX: 0, cutsY: 0, upsPerPiece: 0, upsPerSheet: 0, cost: r.cost,
            draw: (doc: Parameters<typeof drawGangBody>[0], x: number, y: number, w: number) => drawGangBody(doc, x, y + 10, w, g, gr) + 10,
            drawH: gangBodyHeight(gr), profitPct: g.markup, extraPct: g.extraPct,
          }];
        }
        const front = num(s.colorsFront ?? "");
        const back = num(s.colorsBack ?? "") || front;
        if (s.kind === "box" && s.box) {
          const bx = s.box;
          const texts = bx.layers.map((l, li) => bn ? `${li + 1}. ${l.name || "স্তর"}${l.printed ? " (ছাপা)" : ""}: শিট ${l.seg.sheetW || "?"} x ${l.seg.sheetH || "?"}` : `${li + 1}. ${l.name || "Layer"}${l.printed ? " (printed)" : ""}: sheet ${l.seg.sheetW || "?"} x ${l.seg.sheetH || "?"}`);
          return [{
            kind: "box" as const, name: s.name || (bn ? "বক্স / পেস্টিং" : "Box / pasting"),
            qty: num(bx.qty), prodW: num(bx.w), prodH: num(bx.h), sheetW: 0, sheetH: 0, sheetPrice: 0,
            machineW: 0, machineH: 0, pieceW: 0, pieceH: 0, parts: 0, cutsX: 0, cutsY: 0, upsPerPiece: 0, upsPerSheet: 0, cost: r.cost,
            draw: (doc, x, y, w) => {
              let yy = y + 12;
              texts.forEach((t) => { const ls = splitText(doc, t, w, { size: 9 }); ls.forEach((ln, k) => drawText(doc, ln, x, yy + k * 12, { size: 9, color: [24, 24, 34] })); yy += ls.length * 12 + 4; });
              return yy - y;
            },
            drawH: 20 + texts.length * 16,
          }];
        }
        if (s.kind === "diary") {
          const dd = { ...emptyDiary(), ...(s.diary ?? {}) } as DiaryState;
          const card = pickedCard(dd, compareDiary(dd, loadMachines()));
          const formaRanges = (l: { part: string; forma?: { size: number; count: number } | null; startPage?: number; realPages?: number }) => {
            if (l.part !== "unique" || !l.forma || l.forma.count <= 1) return [] as string[];
            const start = l.startPage ?? 1, size = l.forma.size, real = l.realPages ?? 0;
            return Array.from({ length: l.forma.count }, (_, k) => {
              const a = start + k * size, b = real ? Math.min(real, a + size - 1) : a + size - 1;
              return bn ? `ফর্মা ${k + 1}: পাতা ${a}-${b}${real && b < a + size - 1 ? " (বাকি খালি)" : ""}` : `Forma ${k + 1}: pages ${a}-${b}${real && b < a + size - 1 ? " (rest blank)" : ""}`;
            });
          };
          const texts = card ? [...(card.unique?.lines ?? []), ...(card.inner?.lines ?? [])].flatMap((l) => [`${l.part === "unique" ? (bn ? "আলাদা পাতা" : "Unique pages") : (bn ? "ভেতরের পাতা" : "Inner pages")}: ${dd.calendar && l.part === "unique" ? calendarCutText(dd, l, bn) : diaryCutText(dd, l, bn)}`, ...formaRanges(l)]) : [];
          if (dd.calendar && (dd.calendar.kind === "desk" || dd.calendar.sides !== "one") && card?.unique?.lines[0]) texts.unshift(...Array.from(new Set(card.unique.lines.map((l) => calendarPressGuide(dd.calendar, bn, calendarLineMethod(l))))));
          if (dd.calendar?.kind === "desk" && card?.unique) {
            texts.unshift(`${bn ? "ডেস্ক ক্যালেন্ডার" : "Desk calendar"}: ${deskCalendarTitle(dd.calendar, bn).replace(" · ", ", ")}`);
            let sheetNo = 0;
            card.unique.lines.forEach((line) => calendarPrintBatches(dd, line).forEach((batch) => {
              sheetNo += 1;
              const frontLabels = batch.front.map((p) => calendarSideLabel(dd, p, bn)).join(", ") || (bn ? "খালি" : "blank");
              const backLabels = batch.back.map((p) => calendarSideLabel(dd, p, bn)).join(", ") || (bn ? "খালি" : "blank");
              texts.push(bn ? `ছাপা ${sheetNo}: সামনে ${frontLabels} | পিছনে ${backLabels} | ${batch.pressSheets} প্রেস শিট` : `Press batch ${sheetNo}: front ${frontLabels} | back ${backLabels} | ${batch.pressSheets} press sheets`);
            }));
          }
          const asc = (t: string, i: number) => (bn ? (t.trim() || `কাগজ ${i + 2}`) : /^[\x20-\x7e]*$/.test(t) && t.trim() ? t : `Paper ${i + 2}`);
          const ddA = { ...dd, inserts: (dd.inserts ?? []).map((x, i) => ({ ...x, name: asc(x.name, i) })) };
          (card?.parts ?? []).forEach((pt, i) => [...(pt.card.unique?.lines ?? []), ...(pt.card.inner?.lines ?? [])].forEach((l) => { texts.push(`${asc(pt.name, i)} (p.${pt.at || pt.pages}): ${diaryCutText(pt.state, l, bn)}`); texts.push(...formaRanges(l)); }));
          (isBookMode(dd) ? [] : computeInserts(dd, loadMachines())).forEach((e, i) => e.card && e.lines.forEach((l) => texts.push(`${asc(e.ins.name, i)}: ${dd.calendar ? calendarCutText({ ...dd, calendar: undefined, sheetW: e.ins.sheetW, sheetH: e.ins.sheetH }, l, bn) : diaryCutText(insertState(applyBook(dd), e.ins), l, bn)}`)));
          const order = bookOrderText(bn ? dd : ddA, bn);
          if (order) texts.push(`${bn ? "বাঁধাইয়ের ক্রম" : "Binding order"}: ${order}`);
          if (!dd.calendar) texts.unshift(diaryDesignSpec(dd, bn));
          if (dd.calendar && dd.specialInstruction?.trim()) texts.push(`${bn ? "বিশেষ নির্দেশ" : "Special instruction"}: ${dd.specialInstruction.trim()}`);
          return [{
            kind: "diary" as const, name: s.name || (bn ? "ডাইরি / নোটবুক" : "Diary / notebook"),
            qty: num(s.qty), prodW: num(dd.pageW), prodH: num(dd.pageH), sheetW: num(dd.sheetW), sheetH: num(dd.sheetH), sheetPrice: num(dd.sheetPrice),
            machineW: 0, machineH: 0, pieceW: 0, pieceH: 0, parts: 0, cutsX: 0, cutsY: 0, upsPerPiece: 0, upsPerSheet: 0, cost: r.cost,
            draw: (doc, x, y, w) => {
              let yy = y + 12;
              texts.forEach((t) => { const ls = splitText(doc, t, w, { size: 9 }); ls.forEach((ln, k) => drawText(doc, ln, x, yy + k * 12, { size: 9, color: [24, 24, 34] })); yy += ls.length * 12 + 4; });
              return yy - y;
            },
            drawH: 20 + texts.length * 30,
          }];
        }
        return [{
        kind: s.kind ?? "print",
        name: s.name || (s.kind === "material" ? (bn ? "প্রিন্টিং ছাড়া কাগজ/মাল কাটিং এর হিসাব (বক্স, কার্টন, ফোম ইত্যাদির জন্য)" : "Paper/material cutting, no printing (box, carton, foam etc.)") : s.kind === "cost" ? (bn ? "বাড়তি খরচ" : "Extra costs") : (bn ? "একক যেকোনো কাজে ছাপার অংশ" : "Single print part (any job)")),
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



  const curType = jobTypes(bn).find((t) => t.k === mode) ?? (mode === "box"
    ? { k: "box" as const, icon: Package, l: "Box / Pasting", d: "Multi-layer box & pasting calculator" }
    : undefined);
  if (!curType) return null;
  return (
    <div className={`container py-6 ${bn ? "font-bn" : ""}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        {mode === "single" ? (
          <AiEstimatorDialog
            pageContext="job-single"
            onApply={applyAiEstimate}
          />
        ) : <span />}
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

      {mode !== "magazine" && mode !== "diary" && <UnitToggle className="mb-5" />}
      {tabs}
      <section className="mb-8 rounded-2xl border-[3px] border-primary/60 bg-primary/5 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold"><span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-sm font-extrabold text-primary-foreground">1</span>{bn ? "কাজের তথ্য" : "Job details"}</h2>
        </div>
        <div className={"grid gap-3 sm:grid-cols-2"}>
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
        </div>
      </section>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-lg font-bold"><span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-sm font-extrabold text-primary-foreground">2</span>{bn ? "হিসাব করুন" : "Calculate"}</h2>{mode === "diary" && <UnitToggle />}</div>
      {mode === "magazine" ? (
        <Magazine jobName={jobName} onJobNameChange={setJobName} embedded />
      ) : mode === "auto" ? (
        <AutoGang />
      ) : mode === "blank" ? (
        <BlankCalc bn={bn} onSave={(stage, sheets) => handleBlankSave(stage, sheets)} />
      ) : (
      <>
      {/* Segment picker */}
      <section className="mb-8 overflow-hidden rounded-2xl border-[3px] border-foreground/35 bg-card shadow-[0_2px_6px_hsl(var(--foreground)/0.08)]">
        <div className="border-b-2 border-foreground/20 bg-primary/10 px-4 py-3">
          <h2 className="text-lg font-bold text-foreground">{mode === "many" ? (bn ? "এক শিটে অনেক কাজ — কাজগুলো" : "Many jobs, one sheet") : (bn ? "এই অর্ডারের হিসাবগুলো" : "Calculations in this order")}</h2>
          <p className="text-sm text-muted-foreground">{bn ? "সাধারণত একটা ছাপার অংশই যথেষ্ট। কভার/ভেতরের পাতা আলাদা হলে, বা কাটিং/বাড়তি খরচ লাগলে নিচ থেকে যোগ করুন।" : "Usually one print part is enough."}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
          {segments.map((s, i) => ({ s, i })).filter(({ s }) => mode === "many" ? s.kind === "gang" || s.kind === "material" || s.kind === "cost" : mode === "single" ? s.kind !== "gang" && s.kind !== "diary" && s.kind !== "box" : true).sort((a, b) => mode === "many" ? Number(b.s.kind === "gang") - Number(a.s.kind === "gang") : (mode === "diary" || mode === "calendar") ? Number(b.s.kind === "diary") - Number(a.s.kind === "diary") : mode === "box" ? Number(b.s.kind === "box") - Number(a.s.kind === "box") : 0).map(({ s, i }, displayIndex) => {
            const isActive = s.id === active?.id;
            const total = results[i]?.cost?.grandTotal ?? 0;
            const label = s.name || (s.kind === "material" ? (bn ? "প্রিন্টিং ছাড়া কাগজ/মাল কাটিং এর হিসাব (বক্স, কার্টন, ফোম ইত্যাদির জন্য)" : "Paper/material cutting, no printing (box, carton, foam etc.)") : s.kind === "cost" ? (bn ? "বাড়তি খরচ" : "Extra costs") : s.kind === "gang" ? (bn ? "এক শিটে অনেক কাজ — ছাপার অংশ" : "Many jobs, one sheet — print part") : s.kind === "diary" ? (bn ? "ডাইরি / নোটবুক" : "Diary / notebook") : s.kind === "box" ? (bn ? "বক্স / পেস্টিং" : "Box / pasting") : (bn ? "একক যেকোনো কাজে ছাপার অংশ" : "Single print part (any job)"));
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
              ["print", bn ? "একক যেকোনো কাজে ছাপার অংশ" : "Single print part (any job)", (mode === "diary" || mode === "calendar") ? (bn ? "কভার বা অন্য ছাপা" : "Cover or other print") : (bn ? "কাগজে ছাপা হবে এমন কিছু" : "Something printed on paper")],
              ["material", bn ? "প্রিন্টিং ছাড়া কাগজ/মাল কাটিং এর হিসাব (বক্স, কার্টন, ফোম ইত্যাদির জন্য)" : "Paper/material cutting, no printing (box, carton, foam etc.)", bn ? "শিটে কত পিস কাটবে ও কাগজ/মালের দাম" : "Pieces cut from each sheet and material cost"],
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
      {!rough.activeId && active && activeResult && (active.kind === "box"
        ? <BoxPart s={active} bn={bn} upd={upd} onCopies={setCopies} />
        : active.kind === "diary"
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
                   <td className="py-2 pr-2 font-semibold">{r.name || (() => { const k = segments.find((x) => x.id === r.id)?.kind; return k === "material" ? (bn ? "প্রিন্টিং ছাড়া কাগজ/মাল কাটিং এর হিসাব (বক্স, কার্টন, ফোম ইত্যাদির জন্য)" : "Paper/material cutting, no printing (box, carton, foam etc.)") : k === "cost" ? (bn ? "বাড়তি খরচ" : "Extra costs") : k === "gang" ? (bn ? "এক শিটে অনেক কাজ — ছাপার অংশ" : "Many jobs, one sheet — print part") : k === "diary" ? (bn ? "ডাইরি / নোটবুক" : "Diary / notebook") : k === "box" ? (bn ? "বক্স / পেস্টিং" : "Box / pasting") : (bn ? "একক যেকোনো কাজে ছাপার অংশ" : "Single print part (any job)"); })()}</td>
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


        <p className="mt-2 text-[10px] text-muted-foreground">
          {bn
            ? "প্রতিটা অংশের কাগজ ও দাম আলাদা সারিতে দেখানো হচ্ছে।"
            : "Sheet size and price can differ per segment — each row shows its own figures."}
        </p>
        {((mode === "diary" || mode === "calendar") || mode === "box") && <>
          <label className="mt-3 block text-sm">{bn ? "লাভ %" : "Profit %"}<input inputMode="decimal" className="mt-1 block w-28 rounded-md border-2 border-border bg-background px-2 py-2" value={diaryProfit} onChange={(e) => setDiaryProfit(e.target.value)} /></label>
          <label className="mt-3 block text-sm">{bn ? "ভ্যাট / বাড়তি % (লাভের পরে)" : "VAT / extra % (after profit)"}<input inputMode="decimal" className="mt-1 block w-28 rounded-md border-2 border-border bg-background px-2 py-2" value={diaryExtra} onChange={(e) => setDiaryExtra(e.target.value)} /></label>
          {(num(diaryProfit) !== 0 || num(diaryExtra) !== 0) && <div className="mt-3 flex justify-between border-t border-border pt-2 font-bold"><span>{bn ? "বিক্রি দাম" : "Selling price"}</span><span>{taka(sellingPrice(totals.grandTotal, diaryProfit, diaryExtra))}</span></div>}
        </>}
        <div className="mt-3"><PerPieceAsk total={(mode === "diary" || mode === "calendar" || mode === "box") ? sellingPrice(totals.grandTotal, diaryProfit, diaryExtra) : totals.grandTotal} label={mode === "calendar" ? "প্রতি ক্যালেন্ডার" : mode === "diary" ? "প্রতি কপি" : "প্রতি পিস"} /></div>
        {(mode === "single" || (mode === "diary" || mode === "calendar") || mode === "box") && (() => {
          const dSeg = segments.find((x) => x.kind === "diary");
          const firstPrint = segments.find((x) => (x.kind ?? "print") === "print");
          const bSeg = segments.find((x) => x.kind === "box");
          const base = mode === "box" ? num(bSeg?.box?.qty ?? "") : (mode === "diary" || mode === "calendar") ? num(dSeg?.diary?.copies ?? "") : num(firstPrint?.qty ?? "");
          const costAt = (q: number) => segments.reduce((a: { total: number; extras: number }, sg) => {
            const k = sg.kind ?? "print";
            let c = sg;
            if (k === "box" && sg.box) c = { ...sg, box: { ...sg.box, qty: String(q) } };
            else if (k === "diary" && sg.diary) c = { ...sg, diary: { ...sg.diary, copies: String(q) } };
            else if (k !== "cost" && base > 0) c = { ...sg, qty: String(Math.round(num(sg.qty) * q / base)) };
            const r = computeSegment(c).cost;
            return { total: a.total + (r?.grandTotal ?? 0), extras: a.extras + (r?.extrasTotal ?? 0) + (r?.chargesTotal ?? 0) };
          }, { total: 0, extras: 0 });
          return <QtyCompare baseQty={base} costAt={costAt}
            profit={(mode === "diary" || mode === "calendar") || mode === "box" ? diaryProfit : firstPrint?.profitPct} extra={(mode === "diary" || mode === "calendar") || mode === "box" ? diaryExtra : firstPrint?.extraPct} />;
        })()}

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
          <div className="sm:col-span-2 flex">{pdfName.field}</div>
          <button onClick={downloadPdf}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">
            <Download className="h-4 w-4" />
            {bn ? "PDF ডাউনলোড করুন" : "Download PDF"}
          </button>
        </div>
        </div>

      </section>
      </>
      )}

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

