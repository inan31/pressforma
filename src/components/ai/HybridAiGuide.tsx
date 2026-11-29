import { ArrowRight, Calculator, Cloud, Cpu, FileText, Layers, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    step: "1",
    title: "On this device first",
    badge: "Gemini Nano",
    desc: "Tries Chrome's built-in AI locally for fast, private answers and job parsing that keep working even without internet.",
    icon: Cpu,
    tone: "border-success/35 bg-success/10 text-success",
  },
  {
    step: "2",
    title: "Google Cloud fallback",
    badge: "Firebase AI Logic",
    desc: "Switches to Firebase Cloud Gemini when on-device AI is unavailable, for deeper questions, multi-language nuance & screenshots.",
    icon: Cloud,
    tone: "border-primary/30 bg-primary/10 text-primary",
  },
  {
    step: "3",
    title: "Exact press calculator",
    badge: "Zero AI math",
    desc: "Fixed printing formulas compute exact sizes, layouts, sheet fit & prices — always editable by the operator.",
    icon: Calculator,
    tone: "border-accent/45 bg-accent/15 text-foreground",
  },
] as const;

const AI_PLACES = [
  { to: "/job?mode=single", label: "Single Job", note: "Fill with AI inside calculator", icon: Calculator },
  { to: "/job?mode=auto", label: "Auto Layout / Gang", note: "Multi-job fill from text", icon: Layers },
  { to: "/quotation", label: "Cash Memo", note: "Read client & items from screenshot", icon: FileText },
] as const;

type Props = {
  compact?: boolean;
  onNavigate?: () => void;
};

export default function HybridAiGuide({ compact = false, onNavigate }: Props) {
  return (
    <section
      aria-label="How Hybrid AI works"
      className={cn(
        "w-full rounded-2xl border border-border/80 bg-surface text-left shadow-xs",
        compact ? "p-3" : "p-4 sm:p-5",
      )}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-navbar text-accent">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
            How PressForma Hybrid AI Works
          </h3>
        </div>
        <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
          Firebase AI Logic · PREFER_ON_DEVICE
        </span>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-3">
        {STEPS.map((s) => (
          <div
            key={s.step}
            className="flex flex-col gap-1.5 rounded-xl border border-border/70 bg-background p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold", s.tone)}>
                <s.icon className="h-3 w-3" />
                Step {s.step}
              </span>
              <span className="text-[10px] font-semibold text-muted-foreground">{s.badge}</span>
            </div>
            <p className="text-sm font-bold text-foreground">{s.title}</p>
            <p className="text-xs leading-relaxed text-muted-foreground">{s.desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-3 border-t border-border/60 pt-3">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Where AI works inside PressForma
        </p>
        <div className="grid gap-2 sm:grid-cols-3">
          {AI_PLACES.map((p) => (
            <Link
              key={p.to}
              to={p.to}
              onClick={onNavigate}
              className="group flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-background px-3 py-2 transition hover:border-primary/50 hover:bg-muted/40"
            >
              <div className="flex min-w-0 items-center gap-2">
                <p.icon className="h-4 w-4 shrink-0 text-primary" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-foreground">{p.label}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{p.note}</p>
                </div>
              </div>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-foreground" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}