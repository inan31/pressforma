// Stage 11 — sticky bottom CTA bar (mobile only).
// Auto-hides when CostPanel is in viewport.
import { useEffect, useState, type RefObject } from "react";
import { ArrowDown, FileDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBDT } from "@/lib/job/cost";

interface Props {
  grandTotal: number | null;
  targetRef: RefObject<HTMLElement>;
  onDownloadPdf?: () => void;
  bn?: boolean;
}

export default function StickyCostBar({ grandTotal, targetRef, onDownloadPdf, bn }: Props) {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? false),
      { rootMargin: "0px 0px -40% 0px", threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [targetRef]);

  if (grandTotal == null) return null;

  const hidden = inView;

  return (
    <div
      className={cn(
        "md:hidden fixed inset-x-0 bottom-0 z-40 px-3 pt-2",
        "bg-gradient-to-t from-background via-background/95 to-background/0",
        "transition-all duration-300 animate-in slide-in-from-bottom",
        hidden ? "translate-y-full opacity-0 pointer-events-none" : "translate-y-0 opacity-100",
      )}
      style={{
        touchAction: "manipulation",
        paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
      }}
    >
      <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-card/95 backdrop-blur shadow-lg px-3 py-2">
        <div className="flex-1 min-w-0">
          <div className="text-[9px] uppercase tracking-wider text-muted-foreground leading-none">
            {bn ? "চূড়ান্ত মূল্য" : "Grand Total"}
          </div>
          <div className="text-lg font-bold font-mono tabular-nums text-primary leading-tight truncate">
            {formatBDT(grandTotal)}
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            targetRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
          }
          className="inline-flex items-center gap-1 rounded-lg bg-primary text-primary-foreground px-3 min-h-11 text-xs font-semibold active:scale-95 transition"
          aria-label={bn ? "ব্রেকডাউন দেখুন" : "View breakdown"}
        >
          <ArrowDown className="h-3.5 w-3.5" />
          {bn ? "ব্রেকডাউন" : "Breakdown"}
        </button>
        {onDownloadPdf && (
          <button
            type="button"
            onClick={onDownloadPdf}
            className="grid place-items-center rounded-lg border-2 border-primary/40 bg-background text-primary min-h-11 min-w-11 active:scale-95 transition"
            aria-label={bn ? "PDF ডাউনলোড" : "Download PDF"}
          >
            <FileDown className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
