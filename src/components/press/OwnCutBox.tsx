// "নিজের মাপ দিন": optional user cut-piece size. Blank = software's best cut. Never changes formulas.
import UnitInput from "@/components/UnitInput";
import { taka } from "@/lib/press/engine";

export type OwnCutStatus = "ok" | "machine" | "sheet" | "product" | undefined;

const REASON: Record<string, [string, string]> = {
  machine: ["এই মাপ মেশিনে ঢোকে না", "This size does not fit the machine"],
  sheet: ["বড় শিট থেকে এই মাপ কাটা যায় না", "Cannot cut this size from the full sheet"],
  product: ["এই মাপে প্রোডাক্ট বসে না (গ্রিপার/মার্জিনসহ)", "Product does not fit this size (with gripper/margin)"],
};

type Props = { bn: boolean; u: string; w: string; h: string; status: OwnCutStatus; extra: number; onChange: (w: string, h: string) => void };

export default function OwnCutBox({ bn, u, w, h, status, extra, onChange }: Props) {
  const on = !!(w || h);
  return (
    <div className="rounded-lg border-2 border-dashed border-primary/50 bg-primary/5 p-3 space-y-2">
      <div className="text-sm font-semibold">{bn ? "নিজের মাপ দিন (কাটা কাগজের মাপ)" : "Your own cut size"}</div>
      <p className="text-[11px] text-muted-foreground">{bn ? "খালি রাখলে সফটওয়্যার নিজে সেরা কাটিং বাছবে।" : "Leave blank to let the software pick the best cut."}</p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="w-24 text-xs">{bn ? `চওড়া (${u})` : `W (${u})`}<UnitInput value={w} onChange={(v) => onChange(v, h)} /></label>
        <span className="pb-2">×</span>
        <label className="w-24 text-xs">{bn ? `লম্বা (${u})` : `H (${u})`}<UnitInput value={h} onChange={(v) => onChange(w, v)} /></label>
        {on && <button type="button" onClick={() => onChange("", "")} className="rounded-md border px-2.5 py-1.5 text-xs hover:bg-muted">{bn ? "সফটওয়্যারের সাজেশনে ফেরত যান" : "Back to suggestion"}</button>}
      </div>
      {status && status !== "ok" && <p className="text-xs font-semibold text-destructive">{bn ? REASON[status][0] : REASON[status][1]} — {bn ? "হিসাব সেরা কাটিং ধরে চলছে।" : "using the best cut."}</p>}
      {status === "ok" && <p className="text-xs font-semibold text-primary">{bn ? "আপনার মাপে হিসাব হচ্ছে।" : "Calculated with your size."}{extra > 0.5 ? (bn ? ` সেরার চেয়ে ≈ ${taka(extra)} বেশি কাগজ খরচ।` : ` ≈ ${taka(extra)} more paper than best.`) : ""}</p>}
    </div>
  );
}
