import { useI18n } from "@/lib/i18n";
import { Users, PiggyBank } from "lucide-react";
import type { BatchOpportunity } from "@/lib/plan/engine";

export default function BatchOpportunityRow({ op }: { op: BatchOpportunity }) {
  const { lang } = useI18n();
  const bn = lang === "bn";
  return (
    <div className="rounded-lg border border-success/30 bg-success/5 px-3 py-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-success mb-1">
            <Users className="h-3.5 w-3.5" />
            {bn ? "একসাথে ছাপান" : "Print together"}
          </div>
          <p className="text-sm truncate">{op.partnerNames.join(", ")}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {bn
              ? `${op.comboSheets} শিট · আলাদা ৳${Math.round(op.separateTotal).toLocaleString()} → একসাথে ৳${Math.round(op.comboTotal).toLocaleString()}`
              : `${op.comboSheets} sheets · separate ৳${Math.round(op.separateTotal).toLocaleString()} → together ৳${Math.round(op.comboTotal).toLocaleString()}`}
          </p>
        </div>
        <div className="shrink-0 flex items-center gap-1 rounded-md bg-success/20 text-success border border-success/40 px-2 py-1 text-xs font-bold">
          <PiggyBank className="h-3 w-3" />
          ৳{Math.round(op.savings).toLocaleString()}
        </div>
      </div>
    </div>
  );
}
