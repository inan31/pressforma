import { useMemo, useState } from "react";
import { ChevronDown, Info } from "lucide-react";
import { ADVISOR_PRESETS, getAdvisorPreset } from "@/lib/advisor/productPresets";
import type { AdvisorInput } from "@/lib/advisor/types";
import { PAPER_LABEL, type PaperKey } from "@/lib/brain/rates";
import type { Colors, Sides } from "@/lib/brain/scenarios";

type Props = {
  value: AdvisorInput;
  onChange: (v: AdvisorInput) => void;
  onSubmit: () => void;
  bn: boolean;
};

const COLORS: Colors[] = ["1/0", "2/0", "4/0", "1/1", "2/2", "4/4"];
const PAPERS: PaperKey[] = [
  "offset-80", "art-100", "art-120",
  "art-card-230", "art-card-250", "art-card-300",
  "board-300", "board-350",
];

export default function AdvisorInput({ value, onChange, onSubmit, bn }: Props) {
  const preset = getAdvisorPreset(value.productId);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const variants = preset?.variants ?? [];
  const isFreeSize = preset?.freeSize;

  return (
    <div className="rounded-2xl border border-border bg-card p-5 md:p-6 space-y-5">
      {/* Product picker */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-wider text-muted-foreground mb-2">
          {bn ? "পণ্য নির্বাচন করুন" : "Pick product"}
        </label>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
          {ADVISOR_PRESETS.map((p) => {
            const active = p.id === value.productId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  const def = p.variants[0];
                  onChange({
                    ...value,
                    productId: p.id,
                    variantId: def?.id,
                    pieceWIn: p.freeSize ? def?.wIn : undefined,
                    pieceHIn: p.freeSize ? def?.hIn : undefined,
                    paper: p.paper,
                    colors: p.colors,
                    sides: p.sides,
                    qty: p.defaultQty,
                  });
                }}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 transition text-center ${
                  active
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-surface/60 hover:bg-muted/50"
                }`}
              >
                <span className="text-xl leading-none">{p.emoji}</span>
                <span className="text-[11px] font-medium leading-tight">
                  {bn ? p.nameBn : p.nameEn}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Variant (size) */}
      {!isFreeSize && variants.length > 1 && (
        <div>
          <label className="block text-xs font-mono uppercase tracking-wider text-muted-foreground mb-2">
            {bn ? "সাইজ" : "Size variant"}
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onChange({ ...value, variantId: undefined })}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                !value.variantId
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-surface hover:bg-muted/50"
              }`}
            >
              {bn ? "সব সাইজ try করো (auto)" : "Try all sizes (auto)"}
            </button>
            {variants.map((v) => {
              const active = v.id === value.variantId;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onChange({ ...value, variantId: v.id })}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-surface hover:bg-muted/50"
                  }`}
                >
                  {v.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Custom size inputs */}
      {isFreeSize && (
        <div className="grid grid-cols-2 gap-3">
          <Field label={bn ? "পিস প্রস্থ (ইঞ্চি)" : "Piece W (in)"}>
            <input
              type="number"
              step="0.1"
              value={value.pieceWIn ?? ""}
              onChange={(e) => onChange({ ...value, pieceWIn: parseFloat(e.target.value) || 0 })}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
          </Field>
          <Field label={bn ? "পিস উচ্চতা (ইঞ্চি)" : "Piece H (in)"}>
            <input
              type="number"
              step="0.1"
              value={value.pieceHIn ?? ""}
              onChange={(e) => onChange({ ...value, pieceHIn: parseFloat(e.target.value) || 0 })}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
          </Field>
        </div>
      )}

      {/* Qty + Paper + Colors + Sides */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Field label={bn ? "পরিমাণ" : "Quantity"}>
          <input
            type="number"
            min={1}
            value={value.qty}
            onChange={(e) => onChange({ ...value, qty: parseInt(e.target.value) || 0 })}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          />
        </Field>
        <Field label={bn ? "কাগজ" : "Paper"}>
          <select
            value={value.paper}
            onChange={(e) => onChange({ ...value, paper: e.target.value as PaperKey })}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          >
            {PAPERS.map((k) => (
              <option key={k} value={k}>
                {bn ? PAPER_LABEL[k].bn : PAPER_LABEL[k].en}
              </option>
            ))}
          </select>
        </Field>
        <Field label={bn ? "রঙ" : "Colors"}>
          <select
            value={value.colors}
            onChange={(e) => onChange({ ...value, colors: e.target.value as Colors })}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          >
            {COLORS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label={bn ? "সাইড" : "Sides"}>
          <select
            value={value.sides}
            onChange={(e) => onChange({ ...value, sides: e.target.value as Sides })}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          >
            <option value="single">{bn ? "এক পিঠ" : "Single"}</option>
            <option value="both">{bn ? "দুই পিঠ" : "Both"}</option>
          </select>
        </Field>
      </div>

      <button
        type="button"
        onClick={onSubmit}
        className="w-full rounded-xl bg-gradient-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground shadow-[0_8px_30px_-8px_hsl(var(--primary)/0.6)] hover:shadow-[0_12px_40px_-8px_hsl(var(--primary)/0.8)] transition"
      >
        {bn ? "★ বেস্ট প্ল্যান বের করো" : "★ Find Best Plan"}
      </button>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );
}
