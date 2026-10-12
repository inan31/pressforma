import { useI18n } from "@/lib/i18n";
// Shared shop-friendly building blocks: numbered step header, boxed step card + editable price row.
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { usePresetLists } from "@/lib/settings/presets";

const money = (n: number) => `৳${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

/** Steps can carry their own colour: plain = brand, price = brand emphasis, cut = red (cutting work). */
export type StepTone = "plain" | "price" | "cut";

export function Step({ n, title, hint, right, icon, tone = "plain" }: { n: number; title: string; hint?: string; right?: React.ReactNode; icon?: React.ReactNode; tone?: StepTone }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="flex items-start gap-3">
        <span className={cn(
          "grid h-9 w-9 shrink-0 place-items-center rounded-full text-base font-extrabold",
          tone === "cut"
            ? "bg-destructive text-destructive-foreground shadow-[0_2px_8px_-2px_hsl(var(--destructive)/0.5)]"
            : "bg-primary text-primary-foreground shadow-[0_2px_8px_-2px_hsl(var(--primary)/0.5)]",
        )}>{n}</span>
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold leading-tight">{icon}{title}</h2>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

/** A whole numbered step as one clearly-bordered card with a tinted header band. */
export function StepBox({ n, title, hint, right, children, className, tone = "plain", icon }: {
  n: number; title: string; hint?: string; right?: React.ReactNode; children: React.ReactNode; className?: string;
  tone?: StepTone; icon?: React.ReactNode;
}) {
  return (
    <section className={cn(
      "overflow-hidden rounded-2xl border-[3px] bg-card shadow-[0_2px_6px_hsl(var(--foreground)/0.08)]",
      tone === "cut" ? "border-destructive/60" : tone === "price" ? "border-primary/70" : "border-foreground/35",
      className,
    )}>
      <div className={cn(
        "border-b-2 px-4 py-3",
        tone === "cut" ? "border-destructive/40 bg-destructive/10" : tone === "price" ? "border-primary/50 bg-primary/10" : "border-foreground/20 bg-primary/5",
      )}>
        <Step n={n} title={title} hint={hint} right={right} icon={icon} tone={tone} />
      </div>
      <div className="space-y-4 p-4">{children}</div>
    </section>
  );
}

/** A clearly separated job block whose color matches the sheet layout. */
export function ProductLegendCard({ index, name, color, children, className }: {
  index: number; name?: string; color: string; children: React.ReactNode; className?: string;
}) {
  return (
    <section
      className={cn("relative mt-7 rounded-lg border-[3px] border-l-[10px] bg-card p-4 pt-6 shadow-md sm:p-5 sm:pt-7", className)}
      style={{ borderColor: color }}
    >
      <div
        className="absolute -top-4 left-3 max-w-[calc(100%-1.5rem)] rounded-full px-3 py-1 text-sm font-bold text-primary-foreground shadow-sm"
        style={{ backgroundColor: color }}
      >
        <span className="block truncate">কাজ {index + 1}{name?.trim() ? ` · ${name.trim()}` : ""}</span>
      </div>
      {children}
    </section>
  );
}

export function StepGuide({ steps }: { steps: string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/30 px-3 py-2 text-sm">
      {steps.map((t, i) => (
        <span key={t} className="flex items-center gap-2">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{i + 1}</span>
          <span className="font-medium">{t}</span>
          {i < steps.length - 1 && <span className="text-muted-foreground">→</span>}
        </span>
      ))}
    </div>
  );
}

/** Small "প্লেট বাছাই" picker from settings: picking fills the price box (still editable); "নিজের দাম" clears it. */
export function PlatePick({ value, onChange, className }: { value: string; onChange: (v: string) => void; className?: string }) {
  const { plates } = usePresetLists();
  const bn = useI18n().lang === "bn";
  const list = plates.filter((p) => p.name);
  const match = value ? list.find((p) => p.price !== "" && parseFloat(p.price) === parseFloat(value)) : undefined;
  return (
    <select aria-label="Plate" value={match ? match.id : "__own"}
      onChange={(e) => { if (e.target.value === "__own") { onChange(""); return; } const p = list.find((x) => x.id === e.target.value); if (p) onChange(p.price); }}
      className={cn("h-10 rounded-md border-2 border-border bg-background px-2 text-sm", className)}>
      <option value="__own">{bn ? "নিজের দাম" : "Custom price"}</option>
      {list.map((p) => <option key={p.id} value={p.id}>{p.name}{p.price ? ` (৳${p.price})` : (bn ? " (দাম নেই)" : " (no price)")}</option>)}
    </select>
  );
}

export function PriceRow({ label, unit, value, onChange, calc, total, placeholder = "0", plates, icon }: {
  label: string; unit: string; value: string; onChange: (v: string) => void; calc?: string; total?: number; placeholder?: string; plates?: boolean; icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 py-2.5">
      <div className="w-48"><div className="flex items-center gap-1.5 font-semibold">{icon}{label}</div><div className="text-[11px] text-muted-foreground">{unit}</div></div>
      {plates && <PlatePick value={value} onChange={onChange} className="w-44" />}
      <Input inputMode="decimal" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))} className="h-10 w-28 border-2 font-semibold" />
      {calc && <span className="text-xs text-muted-foreground">{calc}</span>}
      {total !== undefined && <span className="ml-auto text-base font-bold tabular-nums">{money(total)}</span>}
    </div>
  );
}

/** Clears a page's current working draft (only the given storage keys) after confirmation, then reloads fresh. */
export function ResetButton({ keys, onReset }: { keys?: string[]; onReset?: () => void }) {
  const bn = useI18n().lang === "bn";
  return (
    <button
      type="button"
      onClick={() => {
        if (!window.confirm(bn ? "সব হিসাব মুছে নতুন করে শুরু করবেন?" : "Clear everything and start fresh?")) return;
        if (onReset) { onReset(); return; }
        keys?.forEach((k) => localStorage.removeItem(k));
        window.location.href = window.location.pathname + window.location.search;
      }}
      className="inline-flex h-10 items-center gap-1.5 rounded-md border-2 border-destructive/70 bg-destructive/10 px-4 text-sm font-bold text-destructive hover:bg-destructive/20"
    >
      ↺ {bn ? "রিসেট" : "Reset"}
    </button>
  );
}
