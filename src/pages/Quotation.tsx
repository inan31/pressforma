import { usePdfName, joinName, todayTag } from "@/lib/pdfName";
// Stage 5 — branded Quotation page with /job bridge + WhatsApp + save.
import { useEffect, useMemo, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { FileText, RefreshCw, Plus, Trash2, Upload, Save, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  buildQuotationPDF,
  defaultQuotationData,
  quotationTotals,
  BRAND_NAME,
  BRAND_PHONE,
  BRAND_TRADE_LICENSE,
  type QuotationData,
  type QuotationLine,
} from "@/lib/quotation";
import { buildWhatsAppShareUrl } from "@/lib/quotation/whatsapp";
import { openOrderForQuotation, syncOrderFromQuotation } from "@/lib/orders/store";
import { consumeJobBridge } from "@/lib/quotation/fromJob";
import {
  saveQuotation,
  loadQuotation,
} from "@/lib/quotation/storage";
import { formatBDT } from "@/lib/cost";
import { loadDefaultTerms, type QuotationTerm } from "@/lib/quotation/terms";
import TermsEditor from "@/components/quotation/TermsEditor";
import QuotationActions from "@/components/quotation/QuotationActions";
import AiAssistDialog from "@/components/quotation/AiAssistDialog";
import AiLinesDialog from "@/components/quotation/AiLinesDialog";

import NumField from "@/components/ui/NumField";
import brandLogo from "@/assets/brand-logo.png";
import { useAuth } from "@/hooks/useAuth";
import { rememberMemoFrom } from "@/lib/shopHeader";
import { lineAmount } from "@/lib/quotation";


const inputCls =
  "w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition";

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
      {label}
    </span>
    <div className="mt-1">{children}</div>
  </label>
);

const DRAFT_KEY = "pf.quotation.draft";

function loadDraft(): QuotationData {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as QuotationData;
      return {
        ...parsed,
        terms: parsed.terms?.length ? parsed.terms : loadDefaultTerms(),
        showSignature: parsed.showSignature ?? false,
        paidEnabled: parsed.paidEnabled ?? false,
        paidAmount: parsed.paidAmount ?? 0,
        dueEnabled: parsed.dueEnabled ?? false,
        from: {
          ...parsed.from,
          tradeLicense: parsed.from?.tradeLicense ?? BRAND_TRADE_LICENSE,
        },
      };
    }
  } catch {
    /* ignore */
  }
  return defaultQuotationData();
}


