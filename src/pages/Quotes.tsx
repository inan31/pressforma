// Saved quotations list page (/quotes) — job cost sheets + custom quotations.
import { useCallback, useEffect, useState } from "react";
import SectionBackupButton from '@/components/account/SectionBackupButton';
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Search, FileText, Trash2, ArrowLeft, Plus, Lock } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { GuestStartCard } from "@/components/auth/GuestDialogs";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { listJobSaves, deleteJobSave, type SavedJob } from "@/lib/press/jobSaves";
import {
  listQuotations,
  deleteQuotation,
  type SavedQuotation,
} from "@/lib/quotation/storage";
import { formatBDT } from "@/lib/job/cost";
import { listGang, deleteGang, isAutoSave } from "@/lib/gang/saves";
import { listMag, deleteMag } from "@/lib/magazine/saves";
import { listDigital, deleteDigital, isLaser } from "@/lib/digital/saves";
import { isBlank, blankStatus } from "@/lib/press/blankSaves";
import { openOrderForQuotation } from "@/lib/orders/store";
import { Button } from "@/components/ui/button";
import { WORK_TYPES, workLabel, jobType, savedStage, type WorkType } from "@/lib/savedWork";

type TabId = "job" | "custom";
type StageFilter = "all" | "draft" | "final";

function StageBadge({ stage, bn }: { stage: "draft" | "final"; bn: boolean }) {
  return (
    <span
      className={cn(
        "text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded",
        stage === "final"
          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
          : "bg-amber-500/15 text-amber-700 dark:text-amber-400",
      )}
    >
      {stage === "final" ? (bn ? "ফাইনাল" : "Final") : bn ? "ড্রাফট" : "Draft"}
    </span>
  );
}

function ByBadge({ email }: { email: string }) {
  return (
    <span className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-muted/60 text-muted-foreground">
      {email}
    </span>
  );
}

function StageTabs({
  value,
  onChange,
  bn,
}: {
  value: StageFilter;
  onChange: (v: StageFilter) => void;
  bn: boolean;
}) {
  const labels: Record<StageFilter, string> = {
    all: bn ? "সব" : "All",
    draft: bn ? "ড্রাফট" : "Draft",
    final: bn ? "ফাইনাল" : "Final",
  };
  return (
    <div className="mt-2 flex gap-1">
      {(["all", "draft", "final"] as const).map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          className={cn(
            "rounded-md px-2.5 py-1 text-[11px] font-semibold border transition",
            value === s
              ? "border-primary bg-primary/10 text-primary"
              : "border-border text-muted-foreground hover:text-foreground",
          )}
        >
          {labels[s]}
        </button>
      ))}
    </div>
  );
}



