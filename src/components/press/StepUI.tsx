// Shared shop-friendly building blocks: numbered step header + editable price row.
import { Input } from "@/components/ui/input";

const money = (n: number) => `৳${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

export function Step({ n, title, hint, right }: { n: number; title: string; hint?: string; right?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="flex items-start gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{n}</span>
        <div>
          <h2 className="text-lg font-semibold leading-tight">{title}</h2>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

export function StepGuide({ steps }: { steps: string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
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

export function PriceRow({ label, unit, value, onChange, calc, total, placeholder = "0" }: {
  label: string; unit: string; value: string; onChange: (v: string) => void; calc?: string; total?: number; placeholder?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 py-2">
      <div className="w-48"><div className="font-medium">{label}</div><div className="text-[11px] text-muted-foreground">{unit}</div></div>
      <Input inputMode="decimal" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))} className="h-9 w-28" />
      {calc && <span className="text-xs text-muted-foreground">{calc}</span>}
      {total !== undefined && <span className="ml-auto font-semibold tabular-nums">{money(total)}</span>}
    </div>
  );
}
