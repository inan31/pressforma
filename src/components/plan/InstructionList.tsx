import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import type { InstructionStep } from "@/lib/plan/instruction";
import { ShoppingCart, Scissors, Layers, Printer, Sparkles, FileText } from "lucide-react";

const ICONS: Record<InstructionStep["kind"], typeof ShoppingCart> = {
  buy: ShoppingCart,
  cut: Scissors,
  plate: Layers,
  print: Printer,
  finish: Sparkles,
  note: FileText,
};

export default function InstructionList({ steps }: { steps: InstructionStep[] }) {
  const { lang } = useI18n();
  const bn = lang === "bn";

  return (
    <ol className={cn("space-y-2", bn && "font-bn")}>
      {steps.map((s, i) => {
        const Icon = ICONS[s.kind];
        return (
          <li
            key={i}
            className="flex items-start gap-3 rounded-lg border border-border bg-background px-3 py-2.5"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">
              {i + 1}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start gap-2">
                <Icon className="h-3.5 w-3.5 mt-0.5 text-muted-foreground shrink-0" />
                <p className="text-sm leading-snug">{bn ? s.bn : s.en}</p>
              </div>
            </div>
            {s.costDelta !== undefined && s.costDelta > 0 && (
              <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 text-[11px] font-semibold text-foreground/80">
                ৳{Math.round(s.costDelta).toLocaleString()}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
