// Stage 9 + Stage 5 — saved quotes list page (/quotes) with 2 tabs.
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Search, FileText, Trash2, ArrowLeft, Plus, FileDown } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  listQuotes,
  deleteQuote,
  setQuoteStatus,
  type QuoteStatus,
  type SavedQuote,
} from "@/lib/job/quoteStorage";
import {
  listQuotations,
  deleteQuotation,
  type SavedQuotation,
} from "@/lib/quotation/storage";
import { formatBDT } from "@/lib/job/cost";

type TabId = "job" | "custom";

const STATUS_META: Record<QuoteStatus | "all", { bn: string; en: string; cls: string }> = {
  all:   { bn: "সব",     en: "All",    cls: "bg-muted text-foreground" },
  draft: { bn: "ড্রাফট",  en: "Draft",  cls: "bg-muted text-muted-foreground" },
  sent:  { bn: "পাঠানো",  en: "Sent",   cls: "bg-blue-500/15 text-blue-600 dark:text-blue-400" },
  won:   { bn: "অর্ডার",   en: "Won",    cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  lost:  { bn: "মিস",     en: "Lost",   cls: "bg-rose-500/15 text-rose-600 dark:text-rose-400" },
};

export default function Quotes() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = (searchParams.get("tab") as TabId) || "job";

  const setTab = (next: TabId) => {
    searchParams.set("tab", next);
    setSearchParams(searchParams, { replace: true });
  };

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
              {bn ? "সেভড কোটেশন" : "Saved Quotes"}
            </h1>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {bn ? "জব এবং কাস্টম কোটেশন" : "Job quotes and custom quotations"}
            </p>
          </div>
        </div>
        <Link
          to={tab === "custom" ? "/quotation" : "/job"}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-3.5 w-3.5" />
          {tab === "custom"
            ? bn ? "নতুন কোটেশন" : "New Quotation"
            : bn ? "নতুন কোটেশন" : "New Quote"}
        </Link>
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
              ? (bn ? "জব কোটেশন" : "Job Quotes")
              : (bn ? "কাস্টম কোটেশন" : "Custom Quotations")}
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
// Job Quotes Tab (existing behavior)
// ─────────────────────────────────────────────────────────────────────────────
function JobQuotesTab({ bn, navigate }: { bn: boolean; navigate: ReturnType<typeof useNavigate> }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<QuoteStatus | "all">("all");
  const [version, setVersion] = useState(0);

  const items = useMemo(
    () => listQuotes({ query, status }),
    [query, status, version],
  );

  const handlePdf = (q: SavedQuote) => {
    toast.info(bn ? "PDF এর জন্য কোটেশন খোলা হচ্ছে..." : "Opening quote for PDF...");
    navigate(`/job?quoteId=${q.id}&autopdf=1`);
  };

  const handleDelete = (q: SavedQuote) => {
    if (!confirm(bn ? `"${q.customerName}" এর কোটেশন মুছবেন?` : `Delete quote for "${q.customerName}"?`)) return;
    if (deleteQuote(q.id)) {
      toast.success(bn ? "মুছে দেওয়া হয়েছে" : "Deleted");
      setVersion((v) => v + 1);
    }
  };

  const handleStatusChange = (q: SavedQuote, next: QuoteStatus) => {
    setQuoteStatus(q.id, next);
    setVersion((v) => v + 1);
  };

  return (
    <>
      <div className="rounded-xl border border-border bg-surface/40 p-3 space-y-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={bn ? "নাম বা ফোন..." : "Name or phone..."}
            className="w-full rounded-md border border-border bg-background pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["all", "draft", "sent", "won", "lost"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={cn(
                "rounded-full border px-3 py-1 text-[11px] font-semibold transition",
                status === s
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:text-foreground",
              )}
            >
              {bn ? STATUS_META[s].bn : STATUS_META[s].en}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState bn={bn} to="/job" label={bn ? "প্রথম কোটেশন তৈরি" : "Create first quote"} />
      ) : (
        <ul className="space-y-2">
          {items.map((q) => (
            <li
              key={q.id}
              className="rounded-lg border border-border bg-surface px-3 py-2.5 hover:border-primary/40 hover:shadow-sm transition group"
            >
              <div className="flex items-start gap-3">
                <Link to={`/job?quoteId=${q.id}`} className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-semibold truncate group-hover:text-primary transition">
                      {q.customerName}
                    </h3>
                    <span className={cn("rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider", STATUS_META[q.status].cls)}>
                      {bn ? STATUS_META[q.status].bn : STATUS_META[q.status].en}
                    </span>
                    {q.quoteNumber && (
                      <span className="text-[9px] font-mono text-muted-foreground bg-muted/40 px-1.5 py-0.5 rounded">
                        {q.quoteNumber}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground mt-0.5">
                    {q.customerPhone && (
                      <span className="font-mono">{q.customerPhone}</span>
                    )}
                    <span>{q.mode === "multi" ? `${q.multi?.length ?? 0} ${bn ? "জব" : "jobs"}` : (String(q.single?.name ?? "—"))}</span>
                    <span>{new Date(q.updatedAt).toLocaleDateString(bn ? "bn-BD" : "en-US")}</span>
                  </div>
                  {q.notes && (
                    <p className="text-[11px] text-muted-foreground mt-1 line-clamp-1 italic">
                      "{q.notes}"
                    </p>
                  )}
                </Link>
                <div className="text-right shrink-0">
                  <div className="text-base font-bold font-mono tabular-nums text-primary leading-none">
                    {formatBDT(q.grandTotal)}
                  </div>
                  <div className="text-[9px] text-muted-foreground uppercase tracking-wider mt-0.5">
                    {bn ? "মোট" : "Total"}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-dashed border-border/60">
                <div className="flex gap-1">
                  {(["draft", "sent", "won", "lost"] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => handleStatusChange(q, s)}
                      className={cn(
                        "rounded px-2 py-0.5 text-[10px] font-semibold transition",
                        q.status === s
                          ? STATUS_META[s].cls
                          : "text-muted-foreground hover:bg-muted",
                      )}
                    >
                      {bn ? STATUS_META[s].bn : STATUS_META[s].en}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handlePdf(q)}
                    className="grid h-7 w-7 place-items-center rounded text-primary hover:bg-primary/10 transition"
                    aria-label={bn ? "PDF ডাউনলোড" : "Download PDF"}
                    title={bn ? "PDF ডাউনলোড" : "Download PDF"}
                  >
                    <FileDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(q)}
                    className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition"
                    aria-label={bn ? "মুছে ফেলুন" : "Delete"}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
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
function CustomQuotationsTab({ bn, navigate: _navigate }: { bn: boolean; navigate: ReturnType<typeof useNavigate> }) {
  const [query, setQuery] = useState("");
  const [version, setVersion] = useState(0);

  const items = useMemo(() => listQuotations(query), [query, version]);

  const handleDelete = (q: SavedQuotation) => {
    const who = q.data.client.company || q.data.client.name || q.data.number;
    if (!confirm(bn ? `"${who}" এর কোটেশন মুছবেন?` : `Delete quotation "${who}"?`)) return;
    if (deleteQuotation(q.id)) {
      toast.success(bn ? "মুছে দেওয়া হয়েছে" : "Deleted");
      setVersion((v) => v + 1);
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
      </div>

      {items.length === 0 ? (
        <EmptyState bn={bn} to="/quotation" label={bn ? "প্রথম কোটেশন তৈরি" : "Create first quotation"} />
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
