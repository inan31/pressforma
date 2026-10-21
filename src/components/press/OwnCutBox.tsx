// "নিজের মাপ দিন": optional user cut-piece size. Blank = software's best cut. Never changes formulas.
import { useState } from "react";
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
  const [open, setOpen] = useState(on);
  const label = on ? (bn ? `নিজের মাপ: ${w || "?"}×${h || "?"} ${u} · বদলান` : `Own size: ${w || "?"}×${h || "?"} ${u} · change`) : (bn ? "নিজের মাপ দিন (কাটা কাগজের মাপ)" : "Your own cut size");
  const bad = status && status !== "ok";
  if (!open) return (
    <button type="button" data-ro-ok onClick={() => setOpen(true)} className={`mt-1 text-xs font-semibold underline underline-offset-2 ${bad ? "text-destructive" : "text-primary"}`}>
      ✎ {label}{bad ? (bn ? " — এই মাপ চলছে না" : " — not usable") : ""}
    </button>
  );
  return (
    <div className="relative rounded-lg border-2 border-dashed border-primary/50 bg-primary/5 p-3 space-y-2">
      <button type="button" data-ro-ok aria-label={bn ? "বন্ধ করুন" : "Close"} onClick={() => setOpen(false)} className="absolute right-2 top-1.5 rounded px-1.5 text-sm text-muted-foreground hover:bg-muted">×</button>
      <div className="pr-6 text-sm font-semibold">{bn ? "নিজের মাপ দিন (কাটা কাগজের মাপ)" : "Your own cut size"}</div>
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
