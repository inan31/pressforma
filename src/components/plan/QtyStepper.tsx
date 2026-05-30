import { cn } from "@/lib/utils";
import { Minus, Plus } from "lucide-react";

type Props = {
  value: number;
  onChange: (v: number) => void;
  steps?: number[];
  min?: number;
  className?: string;
};

const inputCls =
  "w-full rounded-md border border-border bg-surface px-3 py-2 text-base font-semibold text-center focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition";

const btn =
  "inline-flex items-center justify-center min-w-[44px] h-10 rounded-md border border-border bg-surface text-xs font-semibold hover:bg-muted active:scale-95 transition";

export default function QtyStepper({
  value,
  onChange,
  steps = [100, 500],
  min = 1,
  className,
}: Props) {
  const clamp = (n: number) => Math.max(min, Math.round(n));
  return (
    <div className={cn("space-y-2", className)}>
      <input
        type="number"
        inputMode="numeric"
        className={inputCls}
        value={value}
        onChange={(e) => onChange(clamp(+e.target.value || 0))}
      />
      <div className="flex items-center justify-between gap-1.5 flex-wrap">
        {steps.map((s) => (
          <button
            key={`m${s}`}
            type="button"
            onClick={() => onChange(clamp(value - s))}
            className={btn}
            aria-label={`Minus ${s}`}
          >
            <Minus className="h-3 w-3 mr-1" />
            {s}
          </button>
        ))}
        {steps.map((s) => (
          <button
            key={`p${s}`}
            type="button"
            onClick={() => onChange(clamp(value + s))}
            className={cn(btn, "border-primary/40 text-primary")}
            aria-label={`Plus ${s}`}
          >
            <Plus className="h-3 w-3 mr-1" />
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
