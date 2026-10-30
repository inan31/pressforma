import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import UnitInput from "@/components/UnitInput";
import { useUnit } from "@/lib/useUnit";
import { formatIn, UNIT_LABEL_SHORT } from "@/lib/units";

export type PresetOpt = { id: string; label: string; w: number; h: number };

/** Clear English name for each size box, picked from what the box is for. */
export function enLabel(label?: string): string {
  const l = label ?? "";
  if (/^[A-Za-z]/.test(l) && !/common|^Size$|^Paper$|^Machine$|Big sheet/i.test(l)) return l;
  if (/মেশিন|Machine/i.test(l)) return "Machine Print Size";
  if (/কাগজ|ফুল শিট|বড় শিট|Paper|Big sheet/i.test(l)) return "Full Sheet Size";
  if (/খোলা/.test(l)) return "Open (Flat) Size";
  if (/\u09AA\u09BE\u09A4\u09BE\u09B0|পৃষ্ঠার|Page/i.test(l)) return "Finished Page Size";
  if (/\u0995\u09BE\u099C\u09C7\u09B0|Size/i.test(l)) return "Finished Job Size";
  return "Size (pick a saved size or type it)";
}

const same = (a: string, b: number) => Math.abs((parseFloat(a) || 0) - b) < 0.001;

/** One "প্রচলিত মাপ" dropdown (list from settings) + W×H boxes that are ALWAYS visible.
 *  Picking a preset fills the boxes (still editable); "নিজের মাপ" clears them.
 *  W/H values are stored in inches and shown in the active display unit. */
export default function PresetSelect({ label, options, w, h, onPick, onW, onH, wide }: {
  label?: string; options: PresetOpt[]; w: string; h: string;
  onPick: (o: PresetOpt) => void; onW: (v: string) => void; onH: (v: string) => void; wide?: boolean;
}) {
  const bn = useI18n().lang === "bn";
  const { unit } = useUnit();
  const match = (w || h) ? options.find((o) => same(w, o.w) && same(h, o.h)) : undefined;
  const value = match ? match.id : "__custom";
  const u = UNIT_LABEL_SHORT[unit];
  return (
    <div className="space-y-1">
      <div className="text-xs text-muted-foreground">{bn ? (label ?? "প্রচলিত মাপ") : enLabel(label)}</div>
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
          <option value="__custom">{bn ? "নিজের মাপ" : "Enter size manually"}</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.label} ({formatIn(o.w, unit)}×{formatIn(o.h, unit)} {u})</option>)}
        </select>
        <div className="flex items-center gap-1">
          <UnitInput value={w} onChange={onW} placeholder={bn ? "চওড়া" : "Width"} ariaLabel="Width" selectOnFocus={false} className="h-10 w-20 rounded-md border border-border bg-background px-2.5 py-2 text-sm outline-none focus:border-primary" />
          <span>×</span>
          <UnitInput value={h} onChange={onH} placeholder={bn ? "লম্বা" : "Height"} ariaLabel="Height" selectOnFocus={false} className="h-10 w-20 rounded-md border border-border bg-background px-2.5 py-2 text-sm outline-none focus:border-primary" />
        </div>
        <span className="text-[11px] text-muted-foreground">{u}</span>
      </div>
    </div>
  );
}
