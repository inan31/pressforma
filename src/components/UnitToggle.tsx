import { Ruler } from "lucide-react";
import { useUnit } from "@/lib/useUnit";
import { cn } from "@/lib/utils";
import type { Unit } from "@/lib/units";

const OPTIONS: { value: Unit; label: string }[] = [
  { value: "mm", label: "mm" },
  { value: "cm", label: "cm" },
  { value: "in", label: "inch" },
];

export default function UnitToggle({ className }: { className?: string }) {
  const { unit, setUnit } = useUnit();
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-lg border border-border bg-surface p-0.5 shadow-sm",
        className
      )}
      role="group"
      aria-label="Measurement unit"
    >
      <span className="pl-1.5 pr-0.5 text-muted-foreground" aria-hidden>
        <Ruler className="h-3.5 w-3.5" />
      </span>
      {OPTIONS.map((o) => {
        const active = unit === o.value;
        return (
          <button
            key={o.value}
            onClick={() => setUnit(o.value)}
            className={cn(
              "rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider transition",
              active
                ? "bg-gradient-primary text-primary-foreground shadow-[0_2px_8px_-2px_hsl(var(--primary)/0.4)]"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
            )}
            aria-pressed={active}
            type="button"
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
