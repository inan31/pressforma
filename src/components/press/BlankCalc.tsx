import { usePdfName, joinName, todayTag } from "@/lib/pdfName";
// Blank cost pad — free-form lines (qty × rate), preset buttons, totals, PDF.

import { useEffect, useMemo, useState } from "react";
import { Plus, X, ChevronUp, ChevronDown, Download, Trash2, Save } from "lucide-react";
import { toast } from "sonner";
import { taka } from "@/lib/press/engine";
import {
  PRESETS, blankLine, newSheet, lineProduct, sheetTotals, num,
  loadBlank, saveBlank,
  type BlankSheet, type BlankLine,
} from "@/lib/press/blank";

const inputCls =
  "w-full rounded-md border border-border bg-background px-2.5 py-2 text-sm outline-none focus:border-primary";

function NumInput({ value, onChange, className, placeholder }: {
  value: string; onChange: (v: string) => void; className?: string; placeholder?: string;
}) {
  return (
    <input
      type="text" inputMode="decimal" placeholder={placeholder}
      className={className ?? inputCls}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))}
      onFocus={(e) => e.currentTarget.select()}
    />
  );
}

export default function BlankCalc({ bn, rough = false, sheets: controlled, onSheetsChange, onSave }: { bn: boolean; rough?: boolean; sheets?: BlankSheet[]; onSheetsChange?: (sheets: BlankSheet[]) => void; onSave?: (stage: "draft" | "final", sheets: BlankSheet[]) => Promise<unknown> }) {
  const [saving, setSaving] = useState(false);
  const runSave = async (stage: "draft" | "final") => { if (!onSave) return; setSaving(true); try { await onSave(stage, sheets); } finally { setSaving(false); } };
  const [localSheets, setLocalSheets] = useState<BlankSheet[]>(
    () => loadBlank() ?? [newSheet(bn ? "হিসাব 1" : "Sheet 1")]
  );
  const sheets = controlled ?? localSheets;
  const setSheets = (update: BlankSheet[] | ((previous: BlankSheet[]) => BlankSheet[])) => {
    const next = typeof update === "function" ? update(sheets) : update;
    if (onSheetsChange) onSheetsChange(next); else setLocalSheets(next);
  };
  const [activeId, setActiveId] = useState<string>(() => sheets[0].id);

  useEffect(() => { if (!onSheetsChange) saveBlank(sheets); }, [sheets, onSheetsChange]);
  useEffect(() => {
    if (!sheets.some((s) => s.id === activeId)) setActiveId(sheets[0]?.id ?? "");
  }, [sheets, activeId]);

  const idx = Math.max(0, sheets.findIndex((s) => s.id === activeId));
  const sheet = sheets[idx];
  const blankName = usePdfName(joinName("Hisab", sheets.length > 1 ? "" : sheet?.name, todayTag()), bn);

  const totals = useMemo(() => sheetTotals(sheet), [sheet]);
  const grand = useMemo(
    () => sheets.reduce((a, s) => a + sheetTotals(s).total, 0),
    [sheets]
  );

  const upd = (patch: Partial<BlankSheet>) =>
    setSheets((ss) => ss.map((s) => (s.id === sheet.id ? { ...s, ...patch } : s)));

  const updLine = (id: string, patch: Partial<BlankLine>) =>
    upd({ lines: sheet.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)) });

  const addLine = (label = "") => upd({ lines: [...sheet.lines, blankLine(label)] });

  const move = (id: string, dir: -1 | 1) => {
    const i = sheet.lines.findIndex((l) => l.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= sheet.lines.length) return;
    const ls = [...sheet.lines];
    [ls[i], ls[j]] = [ls[j], ls[i]];
    upd({ lines: ls });
  };

  function addSheet() {
    const s = newSheet(bn ? `হিসাব ${sheets.length + 1}` : `Sheet ${sheets.length + 1}`);
    setSheets((ss) => [...ss, s]);
    setActiveId(s.id);
  }

  function removeSheet(id: string) {
    if (sheets.length <= 1) {
      toast.info(bn ? "অন্তত একটি হিসাব থাকতে হবে" : "At least one sheet is required");
      return;
    }
    setSheets((ss) => ss.filter((s) => s.id !== id));
  }

  function clearSheet() {
    if (!window.confirm(bn ? "এই হিসাবের সব লাইন মুছে যাবে?" : "Clear all lines in this sheet?")) return;
    upd({ lines: [blankLine()], markupPct: "", extraPct: "", pieces: "" });
  }

  async function downloadPdf() {
    try {
      const { buildBlankPDF } = await import("@/lib/press/blankPdf");
      const doc = await buildBlankPDF({
        bn,
        title: sheets.length > 1 ? (bn ? "হিসাব" : "Cost pad") : (sheet.name || (bn ? "হিসাব" : "Cost pad")),
        sheets,
      });
      doc.save(blankName.fileName);
      toast.success(bn ? "PDF ডাউনলোড হয়েছে" : "PDF downloaded");
    } catch {
      toast.error(bn ? "PDF তৈরি করা গেল না" : "Could not build the PDF");
    }
  }

  return (
    <div className={`${rough ? "space-y-4" : "space-y-12"} ${rough ? "[&_section]:border-2 [&_section]:border-rough/70 [&_input]:border-2 [&_input]:border-rough/60" : ""}`}>
      {/* sheet tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {sheets.map((s) => {
          const active = s.id === sheet.id;
          return (
            <div key={s.id}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                active ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted"
              }`}>
              <button onClick={() => setActiveId(s.id)} className="text-left leading-tight">
                <span className="font-semibold">{s.name || (bn ? "হিসাব" : "Sheet")}</span>
                <span className="ml-1.5 tabular-nums opacity-80">{taka(sheetTotals(s).total)}</span>
              </button>
              {sheets.length > 1 && (
                <button onClick={() => removeSheet(s.id)}
                  className="grid h-5 w-5 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-destructive">
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })}
        <button onClick={addSheet}
          className="inline-flex items-center gap-1 rounded-lg border border-dashed border-border px-2.5 py-1.5 text-xs hover:bg-muted">
          <Plus className="h-3.5 w-3.5" /> {bn ? "নতুন হিসাব" : "New sheet"}
        </button>
      </div>

      <section className="rounded-xl border border-border bg-surface/60 p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            className={`${inputCls} max-w-xs`}
            value={sheet.name}
            onChange={(e) => upd({ name: e.target.value })}
            placeholder={bn ? "হিসাবের নাম" : "Sheet name"}
          />
          <button onClick={clearSheet}
            className="ml-auto inline-flex items-center gap-1 rounded-md border border-border px-2 py-1.5 text-[11px] text-muted-foreground hover:bg-muted hover:text-destructive">
            <Trash2 className="h-3.5 w-3.5" /> {bn ? "সব মুছুন" : "Clear"}
          </button>
        </div>

        {/* presets */}
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button key={p.en} onClick={() => addLine(bn ? p.bn : p.en)}
              className="rounded-md border border-border px-2 py-1 text-[11px] hover:bg-muted">
              + {bn ? p.bn : p.en}
            </button>
          ))}
        </div>

        {/* header (desktop) */}
        <div className="hidden sm:grid grid-cols-[1fr,72px,72px,72px,72px,110px,64px] gap-2 px-1 text-[10px] uppercase tracking-wide text-muted-foreground">
          <span>{bn ? "বিবরণ" : "Description"}</span>
          <span className="col-span-4 text-center">1 × 2 × 3 × 4 =</span>
          <span className="text-right">{bn ? "টাকা" : "Amount"}</span>
          <span />
        </div>

        <div className="space-y-2">
          {sheet.lines.map((l, li) => {
            const tone = ["border-l-primary bg-primary/5", "border-l-accent bg-accent/10", "border-l-success bg-success/5", "border-l-warning bg-warning/10"][li % 4];
            const boxCls =
              "rounded-md border border-border bg-background px-2 py-1.5 text-sm text-right outline-none focus:border-primary";
            const manual = (l.amount ?? "").trim() !== "";
            return (
            <div key={l.id}
              className={`relative grid grid-cols-2 sm:grid-cols-[1fr,72px,72px,72px,72px,110px,64px] gap-2 items-center rounded-lg border border-border/70 border-l-4 p-2 ${tone}`}>
              <span className="col-span-2 sm:hidden text-xs font-bold text-muted-foreground">#{li + 1}</span>
              <input
                className="col-span-2 sm:col-span-1 rounded-md border border-border bg-background px-2 py-1.5 text-sm outline-none focus:border-primary"
                value={l.label}
                onChange={(e) => updLine(l.id, { label: e.target.value })}
                placeholder={bn ? "বিবরণ (যেমন: কাগজ 23×36)" : "Description (e.g. paper 23x36)"}
              />
              <div className="col-span-2 sm:col-span-4 flex items-center gap-1">
                <NumInput value={l.a} onChange={(v) => updLine(l.id, { a: v })} className={`${boxCls} min-w-0 flex-1`} />
                <span className="font-bold text-muted-foreground">×</span>
                <NumInput value={l.b} onChange={(v) => updLine(l.id, { b: v })} className={`${boxCls} min-w-0 flex-1`} />
                <span className="font-bold text-muted-foreground">×</span>
                <NumInput value={l.c} onChange={(v) => updLine(l.id, { c: v })} className={`${boxCls} min-w-0 flex-1`} />
                <span className="font-bold text-muted-foreground">×</span>
                <NumInput value={l.d} onChange={(v) => updLine(l.id, { d: v })} className={`${boxCls} min-w-0 flex-1`} />
                <span className="font-bold text-muted-foreground">=</span>
              </div>
              <NumInput
                value={l.amount}
                onChange={(v) => updLine(l.id, { amount: v })}
                placeholder={lineProduct(l) ? String(lineProduct(l)) : (bn ? "টাকা" : "Amount")}
                className={`rounded-md border px-2 py-1.5 text-sm text-right font-bold tabular-nums outline-none focus:border-primary ${
                  manual ? "border-primary bg-primary/5 text-primary" : "border-border bg-background"
                }`}
              />
              <div className="flex items-center justify-end gap-0.5">
                <button onClick={() => move(l.id, -1)}
                  className="grid h-6 w-6 place-items-center rounded text-muted-foreground hover:bg-muted">
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => move(l.id, 1)}
                  className="grid h-6 w-6 place-items-center rounded text-muted-foreground hover:bg-muted">
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => upd({ lines: sheet.lines.filter((x) => x.id !== l.id) })}
                  className="grid h-6 w-6 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-destructive">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            );
          })}
        </div>

        <button onClick={() => addLine()}
          className="inline-flex items-center gap-1 rounded-md border border-dashed border-border px-2.5 py-1.5 text-xs hover:bg-muted">
          <Plus className="h-3.5 w-3.5" /> {bn ? "খালি লাইন" : "Blank line"}
        </button>

        <p className="text-[10px] text-muted-foreground">
          {bn
            ? "চারটি ঘরে যা লিখবেন সব গুণ হয়ে টাকার ঘরে বসবে (ফাঁকা ঘর বাদ)। টাকার ঘরে নিজে কিছু লিখলে সেটাই চূড়ান্ত; মুছে দিলে আবার গুণফল ফিরে আসবে।"
            : "The four boxes are multiplied together into the amount (empty boxes are ignored). Type in the amount box to override it; clear it to go back to the product."}
        </p>
      </section>

      {/* totals */}
      <section className="rounded-xl border border-border bg-surface/60 p-4 space-y-2">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="block text-[11px] font-medium text-muted-foreground mb-1">
              {bn ? "লাভ / মার্কআপ (%)" : "Markup (%)"}
            </span>
            <NumInput value={sheet.markupPct} onChange={(v) => upd({ markupPct: v })} />
          </label>
          <label className="block">
            <span className="block text-[11px] font-medium text-muted-foreground mb-1">{bn ? "ভ্যাট / বাড়তি % (লাভের পরে)" : "VAT / extra % (after profit)"}</span>
            <NumInput value={sheet.extraPct ?? ""} onChange={(v) => upd({ extraPct: v })} />
          </label>
          <label className="block">
            <span className="block text-[11px] font-medium text-muted-foreground mb-1">
              {bn ? "পিস / কপি সংখ্যা (ঐচ্ছিক)" : "Pieces / copies (optional)"}
            </span>
            <NumInput value={sheet.pieces} onChange={(v) => upd({ pieces: v })} placeholder={bn ? "যেমন 1000" : "e.g. 1000"} />
          </label>
        </div>

        <div className="rounded-lg bg-muted/50 p-3 space-y-1.5">
          <Row l={bn ? "সাবটোটাল" : "Subtotal"} v={taka(totals.subtotal)} />
          {totals.markupAmount > 0 && (
            <Row l={`${bn ? "লাভ" : "Markup"} ${num(sheet.markupPct)}%`} v={taka(totals.markupAmount)} />
          )}
          {totals.extraAmount !== 0 && <Row l={`${bn ? "ভ্যাট / বাড়তি" : "VAT / extra"} ${num(sheet.extraPct ?? "")}%`} v={taka(totals.extraAmount)} />}
          <div className="flex items-center justify-between border-t border-border pt-1.5">
            <span className="text-sm font-bold">{bn ? "এই হিসাবের মোট" : "Sheet total"}</span>
            <span className="text-lg font-extrabold text-primary tabular-nums">{taka(totals.total)}</span>
          </div>
          {totals.perPiece !== null && (
            <Row l={bn ? "প্রতি পিস" : "Per piece"} v={taka(totals.perPiece)} />
          )}
        </div>

        {sheets.length > 1 && (
          <div className="flex items-center justify-between rounded-lg border border-primary/30 bg-primary/5 px-3 py-2">
            <span className="text-sm font-bold">{bn ? "সব হিসাবের সর্বমোট" : "All sheets — grand total"}</span>
            <span className="text-lg font-extrabold text-primary tabular-nums">{taka(grand)}</span>
          </div>
        )}

        {onSave && !rough && (
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <button type="button" disabled={saving} onClick={() => void runSave("draft")}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-semibold hover:bg-muted disabled:opacity-60">
              <Save className="h-4 w-4" />{bn ? "সেভ (ড্রাফট)" : "Save (draft)"}
            </button>
            <button type="button" disabled={saving} onClick={() => void runSave("final")}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-success/40 bg-success/10 px-4 py-2.5 text-sm font-semibold text-success hover:bg-success/20 disabled:opacity-60">
              <Save className="h-4 w-4" />{bn ? "সেভ (ফাইনাল)" : "Save (final)"}
            </button>
          </div>
        )}
        <div className="mt-2 flex">{blankName.field}</div>
        {(
          <button type="button" onClick={downloadPdf}
          className="mt-1 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">
          <Download className="h-4 w-4" />
          {bn ? "PDF ডাউনলোড" : "Download PDF"}
        </button>)}
      </section>
    </div>
  );
}

function Row({ l, v }: { l: string; v: string }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-muted-foreground">{l}</span>
      <span className="font-semibold tabular-nums">{v}</span>
    </div>
  );
}