export default function Quotes() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = (searchParams.get("tab") as TabId) || "job";

  const setTab = (next: TabId) => {
    searchParams.set("tab", next);
    setSearchParams(searchParams, { replace: true });
  };

  if (loading) return null;
  if (!loading && !user) {
    return (
      <div className="container max-w-[1100px] mx-auto px-3 md:px-6 py-4 md:py-6">
        <GuestStartCard
          titleBn="সেভ করা কাজ"
          titleEn="Saved Work"
          descBn="আপনার সব সেভ করা হিসাব ও ক্যাশ মেমো এখানে জমা থাকবে। এক ক্লিকে গেস্ট পরিচয় শুরু করুন অথবা সাইন ইন করুন।"
          descEn="All your saved calculations and cash memos are stored here. Start a 1-click guest account or sign in to view and save work."
        />
      </div>
    );
  }

  return (
    <div className="container max-w-[1100px] mx-auto px-3 md:px-6 py-4 md:py-6 space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Link
            to="/job"
            className="grid h-9 w-9 place-items-center rounded-lg border border-border bg-surface text-muted-foreground hover:text-foreground hover:bg-muted transition"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold leading-none">
              {bn ? "সেভ করা কাজ" : "Saved work"}
            </h1>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {bn ? "সব হিসাবের কাজ আর বিল / ক্যাশ মেমো" : "All calculations and bills"}
            </p>
          </div>
        </div>
<div className="flex flex-wrap gap-2">{tab === "custom" && <SectionBackupButton sections={["memos"]} label="ক্যাশ মেমোর ব্যাকআপ" />}<Button asChild variant="outline"><Link to="/recycle-bin"><Trash2 className="h-4 w-4" />{bn ? "রিসাইকেল বিন" : "Recycle bin"}</Link></Button><Link
          to={tab === "custom" ? "/quotation" : "/job"}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-3.5 w-3.5" />
          {tab === "custom"
            ? bn ? "নতুন বিল / মেমো" : "New bill"
            : bn ? "নতুন হিসাব" : "New calculation"}
        </Link></div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border">
        {(["job", "custom"] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "px-4 py-2 text-xs font-semibold border-b-2 -mb-px transition",
              tab === id
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {id === "job"
              ? (bn ? "হিসাবের কাজ" : "Calculations")
              : (bn ? "বিল / ক্যাশ মেমো" : "Bills / cash memos")}
          </button>
        ))}
      </div>

      {tab === "job" ? (
        <JobQuotesTab bn={bn} navigate={navigate} />
      ) : (
        <CustomQuotationsTab bn={bn} navigate={navigate} />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Saved job cost sheets
// ─────────────────────────────────────────────────────────────────────────────
type WorkItem = { key: string; id: string; src: "job" | "gang" | "magazine" | "digital"; type: WorkType; title: string; customer: string; total: number; status?: "draft" | "final"; email?: string; updatedAt: string; data?: unknown; parts?: number };
const WORK_TONE: Record<WorkType, string> = { single: "bg-primary/15 text-primary", many: "bg-success/15 text-success", auto: "bg-accent/15 text-accent", magazine: "bg-secondary text-secondary-foreground", diary: "bg-warning/20 text-foreground", calendar: "bg-warning/20 text-foreground", box: "bg-muted text-foreground", digital: "bg-destructive/15 text-destructive", laser: "bg-primary/10 text-primary", blank: "bg-success/15 text-success" };

// ─────────────────────────────────────────────────────────────────────────────
// All saved calculations (Job, auto layout, magazine, digital) with work-type tabs
// ─────────────────────────────────────────────────────────────────────────────
function JobQuotesTab({ bn, navigate }: { bn: boolean; navigate: ReturnType<typeof useNavigate> }) {
  const { readOnly } = useAuth();
  const [params, setParams] = useSearchParams();
  const requestedType = params.get("type");
  const type: WorkType | "all" = WORK_TYPES.includes(requestedType as WorkType) ? requestedType as WorkType : "all";
  const setType = (t: WorkType | "all") => { if (t === "all") params.delete("type"); else params.set("type", t); setParams(params, { replace: true }); };
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState<StageFilter>("all");
  const [items, setItems] = useState<WorkItem[]>([]);

  const refresh = useCallback(async () => {
    const res = await Promise.allSettled([listJobSaves(), listGang(), listMag(), listDigital()]);
    if (res.some((r) => r.status === "rejected")) toast.error(bn ? "কিছু তালিকা আনা গেল না" : "Some lists could not load");
    const out: WorkItem[] = [];
    if (res[0].status === "fulfilled") for (const q of res[0].value) out.push({ key: "j" + q.id, id: q.id, src: "job", type: jobType(q.segments), title: q.jobName, customer: q.customer, total: q.grandTotal, status: q.status, email: q.createdByEmail, updatedAt: q.updatedAt, parts: q.segments.length });
    if (res[1].status === "fulfilled") for (const g of res[1].value) out.push({ key: "g" + g.id, id: g.id, src: "gang", type: isAutoSave(g.data) ? "auto" : "many", title: g.name, customer: g.customer, total: g.grandTotal, status: g.status, email: g.createdByEmail, updatedAt: g.updatedAt, data: g.data });
    if (res[2].status === "fulfilled") for (const m of res[2].value) out.push({ key: "m" + m.id, id: m.id, src: "magazine", type: "magazine", title: m.name, customer: "", total: m.grandTotal, status: m.status, email: m.createdByEmail, updatedAt: m.updatedAt, data: m.data });
    if (res[3].status === "fulfilled") for (const d of res[3].value) out.push({ key: "d" + d.id, id: d.id, src: "digital", type: isBlank(d.data) ? "blank" : isLaser(d.data) ? "laser" : "digital", title: d.jobName, customer: d.customer, total: d.grandTotal, status: savedStage(d.data), updatedAt: d.updatedAt, data: d.data });
    setItems(out.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)));
  }, [bn]);

  useEffect(() => { void refresh(); }, [refresh]);

  const open = (q: WorkItem) => {
    if (readOnly) { toast.info(bn ? "সেবা স্থগিত — হিসাবের কাজ এখন খোলা যাবে না। ক্যাশ মেমো দেখা যাবে।" : "Service paused — calculations can't be opened. Cash memos can be viewed."); return; }
    if (q.src === "job") return navigate(`/job?mode=${q.type}&load=${q.id}`);
    if (q.src === "gang" && q.type === "auto") { sessionStorage.setItem("pf-open-auto", JSON.stringify({ id: q.id, data: q.data })); return navigate("/job?mode=auto"); }
    if (q.src === "gang") { sessionStorage.setItem("job-import-gang", JSON.stringify(q.data)); return navigate("/job?mode=many"); }
    if (q.src === "magazine") { sessionStorage.setItem("pf-open-mag", JSON.stringify({ id: q.id, data: q.data })); return navigate("/job?mode=magazine"); }
    if (q.type === "blank") { sessionStorage.setItem("pf-open-blank", JSON.stringify({ id: q.id, data: q.data, jobName: q.title, customer: q.customer })); return navigate("/job?mode=blank"); }
    if (q.type === "laser") { sessionStorage.setItem("pf-open-laser", JSON.stringify({ id: q.id, data: q.data })); return navigate("/job?mode=laser"); }
    sessionStorage.setItem("pf-open-digital", JSON.stringify({ id: q.id, data: q.data })); navigate("/job?mode=digital");
  };

  const handleDelete = async (q: WorkItem) => {
    const who = q.title || q.customer || (bn ? "এই কাজ" : "this item");
    if (!confirm(bn ? `"${who}" মুছবেন?` : `Delete "${who}"?`)) return;
    try {
      if (q.src === "job") await deleteJobSave(q.id); else if (q.src === "gang") await deleteGang(q.id); else if (q.src === "magazine") await deleteMag(q.id); else await deleteDigital(q.id);
      toast.success(bn ? "রিসাইকেল বিনে রাখা হয়েছে" : "Moved to recycle bin");
      void refresh();
    } catch {
      toast.error(bn ? "মুছে ফেলা গেল না" : "Could not delete");
    }
  };

  const qq = query.trim().toLowerCase();
  const shown = items.filter((q) => (type === "all" || q.type === type) && (stage === "all" || q.status === stage) && (!qq || `${q.title} ${q.customer}`.toLowerCase().includes(qq)));


  return (
    <>
      <div className="rounded-xl border border-border bg-surface/40 p-3">
        <div className="mb-3 flex flex-wrap gap-1.5">
          {(["all", ...WORK_TYPES] as const).map((t) => (
            <Button key={t} type="button" variant="outline" size="sm" aria-pressed={type === t} onClick={() => setType(t)} className={cn("h-auto whitespace-normal rounded-lg border-2 px-3 py-1.5 text-xs font-semibold transition", type === t ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary")}>
              {t === "all" ? (bn ? "সব" : "All") : workLabel(t, bn)} <span className="opacity-70">({t === "all" ? items.length : items.filter((q) => q.type === t).length})</span>
            </Button>
          ))}
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={bn ? "কাজ বা কাস্টমারের নাম..." : "Job or customer name..."}
            className="w-full rounded-md border border-border bg-background pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" />
        </div>
        <StageTabs value={stage} onChange={setStage} bn={bn} />
      </div>

      {shown.length === 0 ? (
        <EmptyState bn={bn} to="/job" label={bn ? "প্রথম হিসাব তৈরি" : "Create first quote"} />
      ) : (
        <ul className="space-y-2">
          {shown.map((q) => (
            <li key={q.key} className="rounded-lg border border-border bg-surface px-3 py-2.5 hover:border-primary/40 hover:shadow-sm transition group">
              <div className="flex items-start gap-3">
                <button type="button" onClick={() => open(q)} className="flex-1 min-w-0 text-left">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-bold", WORK_TONE[q.type])}>{workLabel(q.type, bn)}</span>
                    <h3 className="text-sm font-semibold truncate group-hover:text-primary transition">{q.title || q.customer || (bn ? "নামহীন হিসাব" : "Untitled")}</h3>
                    {q.status && <StageBadge stage={q.status} bn={bn} />}
                    {readOnly && <Lock className="h-3.5 w-3.5 text-muted-foreground" aria-label="locked" />}
                    {q.email && <ByBadge email={q.email} />}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground mt-0.5">
                    {q.customer && <span>{q.customer}</span>}
                    {q.parts ? <span>{q.parts} {bn ? "অংশ" : "parts"}</span> : null}
                    <span>{new Date(q.updatedAt).toLocaleDateString("en-GB")}</span>
                  </div>
                </button>
                <div className="text-right shrink-0">
                  <div className="text-base font-bold font-mono tabular-nums text-primary leading-none">{formatBDT(q.total)}</div>
                  <div className="text-[9px] text-muted-foreground uppercase tracking-wider mt-0.5">{bn ? "মোট" : "Total"}</div>
                </div>
              </div>
              <div className="flex items-center justify-end gap-1 mt-2 pt-2 border-t border-dashed border-border/60">
                <button onClick={() => handleDelete(q)} className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition" aria-label={bn ? "মুছে ফেলুন" : "Delete"}>
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Custom Quotations Tab (Stage 5)
// ─────────────────────────────────────────────────────────────────────────────
function CustomQuotationsTab({ bn, navigate }: { bn: boolean; navigate: ReturnType<typeof useNavigate> }) {
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState<StageFilter>("all");
  const [items, setItems] = useState<SavedQuotation[]>([]);

  const refresh = useCallback(() => {
    listQuotations(query, stage)
      .then(setItems)
      .catch(() => toast.error(bn ? "তালিকা আনা গেল না" : "Could not load the list"));
  }, [query, stage, bn]);

  useEffect(() => {
    const t = window.setTimeout(refresh, 250);
    return () => window.clearTimeout(t);
  }, [refresh]);

  const handleDelete = async (q: SavedQuotation) => {
    const who = q.data.client.company || q.data.client.name || q.data.number;
    if (!confirm(bn ? `"${who}" এর কোটেশন মুছবেন?` : `Delete quotation "${who}"?`)) return;
    try {
      await deleteQuotation(q.id);
      toast.success(bn ? "রিসাইকেল বিনে রাখা হয়েছে" : "Moved to recycle bin");
      refresh();
    } catch {
      toast.error(bn ? "মুছে ফেলা গেল না" : "Could not delete");
    }
  };

  return (
    <>
      <div className="rounded-xl border border-border bg-surface/40 p-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={bn ? "নাম, কোম্পানি, ফোন বা নাম্বার..." : "Name, company, phone or number..."}
            className="w-full rounded-md border border-border bg-background pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
        <StageTabs value={stage} onChange={setStage} bn={bn} />
      </div>

      {items.length === 0 ? (
        <EmptyState bn={bn} to="/quotation" label={bn ? "প্রথম বিল / মেমো তৈরি" : "Create first bill"} />
      ) : (
        <ul className="space-y-2">
          {items.map((q) => {
            const who = q.data.client.company || q.data.client.name || "—";
            return (
              <li
                key={q.id}
                className="rounded-lg border border-border bg-surface px-3 py-2.5 hover:border-primary/40 hover:shadow-sm transition group"
              >
                <div className="flex items-start gap-3">
                  <Link to={`/quotation?id=${q.id}`} className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-semibold truncate group-hover:text-primary transition">
                        {who}
                      </h3>
                      <span className="text-[9px] font-mono text-muted-foreground bg-muted/40 px-1.5 py-0.5 rounded">
                        {q.data.number}
                      </span>
                      <StageBadge stage={q.status ?? "draft"} bn={bn} />
                      {q.createdByEmail && <ByBadge email={q.createdByEmail} />}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground mt-0.5">
                      {q.data.client.phone && (
                        <span className="font-mono">{q.data.client.phone}</span>
                      )}
                      <span>
                        {q.data.lines.length} {bn ? "লাইন" : "lines"}
                      </span>
                      <span>{new Date(q.updatedAt).toLocaleDateString(bn ? "bn-BD" : "en-US")}</span>
                    </div>
                  </Link>
                  <div className="text-right shrink-0">
                    <div className="text-base font-bold font-mono tabular-nums text-primary leading-none">
                      {formatBDT(q.grandTotal)}
                    </div>
                    <div className="text-[9px] text-muted-foreground uppercase tracking-wider mt-0.5">
                      {bn ? "মোট" : "Total"}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const oid = await openOrderForQuotation({
                            id: q.id, customer: who === "—" ? "" : who, phone: q.data.client.phone || "",
                            title: q.data.lines[0]?.description || "", price: Math.round(q.grandTotal),
                            products: (q.data.lines ?? []).map((l) => l.description).filter(Boolean),
                            due: q.data.deliveryDate || null,
                          });
                          navigate(`/orders/${oid}`);
                        } catch { toast.error(bn ? "খাতা খোলা গেল না" : "Could not open ledger"); }
                      }}
                      className="mt-1.5 rounded-md border-2 border-primary px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/10"
                    >
                      {bn ? "অর্ডারে পাঠান" : "To orders"}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-1 mt-2 pt-2 border-t border-dashed border-border/60">
                  <button
                    onClick={() => handleDelete(q)}
                    className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition"
                    aria-label={bn ? "মুছে ফেলুন" : "Delete"}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function EmptyState({ bn, to, label }: { bn: boolean; to: string; label: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-background/40 px-4 py-16 text-center">
      <FileText className="h-8 w-8 mx-auto text-muted-foreground/50 mb-2" />
      <p className="text-sm text-muted-foreground">
        {bn ? "কোনো কোটেশন নেই" : "No quotes yet"}
      </p>
      <Link
        to={to}
        className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
      >
        <Plus className="h-3.5 w-3.5" />
        {label}
      </Link>
    </div>
  );
}
