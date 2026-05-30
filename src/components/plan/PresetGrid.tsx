import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { PLAN_PRESETS, type PlanPreset } from "@/lib/plan/presets";

type Props = {
  selectedId: string | null;
  onSelect: (preset: PlanPreset) => void;
};

export default function PresetGrid({ selectedId, onSelect }: Props) {
  const { lang } = useI18n();
  const bn = lang === "bn";

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-2.5">
      {PLAN_PRESETS.map((p) => {
        const active = p.id === selectedId;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onSelect(p)}
            className={cn(
              "group relative flex flex-col items-center justify-center gap-1 rounded-xl border-2 px-2 py-3 min-h-[88px] text-center transition-all",
              "hover:bg-muted/50 active:scale-95",
              active
                ? "border-primary bg-primary/5 shadow-[0_0_18px_hsl(var(--primary)/0.25)] scale-[1.02]"
                : "border-border bg-surface/60"
            )}
            aria-pressed={active}
          >
            <span className="text-2xl leading-none" aria-hidden>
              {p.emoji}
            </span>
            <span
              className={cn(
                "text-[12px] font-semibold leading-tight line-clamp-2",
                active && "text-primary"
              )}
            >
              {bn ? p.nameBn : p.nameEn}
            </span>
            <span className="text-[9px] text-muted-foreground leading-none">
              {bn ? p.hintBn : p.hintEn}
            </span>
          </button>
        );
      })}
    </div>
  );
}
