// Stage 3 — 4-step progress bar for /job wizard.
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

export type StepId = 1 | 2 | 3 | 4;

export interface StepDef {
  id: StepId;
  labelBn: string;
  labelEn: string;
}

export const JOB_STEPS: StepDef[] = [
  { id: 1, labelBn: "অর্ডার ও কাগজ", labelEn: "Order & Paper" },
  { id: 2, labelBn: "লেআউট",        labelEn: "Layout" },
  { id: 3, labelBn: "মেশিন",         labelEn: "Machine" },
  { id: 4, labelBn: "কস্ট",          labelEn: "Cost" },
];

interface Props {
  current: StepId;
  furthest: StepId;
  onJump: (id: StepId) => void;
  bn: boolean;
}

export default function Stepper({ current, furthest, onJump, bn }: Props) {
  return (
    <nav
      aria-label={bn ? "ধাপ" : "Steps"}
      className="flex items-stretch gap-1 md:gap-2"
    >
      {JOB_STEPS.map((s) => {
        const active = s.id === current;
        const done = s.id < current;
        const reachable = s.id <= furthest;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => reachable && onJump(s.id)}
            disabled={!reachable}
            title={!reachable ? (bn ? "আগে আগের ধাপ পূর্ণ করুন" : "Complete prior step first") : undefined}
            aria-current={active ? "step" : undefined}
            className={cn(
              "flex-1 min-w-0 group flex flex-col gap-1 rounded-md border px-1.5 py-1.5 md:px-2 md:py-2 text-left transition-all",
              active && "border-primary bg-primary/5 shadow-sm",
              !active && done && "border-emerald-500/40 bg-emerald-50/60 dark:bg-emerald-950/20",
              !active && !done && reachable && "border-border bg-surface/60 hover:border-primary/40",
              !reachable && "border-dashed border-border/60 bg-muted/30 opacity-60 cursor-not-allowed",
            )}
          >
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  "grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold tabular-nums",
                  active && "bg-primary text-primary-foreground",
                  !active && done && "bg-emerald-500 text-white",
                  !active && !done && "bg-muted text-muted-foreground",
                )}
              >
                {done ? <Check className="h-3 w-3" /> : s.id}
              </span>
              <span
                className={cn(
                  "text-[10px] md:text-xs font-semibold truncate",
                  active ? "text-primary" : "text-foreground/80",
                )}
              >
                {bn ? s.labelBn : s.labelEn}
              </span>
            </div>
          </button>
        );
      })}
    </nav>
  );
}
