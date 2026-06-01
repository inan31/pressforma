// ModeToggle — segmented control: single vs multi job.

import { cn } from "@/lib/utils";
import { User, Users } from "lucide-react";

export type JobMode = "single" | "multi";

interface Props {
  value: JobMode;
  onChange: (next: JobMode) => void;
  bn: boolean;
}

export default function ModeToggle({ value, onChange, bn }: Props) {
  const opts: { id: JobMode; bn: string; en: string; Icon: typeof User }[] = [
    { id: "single", bn: "একক জব", en: "Single job", Icon: User },
    { id: "multi", bn: "একাধিক জব", en: "Multiple jobs", Icon: Users },
  ];
  return (
    <div className="inline-flex w-full md:w-auto items-center rounded-lg border border-border bg-muted/40 p-0.5">
      {opts.map((o) => {
        const active = value === o.id;
        return (
          <button
            key={o.id}
            onClick={() => onChange(o.id)}
            className={cn(
              "flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition",
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <o.Icon className="h-3.5 w-3.5" />
            {bn ? o.bn : o.en}
          </button>
        );
      })}
    </div>
  );
}
