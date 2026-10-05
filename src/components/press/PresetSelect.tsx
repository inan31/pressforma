import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";

export type PresetOpt = { id: string; label: string; w: number; h: number };

const same = (a: string, b: number) => Math.abs((parseFloat(a) || 0) - b) < 0.001;

/** One "প্রচলিত মাপ" dropdown (list from settings) + W×H boxes that are ALWAYS visible.
 *  Picking a preset fills the boxes (still editable); "নিজের মাপ" clears them. */
export default function PresetSelect({ label, options, w, h, onPick, onW, onH, wide }: {
  label?: string; options: PresetOpt[]; w: string; h: string;
  onPick: (o: PresetOpt) => void; onW: (v: string) => void; onH: (v: string) => void; wide?: boolean;
}) {
  const bn = useI18n().lang === "bn";
  const match = (w || h) ? options.find((o) => same(w, o.w) && same(h, o.h)) : undefined;
  const value = match ? match.id : "__custom";
  return (
    <div className="space-y-1">
      <div className="text-xs text-muted-foreground">{bn ? (label ?? "প্রচলিত মাপ") : "Common sizes"}</div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={value}
          onChange={(e) => {
            if (e.target.value === "__custom") { onW(""); onH(""); return; }
            const o = options.find((x) => x.id === e.target.value);
            if (o) onPick(o);
          }}
          className={`h-10 rounded-md border-2 border-border bg-background px-2 text-sm ${wide ? "w-full sm:w-56" : "w-48"}`}
        >
          <option value="__custom">{bn ? "নিজের মাপ" : "Custom size"}</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.label} ({o.w}×{o.h})</option>)}
        </select>
        <div className="flex items-center gap-1">
          <Input inputMode="decimal" value={w} placeholder={bn ? "চওড়া" : "Width"} aria-label="Width" onChange={(e) => onW(e.target.value)} className="h-10 w-20" />
          <span>×</span>
          <Input inputMode="decimal" value={h} placeholder={bn ? "লম্বা" : "Height"} aria-label="Height" onChange={(e) => onH(e.target.value)} className="h-10 w-20" />
        </div>
      </div>
    </div>
  );
}
