import { Plus, X } from "lucide-react";
import { costLineCalc, autoCount, useCostPresets, MODE_LABEL, type CostFields, type CostCtx, type CostMode } from "@/lib/press/costLine";

export type CostLineRow = CostFields & { id: string; label: string };

const nid = () => Math.random().toString(36).slice(2, 10);
const clean = (v: string) => v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[^\d.]/g, "");
const money = (x: number) => `৳${(Math.round(x * 100) / 100).toLocaleString("en-US")}`;

/** Old saved line → modern line with the same total. */
export function toModern<T extends CostLineRow>(l: T): T {
  if (l.mode) return l;
  if (l.per === "piece") return { ...l, mode: "piece", rate: l.amount ?? "", amount: "", per: undefined };
  if ((l.amount ?? "").trim() !== "" || ((l.qty ?? "").trim() === "" && (l.rate ?? "").trim() === "")) return { ...l, mode: "fixed", per: undefined };
  return { ...l, mode: "piece", count: l.qty ?? "", qty: undefined, per: undefined };
}

const inp = "w-full min-w-0 rounded-md border border-border bg-background px-2 py-1.5 text-sm outline-none focus:border-primary";

function Num({ v, on, ph, label }: { v?: string; on: (x: string) => void; ph?: string; label: string }) {
  return (
    <label className="block min-w-0 text-[11px] text-muted-foreground">
      {label}
      <input inputMode="decimal" className={inp} value={v ?? ""} placeholder={ph} onChange={(e) => on(clean(e.target.value))} />
    </label>
  );
}

/** Universal cost box: own description, pick from Settings (still editable), and five ways to calculate. */
export default function CostLinesEditor<T extends CostLineRow>({ lines, onChange, ctx, addLabel = "খরচ যোগ" }: {
  lines: T[]; onChange: (l: T[]) => void; ctx: CostCtx; addLabel?: string;
}) {
  const presets = useCostPresets();
  const set = (id: string, p: Partial<CostLineRow>) => onChange(lines.map((l) => (l.id === id ? ({ ...toModern(l), ...p } as T) : l)));
  const pick = (id: string, pid: string) => {
    if (!pid) return set(id, { presetId: "" });
    const p = presets.find((x) => x.id === pid);
    if (!p) return;
    set(id, { presetId: p.id, label: p.name, mode: p.mode, amount: p.amount ?? "", rate: p.rate ?? "", setup: p.setup ?? "", runPer: p.runPer ?? "", count: "", w: "", h: "" });
  };
  return (
    <div className="space-y-2">
      {lines.map((raw) => {
        const l = toModern(raw);
        const r = costLineCalc(l, ctx);
        const ac = String(autoCount(l, ctx) || "");
        const cntLabel = l.mode === "sheet" || l.mode === "area" ? "শিট" : "পিস";
        return (
          <div key={l.id} className="space-y-1.5 rounded-lg border border-border p-2">
            <div className="flex items-center gap-1.5">
              <input className={inp} value={l.label} placeholder="বর্ণনা (যেমন স্ক্রিন প্রিন্ট — রহিম ভাই)" onChange={(e) => set(l.id, { label: e.target.value })} />
              <button type="button" aria-label="মুছুন" onClick={() => onChange(lines.filter((x) => x.id !== l.id))} className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:text-destructive"><X className="h-4 w-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <select className={inp} value={l.presetId ?? ""} onChange={(e) => pick(l.id, e.target.value)}>
                <option value="">সেটিং থেকে নিন…</option>
                {presets.filter((p) => p.name.trim()).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <select className={inp} value={l.mode} onChange={(e) => set(l.id, { mode: e.target.value as CostMode })}>
                {(Object.keys(MODE_LABEL) as CostMode[]).map((m) => <option key={m} value={m}>{MODE_LABEL[m]}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {l.mode === "fixed" && <Num label="টাকা" v={l.amount} on={(x) => set(l.id, { amount: x })} ph="যেমন 1200" />}
              {l.mode === "area" && <>
                <Num label="প্রস্থ" v={l.w} on={(x) => set(l.id, { w: x })} ph={String(ctx.w || "")} />
                <Num label="লম্বা" v={l.h} on={(x) => set(l.id, { h: x })} ph={String(ctx.h || "")} />
              </>}
              {l.mode === "setup" && <Num label="ব্লক/ডাইস বানানো ৳" v={l.setup} on={(x) => set(l.id, { setup: x })} />}
              {l.mode !== "fixed" && <Num label={l.mode === "setup" ? "কত পিস মারা" : `সংখ্যা (${cntLabel})`} v={l.count} on={(x) => set(l.id, { count: x })} ph={ac} />}
              {l.mode !== "fixed" && <Num label={l.mode === "setup" ? "মারার দর ৳" : "দর ৳"} v={l.rate} on={(x) => set(l.id, { rate: x })} />}
              {l.mode === "setup" && <Num label="প্রতি কত পিসে" v={l.runPer} on={(x) => set(l.id, { runPer: x })} ph="1000" />}
            </div>
            <div className="flex justify-between gap-2 text-xs">
              <span className="text-muted-foreground tabular-nums">{r.formula}{r.formula ? " =" : ""}</span>
              <b className="tabular-nums">{money(r.amount)}</b>
            </div>
          </div>
        );
      })}
      <button type="button" onClick={() => onChange([...lines, { id: nid(), label: "", mode: "fixed", amount: "" } as T])}
        className="inline-flex items-center gap-1 rounded-md border border-dashed border-border px-2.5 py-1.5 text-xs hover:bg-muted">
        <Plus className="h-3.5 w-3.5" /> {addLabel}
      </button>
      <p className="text-[10px] text-muted-foreground">ঘর খালি রাখলে পিস/শিট/মাপ কাজ থেকে নিজে আসে (হালকা লেখা)। সেটিং থেকে নিলেও সব বদলানো যায়।</p>
    </div>
  );
}
