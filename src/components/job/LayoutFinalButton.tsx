// Stage 5 — "Layout Final ✓" gate for multi-job mode.
import { Check, ChevronDown, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  locked: boolean;       // true => layout is finalized
  disabled: boolean;
  onLock: () => void;
  onScrollToCost?: () => void;
  bn?: boolean;
}

export default function LayoutFinalButton({
  locked,
  disabled,
  onLock,
  onScrollToCost,
  bn,
}: Props) {
  if (locked) {
    return (
      <button
        type="button"
        onClick={onScrollToCost}
        className={cn(
          "w-full md:w-auto inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5",
          "bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold shadow-sm transition-colors",
        )}
      >
        <Check className="h-4 w-4" />
        <span>{bn ? "লেআউট চূড়ান্ত — দাম দেখুন" : "Layout Final — Unlock Cost"}</span>
        <ChevronDown className="h-4 w-4 animate-bounce" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onLock}
      disabled={disabled}
      className={cn(
        "w-full md:w-auto inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5",
        "border-2 border-primary/40 bg-primary/5 text-primary text-sm font-semibold transition-colors",
        "hover:bg-primary/10 hover:border-primary",
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-primary/5",
      )}
    >
      {disabled ? <Lock className="h-4 w-4" /> : <Check className="h-4 w-4" />}
      <span>{bn ? "লেআউট চূড়ান্ত ✓" : "Layout Final ✓"}</span>
    </button>
  );
}