export default function Quotation() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const [searchParams, setSearchParams] = useSearchParams();

  const [savedId, setSavedId] = useState<string | null>(null);
  const [savedStage, setSavedStage] = useState<"draft" | "final">("draft");
  const [aiOpen, setAiOpen] = useState(false);
  const [aiLinesOpen, setAiLinesOpen] = useState(false);

  const [q, setQ] = useState<QuotationData>(() => loadDraft());
  useEffect(() => { rememberMemoFrom(q.from); }, [q.from]);
  const qName = usePdfName(joinName("Quotation", q.number, q.client.company || q.client.name, todayTag()), bn);

  // ── Bridge from /job ─────────────────────────────────────────────────────
  useEffect(() => {
    if (searchParams.get("from") !== "job") return;
    const bridge = consumeJobBridge();
    if (!bridge) {
      searchParams.delete("from");
      setSearchParams(searchParams, { replace: true });
      return;
    }
    setQ((p) => ({
      ...p,
      client: {
        ...p.client,
        name: bridge.customer?.name ?? p.client.name,
        phone: bridge.customer?.phone ?? p.client.phone,
      },
      lines: [...p.lines.filter((l) => l.description.trim() || l.qty > 0), ...bridge.lines],
    }));
    toast.success(bn ? "জব থেকে import হয়েছে" : "Imported from Job");
    searchParams.delete("from");
    setSearchParams(searchParams, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Load saved quotation by id ───────────────────────────────────────────
  useEffect(() => {
    const id = searchParams.get("id");
    if (!id || savedId === id) return;
    let cancelled = false;
    loadQuotation(id)
      .then((found) => {
        if (cancelled) return;
        if (!found) {
          toast.error(bn ? "পাওয়া যায়নি" : "Not found");
          searchParams.delete("id");
          setSearchParams(searchParams, { replace: true });
          return;
        }
        setSavedId(id);
        setSavedStage(found.status === "final" ? "final" : "draft");
        setQ(found.data);
        toast.success(bn ? "কোটেশন লোড হয়েছে" : "Quotation loaded");
      })
      .catch(() => toast.error(bn ? "পাওয়া যায়নি" : "Not found"));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // ── Auto-save draft ──────────────────────────────────────────────────────
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(q));
    } catch {
      /* ignore */
    }
  }, [q]);

  const totals = useMemo(() => quotationTotals(q), [q]);

  const updateClient = <K extends keyof QuotationData["client"]>(k: K, v: string) =>
    setQ((p) => ({ ...p, client: { ...p.client, [k]: v } }));
  const updateFrom = <K extends keyof QuotationData["from"]>(k: K, v: string) =>
    setQ((p) => ({ ...p, from: { ...p.from, [k]: v } }));
  const updateLine = (id: string, patch: Partial<QuotationLine>) =>
    setQ((p) => ({
      ...p,
      lines: p.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  const addLine = () =>
    setQ((p) => ({
      ...p,
      lines: [
        ...p.lines,
        { id: crypto.randomUUID(), description: "", qty: 1, unitPrice: 0 },
      ],
    }));
  const removeLine = (id: string) =>
    setQ((p) => ({ ...p, lines: p.lines.filter((l) => l.id !== id) }));

  const newDraft = () => {
    if (!confirm(bn ? "নতুন কোটেশন শুরু করবে?" : "Start a new quotation?")) return;
    setQ(defaultQuotationData());
    setSavedId(null);
    searchParams.delete("id");
    setSearchParams(searchParams, { replace: true });
  };

  const { user, readOnly } = useAuth();
  const sigKey = user ? `pf.quotation.signature:${user.id}` : null;
  // Each account keeps its own signature on this device; new quotations pick it up.
  useEffect(() => {
    if (!sigKey || q.signatureDataUrl) return;
    const s = localStorage.getItem(sigKey);
    if (s) setQ((p) => ({ ...p, signatureDataUrl: s }));
  }, [sigKey, q.signatureDataUrl]);
  const onSigUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const d = reader.result as string;
      try { if (sigKey) localStorage.setItem(sigKey, d); } catch { /* too large */ }
      setQ((p) => ({ ...p, signatureDataUrl: d, showSignature: true }));
    };
    reader.readAsDataURL(f);
  };
  const removeSig = () => {
    if (sigKey) localStorage.removeItem(sigKey);
    setQ((p) => ({ ...p, signatureDataUrl: undefined }));
  };
  const r2 = (n: number) => Math.round(n * 100) / 100;

  const onLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () =>
      setQ((p) => ({ ...p, logoDataUrl: reader.result as string }));
    reader.readAsDataURL(f);
  };

  const handleSave = async (stage: "draft" | "final", silent = false): Promise<string | null> => {
    let savedRef: string | null = null;
    try {
      const saved = await saveQuotation(q, savedId ?? undefined, stage);
      setSavedId(saved.id);
      savedRef = saved.id;
      setSavedStage(stage);
      try {
        const t = quotationTotals(q);
        await syncOrderFromQuotation({
          id: saved.id, customer: q.client.name || q.client.company || "", phone: q.client.phone || "",
          title: q.lines[0]?.description || "", price: Math.round(t.grand),
          products: q.lines.map((l) => l.description).filter(Boolean), due: q.deliveryDate || null,
        });
      } catch { /* order sync is best-effort */ }
      if (searchParams.get("id") !== saved.id) {
        searchParams.set("id", saved.id);
        setSearchParams(searchParams, { replace: true });
      }
      if (!silent)
        toast.success(
          stage === "final"
            ? bn ? "ফাইনাল কোটেশন সেভ হয়েছে" : "Final quotation saved"
            : bn ? "ড্রাফট সেভ হয়েছে" : "Draft saved",
        );
      const back = searchParams.get("back");
      if (!silent && back && back.startsWith("/orders/")) goNav(back);
    } catch {
      toast.error(bn ? "সেভ করা গেল না" : "Could not save");
    }
    return savedRef;
  };

  const goNav = useNavigate();
  const makeOrder = async () => {
    const id = await handleSave(savedStage === "final" ? "final" : "draft", true);
    if (!id) return;
    try {
      const oid = await openOrderForQuotation({
        id, customer: q.client.name || q.client.company || "", phone: q.client.phone || "",
        title: q.lines[0]?.description || "", price: Math.round(totals.grand),
        products: q.lines.map((l) => l.description).filter(Boolean),
        due: q.deliveryDate || null,
      });
      goNav(`/orders/${oid}`);
    } catch { toast.error(bn ? "খাতা খোলা গেল না" : "Could not open ledger"); }
  };

  const handleWhatsApp = () => {
    if (q.lines.length === 0) {
      toast.error(bn ? "অন্তত একটি লাইন দরকার" : "Add at least one line");
      return;
    }
    const url = buildWhatsAppShareUrl(q);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleDownload = async () => {
    try {
      const doc = await buildQuotationPDF(q);
      doc.save(qName.fileName);
      // Downloading the PDF confirms the quotation → save it as Final.
      await handleSave("final", true);
      toast.success(
        bn ? "PDF ডাউনলোড — ফাইনাল হিসেবে সেভ হয়েছে" : "PDF downloaded — saved as Final",
      );
    } catch (e) {
      console.error(e);
      toast.error(bn ? "PDF তৈরি ব্যর্থ" : "PDF generation failed");
    }
  };


  return (
    <div className={cn("container py-6 md:py-10 max-w-[1200px]", bn && "font-bn")}>
      {/* Branded header */}
      <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-lg bg-gradient-to-br from-primary to-primary/70 text-primary-foreground shadow-sm">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-xl md:text-2xl font-bold tracking-tight leading-tight">
              {bn ? "বিল / ক্যাশ মেমো" : "Bill / Cash memo"}
            </h1>
            <p className="text-[11px] md:text-xs text-muted-foreground">
              {BRAND_NAME} · {BRAND_PHONE}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {savedId && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold",
                savedStage === "final"
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                  : "bg-amber-500/15 text-amber-700 dark:text-amber-400",
              )}
            >
              <Save className="h-3 w-3" />{" "}
              {savedStage === "final"
                ? bn ? "ফাইনাল" : "Final"
                : bn ? "ড্রাফট" : "Draft"}
            </span>
          )}
          {!readOnly && <button
            onClick={newDraft}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition"
          >
            <RefreshCw className="h-3.5 w-3.5" /> {bn ? "নতুন" : "New"}
          </button>}
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_340px] gap-5 [&>*]:min-w-0">
        <div className="space-y-4 min-w-0">
          {/* Meta */}
          <Section title={bn ? "কোটেশন তথ্য" : "Quotation Info"}>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 [&>*]:min-w-0">
              <Field label={bn ? "নং" : "Number"}>
                <input
                  className={inputCls}
                  value={q.number}
                  onChange={(e) => setQ((p) => ({ ...p, number: e.target.value }))}
                />
              </Field>
              <Field label={bn ? "তারিখ" : "Date"}>
                <input
                  type="date"
                  className={inputCls}
                  value={q.date.slice(0, 10)}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (!v) return;
                    const d = new Date(v);
                    if (Number.isNaN(d.getTime())) return;
                    setQ((p) => ({ ...p, date: d.toISOString() }));
                  }}
                />
              </Field>
              <Field label={bn ? "মেয়াদ (দিন)" : "Validity (days)"}>
                <NumField  className={inputCls}
                  value={q.validityDays}
                  onChange={(v) =>
                    setQ((p) => ({ ...p, validityDays: v }))
                  }
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2">
              <Field label={bn ? "ডেলিভারি সময় (দিন)" : "Delivery time (days)"}>
                <NumField className={inputCls}
                  value={q.deliveryDays ?? 0}
                  onChange={(v) => setQ((p) => {
                    const d = new Date(p.date); d.setDate(d.getDate() + (v || 0));
                    return { ...p, deliveryDays: v, deliveryDate: v ? d.toISOString().slice(0, 10) : "" };
                  })}
                />
              </Field>
              <Field label={bn ? "ডেলিভারির তারিখ" : "Delivery date"}>
                <input type="date" className={inputCls} value={q.deliveryDate ?? ""}
                  onChange={(e) => setQ((p) => ({ ...p, deliveryDate: e.target.value }))} />
              </Field>
            </div>
          </Section>

          {/* From */}
          <Section title={bn ? "প্রেস (From)" : "Press (From)"}>
            <div className="grid grid-cols-2 gap-2">
              <Field label={bn ? "নাম" : "Name"}>
                <input
                  className={inputCls}
                  value={q.from.name}
                  onChange={(e) => updateFrom("name", e.target.value)}
                />
              </Field>
              <Field label={bn ? "ফোন" : "Phone"}>
                <input
                  className={inputCls}
                  value={q.from.phone}
                  onChange={(e) => updateFrom("phone", e.target.value)}
                />
              </Field>
              <Field label={bn ? "ইমেইল" : "Email"}>
                <input
                  className={inputCls}
                  value={q.from.email}
                  onChange={(e) => updateFrom("email", e.target.value)}
                />
              </Field>
              <Field label={bn ? "ঠিকানা" : "Address"}>
                <input
                  className={inputCls}
                  value={q.from.address}
                  onChange={(e) => updateFrom("address", e.target.value)}
                />
              </Field>
              <div className="col-span-2">
                <Field label={bn ? "ট্রেড লাইসেন্স" : "Trade License"}>
                  <input
                    className={inputCls}
                    value={q.from.tradeLicense ?? ""}
                    placeholder={BRAND_TRADE_LICENSE}
                    onChange={(e) => updateFrom("tradeLicense", e.target.value)}
                  />
                </Field>
              </div>
            </div>
            <div className="mt-3 flex items-end gap-3 flex-wrap">
              <Field label={bn ? "লোগো (optional)" : "Logo (optional)"}>
                <input
                  type="file"
                  accept="image/*"
                  onChange={onLogoUpload}
                  className="w-full max-w-full text-xs"
                />
              </Field>
              <div className="flex items-center gap-2">
                <img
                  src={q.logoDataUrl || brandLogo}
                  alt="PressForma logo"
                  className="h-12 w-12 object-contain rounded border border-border bg-white"
                />
                {q.logoDataUrl ? (
                  <button
                    onClick={() => setQ((p) => ({ ...p, logoDataUrl: undefined }))}
                    className="text-xs text-muted-foreground hover:text-destructive"
                  >
                    {bn ? "মুছো" : "Remove"}
                  </button>
                ) : (
                  <span className="text-[11px] text-muted-foreground">
                    {bn ? "ডিফল্ট লোগো" : "Default logo"}
                  </span>
                )}
              </div>
            </div>
          </Section>

          {/* Client */}
          <Section
            title={bn ? "ক্লায়েন্ট (To)" : "Client (To)"}
            action={
              <button
                onClick={() => setAiOpen(true)}
                className="inline-flex items-center gap-1 rounded-md bg-destructive px-2 py-1 text-[11px] font-semibold text-destructive-foreground hover:bg-destructive/90 transition"
              >
                <Sparkles className="h-3 w-3" /> {bn ? "এআই অ্যাসিস্ট" : "AI Assist"}
              </button>
            }
          >
            <div className="grid grid-cols-2 gap-2">
              <Field label={bn ? "নাম" : "Contact Name"}>
                <input
                  className={inputCls}
                  value={q.client.name}
                  onChange={(e) => updateClient("name", e.target.value)}
                />
              </Field>
              <Field label={bn ? "কোম্পানি" : "Company"}>
                <input
                  className={inputCls}
                  value={q.client.company}
                  onChange={(e) => updateClient("company", e.target.value)}
                />
              </Field>
              <Field label={bn ? "ফোন" : "Phone"}>
                <input
                  className={inputCls}
                  value={q.client.phone}
                  onChange={(e) => updateClient("phone", e.target.value)}
                />
              </Field>
              <Field label={bn ? "আরেকটা ফোন (থাকলে)" : "Another phone (optional)"}>
                <input
                  className={inputCls}
                  value={q.client.phone2 ?? ""}
                  onChange={(e) => updateClient("phone2", e.target.value)}
                />
              </Field>
              <Field label={bn ? "ইমেইল" : "Email"}>
                <input
                  className={inputCls}
                  value={q.client.email}
                  onChange={(e) => updateClient("email", e.target.value)}
                />
              </Field>
              <div className="col-span-2">
                <Field label={bn ? "ঠিকানা" : "Address"}>
                  <input
                    className={inputCls}
                    value={q.client.address}
                    onChange={(e) => updateClient("address", e.target.value)}
                  />
                </Field>
              </div>
            </div>
          </Section>

          {/* Lines */}
          <Section
            title={bn ? "লাইন আইটেম" : "Line Items"}
            action={
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setAiLinesOpen(true)}
                  className="inline-flex items-center gap-1 rounded-md bg-destructive px-2 py-1 text-[11px] font-semibold text-destructive-foreground hover:bg-destructive/90 transition"
                >
                  <Sparkles className="h-3 w-3" /> {bn ? "এআই অ্যাসিস্ট" : "AI Assist"}
                </button>
                <button
                  onClick={addLine}
                  className="inline-flex items-center gap-1 rounded-md bg-success px-2 py-1 text-[11px] font-semibold text-primary-foreground hover:bg-success/90 transition"
                >
                  <Plus className="h-3 w-3" /> {bn ? "যোগ" : "Add"}
                </button>
              </div>
            }

          >
            <div className="space-y-2">
              {q.lines.map((line, idx) => {
                const invalidQty = line.qty < 0;
                const invalidRate = line.unitPrice < 0;
                return (
                  <div
                    key={line.id}
                    className="rounded-lg border border-border bg-background/40 p-3"
                  >
                    <div className="flex items-start gap-2">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-muted text-xs font-mono text-muted-foreground">
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0 space-y-2">
                        <Field label={bn ? "বিবরণ" : "Description"}>
                          <textarea aria-label={bn ? "বিবরণ" : "Description"} rows={3} className={cn(inputCls, "min-h-24 resize-y")} placeholder={bn ? "কাজের বিবরণ" : "Item description"} value={line.description} onChange={(e) => updateLine(line.id, { description: e.target.value })} />
                        </Field>
                        <input aria-label={bn ? "ওজন / জিএসএম (ঐচ্ছিক)" : "Weight / GSM (optional)"} className="h-8 w-full max-w-48 rounded-md border border-dashed border-border bg-background px-2 text-xs text-muted-foreground outline-none focus:border-primary" placeholder={bn ? "ওজন/জিএসএম (ঐচ্ছিক) যেমন 80gsm" : "Weight/GSM (optional)"} value={line.weight ?? ""} onChange={(e) => updateLine(line.id, { weight: e.target.value })} />
                        <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-end gap-1.5">
                          <label className="block min-w-0"><span className="text-[11px] text-muted-foreground">{bn ? "পরিমাণ" : "Qty"}</span>
<NumField  className={cn(inputCls, invalidQty && "border-destructive")}
                          aria-label={bn ? "পরিমাণ" : "Quantity"}
                          placeholder={bn ? "পরিমাণ" : "Quantity"}
                          value={line.qty}
                          onChange={(v) =>
                            updateLine(line.id, typeof line.total === "number" ? { qty: v, unitPrice: v > 0 ? r2(line.total / v) : 0 } : { qty: v })
                          }
                        /></label>
                          <span className="pb-2.5 text-lg font-bold text-muted-foreground">×</span>
                          <label className="block min-w-0"><span className="text-[11px] text-muted-foreground">{bn ? "দর" : "Rate"}</span>
<NumField  step="any"
                          className={cn(inputCls, invalidRate && "border-destructive")}
                          aria-label={bn ? "দর" : "Rate"}
                          placeholder={bn ? "দর" : "Rate"}
                          value={line.unitPrice}
                          onChange={(v) =>
                            updateLine(line.id, { unitPrice: v, total: undefined })
                          }
                        /></label>
                          <span className="pb-2.5 text-lg font-bold text-muted-foreground">=</span>
                          <label className="block min-w-0"><span className="text-[11px] text-muted-foreground">{bn ? "মোট" : "Total"}</span>
<NumField step="any"
                          className={inputCls}
                          aria-label={bn ? "মোট ৳" : "Total ৳"}
                          placeholder={bn ? "মোট ৳" : "Total ৳"}
                          value={r2(lineAmount(line))}
                          onChange={(v) =>
                            updateLine(line.id, { total: v, unitPrice: line.qty > 0 ? r2(v / line.qty) : 0 })
                          }
                        /></label>
                        </div>
                      </div>
                      <button
                        onClick={() => removeLine(line.id)}
                        className="grid h-7 w-7 place-items-center rounded-md border border-border text-muted-foreground hover:text-destructive hover:border-destructive/40 transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <label className="flex items-center gap-1.5 text-muted-foreground">
                        <input type="checkbox" checked={!!line.hideQtyRate} onChange={(e) => updateLine(line.id, { hideQtyRate: e.target.checked })} className="h-4 w-4 accent-[hsl(var(--primary))]" />
                        {bn ? "PDF-এ Qty আর Rate দেখাবে না, শুধু মোট" : "PDF: hide Qty & Rate, show total only"}
                      </label>
                      <span className="font-mono text-muted-foreground">{bn ? "প্রতি পিস" : "Per piece"} {formatBDT(line.qty > 0 ? r2(lineAmount(line) / line.qty) : 0)} · = {formatBDT(Math.max(0, lineAmount(line)))}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Section>

          <Section title={bn ? "ভ্যাট" : "VAT"}>
            <Field label={`VAT: ${q.vatPct}%`}>
              <input
                type="range"
                min={0}
                max={20}
                step={0.5}
                value={q.vatPct}
                onChange={(e) => setQ((p) => ({ ...p, vatPct: +e.target.value }))}
                className="w-full"
              />
            </Field>
          </Section>

          <Section title={bn ? "পেমেন্ট (অগ্রিম/বাকি)" : "Payment (Paid/Due)"}>
            <div className="space-y-3">
              <Field label={bn ? "অগ্রিম পেয়েছি (৳) — না পেলে খালি রাখুন" : "Paid in advance (৳) — leave empty if none"}>
                <NumField
                  step="0.01"
                  className={inputCls}
                  value={q.paidAmount ?? 0}
                  onChange={(v) => setQ((p) => ({ ...p, paidAmount: v }))}
                />
              </Field>
              <p className="text-sm font-semibold text-red-600">
                {bn ? "বাকি" : "Due"}:{" "}
                {formatBDT(
                  Math.max(0, totals.grand - Math.max(0, q.paidAmount ?? 0)),
                )}
              </p>
            </div>
          </Section>



          <Section title={bn ? "শর্তাবলি (PDF-এ যাবে)" : "Terms & Conditions"}>
            <TermsEditor
              terms={q.terms ?? []}
              onChange={(terms: QuotationTerm[]) => setQ((p) => ({ ...p, terms }))}
              bn={bn}
            />
          </Section>

          <Section title={bn ? "স্বাক্ষর" : "Signature"}>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={!!q.showSignature}
                onChange={(e) =>
                  setQ((p) => ({ ...p, showSignature: e.target.checked }))
                }
                className="h-4 w-4 accent-[hsl(var(--primary))]"
              />
              <span className="text-sm">
                {bn
                  ? "এই কোটেশনে অথরাইজড সিগনেচার যুক্ত করো"
                  : "Add authorized signature to this quotation"}
              </span>
            </label>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              {bn
                ? "চেক না করলে বা সইয়ের ছবি না দিলে PDF-এ শুধু খালি সিগনেচার লাইন থাকবে।"
                : "When off, or with no signature image, the PDF shows only a blank signature line."}
            </p>
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <Field label={bn ? "সইয়ের ছবি দিন" : "Signature image"}>
                <input type="file" accept="image/*" onChange={onSigUpload} className="w-full max-w-full text-xs" />
              </Field>
              {q.signatureDataUrl ? (
                <div className="flex items-center gap-2">
                  <img src={q.signatureDataUrl} alt="signature" className="h-12 w-28 rounded border border-border bg-white object-contain" />
                  <button onClick={removeSig} className="text-xs text-muted-foreground hover:text-destructive">{bn ? "মুছুন" : "Remove"}</button>
                </div>
              ) : (
                <span className="text-[11px] text-muted-foreground">{bn ? "এখনো সই দেওয়া হয়নি" : "No signature yet"}</span>
              )}
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">{bn ? "একবার দিলে আপনার অ্যাকাউন্টে এই ডিভাইসে মনে থাকবে।" : "Remembered for your account on this device."}</p>
          </Section>

        </div>

        {/* Summary + Actions */}
        <div className="rounded-xl border border-border bg-surface/60 p-5 self-start lg:sticky lg:top-20">
          <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
            {bn ? "মোট" : "Grand Total"}
          </p>
          <p className="font-display text-3xl md:text-4xl font-bold tracking-tight text-primary mt-1">
            {formatBDT(totals.grand)}
          </p>
          <div className="mt-4 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-mono tabular-nums">
                {formatBDT(totals.subtotal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">VAT ({q.vatPct}%)</span>
              <span className="font-mono tabular-nums">{formatBDT(totals.vat)}</span>
            </div>
            <div className="flex justify-between border-t border-border/60 pt-1.5 mt-1.5 font-semibold">
              <span>Total</span>
              <span className="font-mono tabular-nums">{formatBDT(totals.grand)}</span>
            </div>
            {(q.paidAmount ?? 0) > 0 && (
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-medium">
                <span>Paid (অগ্রিম)</span>
                <span className="font-mono tabular-nums">
                  − {formatBDT(Math.max(0, q.paidAmount ?? 0))}
                </span>
              </div>
            )}
            <div className="flex justify-between text-red-600 font-semibold">
              <span>Due (বাকি)</span>
              <span className="font-mono tabular-nums">
                {formatBDT(Math.max(0, totals.grand - Math.max(0, q.paidAmount ?? 0)))}
              </span>
            </div>
          </div>
          <p className="mt-4 mb-3 text-[10px] text-muted-foreground inline-flex items-center gap-1">
            <Upload className="h-3 w-3" />{" "}
            {bn ? "অটো-সেভড লোকালি" : "Auto-saved locally"}
          </p>
          <div className="mb-2 flex">{qName.field}</div>
          {readOnly ? (
            <button type="button" data-ro-ok onClick={handleDownload} className="w-full rounded-lg bg-primary px-3 py-3 text-sm font-bold text-primary-foreground">
              {bn ? "PDF ডাউনলোড" : "Download PDF"}
            </button>
          ) : <>
          <QuotationActions
            onSaveDraft={() => handleSave("draft")}
            onSaveFinal={() => handleSave("final")}
            onWhatsApp={handleWhatsApp}
            onDownloadPdf={handleDownload}
            isUpdate={!!savedId}
            bn={bn}
            disabled={q.lines.length === 0}
          />
          <button
            type="button"
            onClick={makeOrder}
            className="mt-2 w-full rounded-lg border-2 border-primary px-3 py-2 text-sm font-semibold text-primary hover:bg-primary/10"
          >
            {bn ? "অর্ডারের খাতায় পাঠান — কত টাকা পেলাম/দিলাম" : "Send to order book — money received/paid"}
          </button>
          </>}
        </div>
      </div>

      <AiAssistDialog
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        bn={bn}
        onApply={(patch) =>
          setQ((p) => ({ ...p, client: { ...p.client, ...patch } }))
        }
      />

      <AiLinesDialog
        open={aiLinesOpen}
        onClose={() => setAiLinesOpen(false)}
        bn={bn}
        onApply={(items, mode) =>
          setQ((p) => {
            const fresh = items.map((it) => ({
              id: crypto.randomUUID(),
              description: it.description,
              qty: it.qty,
              unitPrice: it.unitPrice,
            }));
            if (mode === "replace") return { ...p, lines: fresh };
            const keep = p.lines.filter(
              (l) => l.description.trim() || l.unitPrice > 0,
            );
            return { ...p, lines: [...keep, ...fresh] };
          })
        }
      />

    </div>
  );
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface/60 p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          {title}
        </p>
        {action}
      </div>
      {children}
    </div>
  );
}
