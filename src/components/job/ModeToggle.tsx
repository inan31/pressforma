// ModeToggle — segmented control: single vs multi job.
// Stage 3: each pill shows a small indicator of work parked in that mode.

import { cn } from "@/lib/utils";
import { User, Users } from "lucide-react";

export type JobMode = "single" | "multi";

interface Props {
  value: JobMode;
  onChange: (next: JobMode) => void;
  bn: boolean;
  /** Show a dot on single pill (user has touched the single job). */
  singleHasWork?: boolean;
  /** Count of multi jobs (badge shown when > 0). */
  multiCount?: number;
}

export default function ModeToggle({
  value,
  onChange,
  bn,
  singleHasWork,
  multiCount = 0,
}: Props) {
  const opts: { id: JobMode; bn: string; en: string; Icon: typeof User }[] = [
    { id: "single", bn: "একক জব", en: "Single job", Icon: User },
    { id: "multi", bn: "একাধিক জব", en: "Multiple jobs", Icon: Users },
  ];
  return (
    <div className="inline-flex w-full md:w-auto items-center rounded-lg border border-border bg-muted/40 p-0.5">
      {opts.map((o) => {
        const active = value === o.id;
        const showDot = o.id === "single" && singleHasWork && !active;
        const showCount = o.id === "multi" && multiCount > 0 && !active;
        return (
          <button
            key={o.id}
            onClick={() => onChange(o.id)}
            title={
              showDot || showCount
                ? bn
                  ? "এখানে কাজ সংরক্ষিত আছে"
                  : "You have unsaved work here"
                : undefined
            }
            className={cn(
              "relative flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition",
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <o.Icon className="h-3.5 w-3.5" />
            {bn ? o.bn : o.en}
            {showDot && (
              <span
                aria-hidden
                className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-primary"
              />
            )}
            {showCount && (
              <span className="ml-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary/15 text-primary text-[9px] font-bold px-1 tabular-nums">
                {multiCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
