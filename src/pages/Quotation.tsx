import { useEffect, useMemo, useState } from "react";
import { FileText, RefreshCw, Download, Plus, Trash2, Save, Upload } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  buildQuotationPDF,
  newQuotationNumber,
  quotationTotals,
  type QuotationData,
  type QuotationLine,
} from "@/lib/quotation";
import { formatBDT } from "@/lib/cost";

const inputCls = "w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition";

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
    <div className="mt-1">{children}</div>
  </label>
);

const DRAFT_KEY = "pf.quotation.draft";

const defaultData = (): QuotationData => ({
  number: newQuotationNumber(),
  date: new Date().toISOString(),
  validityDays: 7,
  client: { name: "", company: "", phone: "", email: "", address: "" },
  from: {
    name: "Sun Printing & Packaging",
    phone: "+8801349241386",
    email: "",
    address: "Mirpur Road, Dhaka",
  },
  lines: [
    { id: crypto.randomUUID(), description: "Visiting Card — 4/0 Art Card 300gsm", qty: 1000, unitPrice: 2.5 },
  ],
  vatPct: 7.5,
  notes: "50% advance payment required. Final delivery within 5 working days from artwork approval.",
});

export default function Quotation() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const [q, setQ] = useState<QuotationData>(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) return JSON.parse(raw) as QuotationData;
    } catch { /* ignore */ }
    return defaultData();
  });

  useEffect(() => {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(q)); } catch { /* ignore */ }
  }, [q]);

  const totals = useMemo(() => quotationTotals(q), [q]);

  const updateClient = <K extends keyof QuotationData["client"]>(k: K, v: string) =>
    setQ((p) => ({ ...p, client: { ...p.client, [k]: v } }));
  const updateFrom = <K extends keyof QuotationData["from"]>(k: K, v: string) =>
    setQ((p) => ({ ...p, from: { ...p.from, [k]: v } }));
  const updateLine = (id: string, patch: Partial<QuotationLine>) =>
    setQ((p) => ({ ...p, lines: p.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));
  const addLine = () =>
    setQ((p) => ({
      ...p,
      lines: [...p.lines, { id: crypto.randomUUID(), description: "", qty: 1, unitPrice: 0 }],
    }));
  const removeLine = (id: string) => setQ((p) => ({ ...p, lines: p.lines.filter((l) => l.id !== id) }));

  const importFromCost = () => {
    try {
      const raw = localStorage.getItem("pf.cost.last");
      if (!raw) return alert(bn ? "Cost calculator চালাও আগে।" : "Run Cost Calculator first.");
      const parsed = JSON.parse(raw) as { input: { quantity: number; colorsFront: number; colorsBack: number; paper: { gsm: number } }; result: { perPiece: number; total: number } };
      const desc = `Print job — ${parsed.input.colorsFront}+${parsed.input.colorsBack} colors, ${parsed.input.paper.gsm} gsm`;
      setQ((p) => ({
        ...p,
        lines: [
          ...p.lines,
          {
            id: crypto.randomUUID(),
            description: desc,
            qty: parsed.input.quantity,
            unitPrice: parsed.result.perPiece,
          },
        ],
      }));
    } catch {
      alert(bn ? "Import failed" : "Import failed");
    }
  };

  const newDraft = () => {
    if (confirm(bn ? "নতুন quotation শুরু করবে?" : "Start a new quotation?")) {
      setQ(defaultData());
    }
  };

  const onLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setQ((p) => ({ ...p, logoDataUrl: reader.result as string }));
    reader.readAsDataURL(f);
  };

  const download = () => {
    const doc = buildQuotationPDF(q);
    doc.save(`quotation-${q.number}.pdf`);
  };

  return (
    <div className={cn("container py-8 md:py-12", bn && "font-bn")}>
      <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
              {bn ? "কোটেশন জেনারেটর" : "Quotation Generator"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {bn ? "প্রফেশনাল PDF quotation — সরাসরি client কে পাঠাও।" : "Professional PDF quotations ready to send to your client."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={newDraft} className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition">
            <RefreshCw className="h-3.5 w-3.5" /> {bn ? "নতুন" : "New"}
          </button>
          <button onClick={importFromCost} className="inline-flex items-center gap-1.5 rounded-md border border-primary/40 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/10 transition">
            <Upload className="h-3.5 w-3.5" /> {bn ? "Cost থেকে import" : "Import from Cost"}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_360px] gap-6">
        <div className="space-y-4">
          {/* Meta */}
          <Section title={bn ? "কোটেশন তথ্য" : "Quotation Info"}>
            <div className="grid grid-cols-3 gap-2">
              <Field label={bn ? "নং" : "Number"}>
                <input className={inputCls} value={q.number} onChange={(e) => setQ((p) => ({ ...p, number: e.target.value }))} />
              </Field>
              <Field label={bn ? "তারিখ" : "Date"}>
                <input type="date" className={inputCls} value={q.date.slice(0, 10)} onChange={(e) => setQ((p) => ({ ...p, date: new Date(e.target.value).toISOString() }))} />
              </Field>
              <Field label={bn ? "মেয়াদ (দিন)" : "Validity (days)"}>
                <input type="number" className={inputCls} value={q.validityDays} onChange={(e) => setQ((p) => ({ ...p, validityDays: +e.target.value }))} />
              </Field>
            </div>
          </Section>

          {/* From */}
          <Section title={bn ? "প্রেস (From)" : "Press (From)"}>
            <div className="grid grid-cols-2 gap-2">
              <Field label={bn ? "নাম" : "Name"}>
                <input className={inputCls} value={q.from.name} onChange={(e) => updateFrom("name", e.target.value)} />
              </Field>
              <Field label={bn ? "ফোন" : "Phone"}>
                <input className={inputCls} value={q.from.phone} onChange={(e) => updateFrom("phone", e.target.value)} />
              </Field>
              <Field label={bn ? "ইমেইল" : "Email"}>
                <input className={inputCls} value={q.from.email} onChange={(e) => updateFrom("email", e.target.value)} />
              </Field>
              <Field label={bn ? "ঠিকানা" : "Address"}>
                <input className={inputCls} value={q.from.address} onChange={(e) => updateFrom("address", e.target.value)} />
              </Field>
            </div>
            <div className="mt-3">
              <Field label={bn ? "লোগো (optional)" : "Logo (optional)"}>
                <input type="file" accept="image/*" onChange={onLogoUpload} className="text-xs" />
              </Field>
              {q.logoDataUrl && (
                <div className="mt-2 flex items-center gap-2">
                  <img src={q.logoDataUrl} alt="logo" className="h-12 w-12 object-contain rounded border border-border" />
                  <button onClick={() => setQ((p) => ({ ...p, logoDataUrl: undefined }))} className="text-xs text-muted-foreground hover:text-destructive">
                    {bn ? "মুছো" : "Remove"}
                  </button>
                </div>
              )}
            </div>
          </Section>

          {/* Client */}
          <Section title={bn ? "ক্লায়েন্ট (To)" : "Client (To)"}>
            <div className="grid grid-cols-2 gap-2">
              <Field label={bn ? "নাম" : "Contact Name"}>
                <input className={inputCls} value={q.client.name} onChange={(e) => updateClient("name", e.target.value)} />
              </Field>
              <Field label={bn ? "কোম্পানি" : "Company"}>
                <input className={inputCls} value={q.client.company} onChange={(e) => updateClient("company", e.target.value)} />
              </Field>
              <Field label={bn ? "ফোন" : "Phone"}>
                <input className={inputCls} value={q.client.phone} onChange={(e) => updateClient("phone", e.target.value)} />
              </Field>
              <Field label={bn ? "ইমেইল" : "Email"}>
                <input className={inputCls} value={q.client.email} onChange={(e) => updateClient("email", e.target.value)} />
              </Field>
              <div className="col-span-2">
                <Field label={bn ? "ঠিকানা" : "Address"}>
                  <input className={inputCls} value={q.client.address} onChange={(e) => updateClient("address", e.target.value)} />
                </Field>
              </div>
            </div>
          </Section>

          {/* Lines */}
          <Section
            title={bn ? "লাইন আইটেম" : "Line Items"}
            action={
              <button onClick={addLine} className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-[11px] font-medium text-primary hover:bg-primary/20 transition">
                <Plus className="h-3 w-3" /> {bn ? "যোগ" : "Add"}
              </button>
            }
          >
            <div className="space-y-2">
              {q.lines.map((line, idx) => (
                <div key={line.id} className="rounded-lg border border-border bg-background/40 p-3">
                  <div className="flex items-start gap-2">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-muted text-xs font-mono text-muted-foreground">{idx + 1}</span>
                    <div className="flex-1 grid grid-cols-[1fr_80px_100px] gap-2">
                      <input
                        className={inputCls}
                        placeholder={bn ? "বিবরণ" : "Description"}
                        value={line.description}
                        onChange={(e) => updateLine(line.id, { description: e.target.value })}
                      />
                      <input
                        type="number"
                        className={inputCls}
                        placeholder="Qty"
                        value={line.qty}
                        onChange={(e) => updateLine(line.id, { qty: +e.target.value })}
                      />
                      <input
                        type="number"
                        step="0.01"
                        className={inputCls}
                        placeholder="Rate"
                        value={line.unitPrice}
                        onChange={(e) => updateLine(line.id, { unitPrice: +e.target.value })}
                      />
                    </div>
                    <button
                      onClick={() => removeLine(line.id)}
                      className="grid h-7 w-7 place-items-center rounded-md border border-border text-muted-foreground hover:text-destructive hover:border-destructive/40 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-2 text-right text-xs font-mono text-muted-foreground">
                    = {formatBDT(line.qty * line.unitPrice)}
                  </p>
                </div>
              ))}
            </div>
          </Section>

          <Section title={bn ? "নোটস ও শর্তাবলি" : "Notes & Terms"}>
            <textarea
              className={cn(inputCls, "min-h-[100px] resize-y")}
              value={q.notes}
              onChange={(e) => setQ((p) => ({ ...p, notes: e.target.value }))}
            />
            <div className="mt-2">
              <Field label={bn ? `VAT: ${q.vatPct}%` : `VAT: ${q.vatPct}%`}>
                <input type="range" min={0} max={20} step={0.5} value={q.vatPct} onChange={(e) => setQ((p) => ({ ...p, vatPct: +e.target.value }))} className="w-full" />
              </Field>
            </div>
          </Section>
        </div>

        {/* Summary + Download */}
        <div className="rounded-xl border border-border bg-surface/60 p-5 self-start lg:sticky lg:top-20">
          <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{bn ? "মোট" : "Grand Total"}</p>
          <p className="font-display text-3xl md:text-4xl font-bold tracking-tight text-primary mt-1">
            {formatBDT(totals.grand)}
          </p>
          <div className="mt-4 space-y-1.5 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="font-mono tabular-nums">{formatBDT(totals.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">VAT ({q.vatPct}%)</span><span className="font-mono tabular-nums">{formatBDT(totals.vat)}</span></div>
            <div className="flex justify-between border-t border-border/60 pt-1.5 mt-1.5 font-semibold"><span>Total</span><span className="font-mono tabular-nums">{formatBDT(totals.grand)}</span></div>
          </div>
          <p className="mt-4 text-[10px] text-muted-foreground flex items-center gap-1">
            <Save className="h-3 w-3" /> {bn ? "অটো-সেভড লোকালি" : "Auto-saved locally"}
          </p>
          <button onClick={download} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-95 transition">
            <Download className="h-4 w-4" />
            {bn ? "PDF ডাউনলোড" : "Download PDF"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-surface/60 p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">{title}</p>
        {action}
      </div>
      {children}
    </div>
  );
}
