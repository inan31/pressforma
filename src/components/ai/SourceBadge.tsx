import { Cloud, Cpu, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { sourceBadgeMeta } from "@/lib/ai/firebase";
import type { InferenceSourceKind } from "@/lib/ai/estimator/schema";

type Props = {
  source: InferenceSourceKind;
  latencyMs?: number;
  className?: string;
};

export default function SourceBadge({ source, latencyMs, className }: Props) {
  const meta = sourceBadgeMeta(source);
  const Icon = meta.tone === "device" ? Cpu : meta.tone === "cloud" ? Cloud : WifiOff;
  const toneCls =
    meta.tone === "device"
      ? "border-success/35 bg-success/10 text-success"
      : meta.tone === "cloud"
      ? "border-primary/30 bg-primary/10 text-primary"
      : "border-accent/45 bg-accent/15 text-foreground";

  return (
    <span
      title={meta.detail}
      className={cn(
        "inline-flex select-none items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-tight",
        toneCls,
        className,
      )}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{meta.label}</span>
      {typeof latencyMs === "number" && latencyMs > 0 && (
        <span className="font-normal opacity-75">· {latencyMs} ms</span>
      )}
    </span>
  );
}