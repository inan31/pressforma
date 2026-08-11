// Editable terms & conditions list for the quotation.
import { Plus, Trash2, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  newTerm,
  resetDefaultTerms,
  saveDefaultTerms,
  type QuotationTerm,
} from "@/lib/quotation/terms";

interface Props {
  terms: QuotationTerm[];
  onChange: (terms: QuotationTerm[]) => void;
  bn: boolean;
}

export default function TermsEditor({ terms, onChange, bn }: Props) {
  const update = (next: QuotationTerm[]) => {
    onChange(next);
    saveDefaultTerms(next);
  };

  return (
    <div className="space-y-2">
      {terms.map((t, i) => (
        <div
          key={t.id}
          className={cn(
            "rounded-lg border border-border bg-background/40 p-2.5 transition",
            !t.enabled && "opacity-55",
          )}
        >
          <div className="flex items-start gap-2">
            <input
              type="checkbox"
              checked={t.enabled}
              onChange={(e) =>
                update(
                  terms.map((x) =>
                    x.id === t.id ? { ...x, enabled: e.target.checked } : x,
                  ),
                )
              }
              className="mt-1.5 h-4 w-4 shrink-0 accent-[hsl(var(--primary))]"
            />
            <span className="mt-1 text-[10px] font-mono text-muted-foreground">{i + 1}</span>
            <textarea
              value={t.text}
              onChange={(e) =>
                update(
                  terms.map((x) => (x.id === t.id ? { ...x, text: e.target.value } : x)),
                )
              }
              rows={2}
              className="flex-1 resize-y rounded-md border border-border bg-surface px-2 py-1.5 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <button
              type="button"
              onClick={() => update(terms.filter((x) => x.id !== t.id))}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-border text-muted-foreground hover:text-destructive hover:border-destructive/40 transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => update([...terms, newTerm()])}
          className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-[11px] font-medium text-primary hover:bg-primary/20 transition"
        >
          <Plus className="h-3 w-3" /> {bn ? "নতুন শর্ত" : "Add term"}
        </button>
        <button
          type="button"
          onClick={() => onChange(resetDefaultTerms())}
          className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition"
        >
          <RotateCcw className="h-3 w-3" /> {bn ? "ডিফল্টে ফেরাও" : "Reset defaults"}
        </button>
        <span className="text-[10px] text-muted-foreground">
          {bn ? "পরিবর্তন সব কোটেশনে সেভ থাকবে" : "Edits are saved as your defaults"}
        </span>
      </div>
    </div>
  );
}
