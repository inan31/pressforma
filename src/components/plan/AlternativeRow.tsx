import { useI18n } from "@/lib/i18n";
import { ArrowUpRight } from "lucide-react";
import type { AlternativeOption } from "@/lib/plan/engine";

export default function AlternativeRow({ alt }: { alt: AlternativeOption }) {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const diff = Math.round(alt.diffFromBest);
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium truncate">{alt.title}</p>
        <p className="text-[11px] text-muted-foreground">
          {bn ? "মোট" : "Total"} ৳{Math.round(alt.totalCost).toLocaleString()}
        </p>
      </div>
      <div className="shrink-0 flex items-center gap-1 rounded-md bg-warning/10 text-warning px-2 py-1 text-xs font-semibold">
        <ArrowUpRight className="h-3 w-3" />
        +৳{diff.toLocaleString()}
      </div>
    </div>
  );
}
