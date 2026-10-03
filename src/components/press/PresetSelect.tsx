import { useState } from "react";
import { Input } from "@/components/ui/input";

export type PresetOpt = { id: string; label: string; w: number; h: number };

const same = (a: string, b: number) => Math.abs((parseFloat(a) || 0) - b) < 0.001;

/** One "প্রচলিত মাপ" dropdown (list from settings) + "নিজের মাপ" that opens W×H boxes. */
export default function PresetSelect({ label = "প্রচলিত মাপ", options, w, h, onPick, onW, onH, wide }: {
  label?: string; options: PresetOpt[]; w: string; h: string;
  onPick: (o: PresetOpt) => void; onW: (v: string) => void; onH: (v: string) => void; wide?: boolean;
}) {
  const match = options.find((o) => same(w, o.w) && same(h, o.h));
  const [custom, setCustom] = useState(() => !match && !!(w || h));
  const value = custom || !match ? (custom || w || h ? "__custom" : "") : match.id;
  return (
    <div className="space-y-1">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={value}
          onChange={(e) => {
            if (e.target.value === "__custom") { setCustom(true); return; }
            const o = options.find((x) => x.id === e.target.value);
            if (o) { setCustom(false); onPick(o); }
          }}
          className={`h-10 rounded-md border-2 border-border bg-background px-2 text-sm ${wide ? "w-full sm:w-56" : "w-48"}`}
        >
          <option value="" disabled>বাছাই করুন</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.label} ({o.w}×{o.h})</option>)}
          <option value="__custom">নিজের মাপ</option>
        </select>
        {(custom || (!match && (w || h))) && (
          <div className="flex items-center gap-1">
            <Input inputMode="decimal" value={w} placeholder="চওড়া" onChange={(e) => onW(e.target.value)} className="h-10 w-20" />
            <span>×</span>
            <Input inputMode="decimal" value={h} placeholder="লম্বা" onChange={(e) => onH(e.target.value)} className="h-10 w-20" />
          </div>
        )}
      </div>
    </div>
  );
}
