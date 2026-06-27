import { Label } from "@/components/ui/label";
import type { Machine } from "@/lib/settings/v2/types";
import NumField from "@/components/ui/NumField";

type Props = {
  machines: Machine[];
  onChange: (next: Machine[]) => void;
  bn: boolean;
};

const cell = "h-8 text-sm";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{label}</Label>
      <div className="mt-1">{children}</div>
    </div>
  );
}

export default function MachineTab({ machines, onChange, bn }: Props) {
  const upd = (i: number, patch: Partial<Machine>) => {
    const a = [...machines];
    a[i] = { ...a[i], ...patch };
    onChange(a);
  };

  return (
    <div className="space-y-4">
      <p className="text-[11px] text-muted-foreground">
        {bn
          ? "Bangladesh press এর ৩টি মূল মেশিন (GTO, Demai, Double Demai)। price আর size edit করো।"
          : "3 core Bangladesh press machines (GTO, Demai, Double Demai). Edit prices and sizes."}
      </p>

      {machines.map((m, i) => (
        <div key={m.id} className="rounded-xl border border-border bg-surface/50 p-4">
          <div className="flex items-center justify-between mb-3 border-b border-border pb-2">
            <h3 className="font-display text-base font-bold tracking-tight">
              {bn ? m.nameBn : m.nameEn}
            </h3>
            <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{m.id}</span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Field label="Max W (in)">
              <NumField className={cell} inputMode="decimal" step="0.5" value={m.maxWIn} onChange={(v) => upd(i, { maxWIn: v })} />
            </Field>
            <Field label="Max H (in)">
              <NumField className={cell} inputMode="decimal" step="0.5" value={m.maxHIn} onChange={(v) => upd(i, { maxHIn: v })} />
            </Field>
            <Field label="Plate W (in)">
              <NumField className={cell} inputMode="decimal" step="0.5" value={m.plateWIn} onChange={(v) => upd(i, { plateWIn: v })} />
            </Field>
            <Field label="Plate H (in)">
              <NumField className={cell} inputMode="decimal" step="0.5" value={m.plateHIn} onChange={(v) => upd(i, { plateHIn: v })} />
            </Field>

            <Field label={bn ? "প্লেট ৳" : "Plate ৳"}>
              <NumField className={cell} inputMode="decimal" value={m.platePrice} onChange={(v) => upd(i, { platePrice: v })} />
            </Field>
            <Field label={bn ? "প্রতি ১০০০ impression ৳" : "Per 1000 impression ৳"}>
              <NumField className={cell} inputMode="decimal" value={m.per1000Impression} onChange={(v) => upd(i, { per1000Impression: v })} />
            </Field>
            <Field label={bn ? "Min run ৳" : "Min run ৳"}>
              <NumField className={cell} inputMode="decimal" value={m.minRunCharge} onChange={(v) => upd(i, { minRunCharge: v })} />
            </Field>
          </div>
        </div>
      ))}
    </div>
  );
}
