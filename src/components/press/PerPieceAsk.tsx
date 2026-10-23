// Ask the shop how many finished pieces they need, then show total ÷ that number.
// Presentation only: never saved, never changes any cost.
import { useEffect, useState } from "react";
import { X } from "lucide-react";

const tk2 = (n: number) => `৳${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

export default function PerPieceAsk({ total, compact, label = "প্রতি পিস" }: { total: number; compact?: boolean; label?: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const n = /^\d+(\.\d+)?$/.test(q.trim()) ? parseFloat(q) : 0;
  useEffect(() => { if (open) window.dispatchEvent(new CustomEvent("pf-perpiece-qty", { detail: n })); }, [open, n]);
  const of = `${label}${/[\u09BE-\u09CC]$/.test(label) ? "র" : "ের"} দাম`;
  if (!open) {
    return (
      <button type="button" data-ro-ok onClick={() => { setOpen(true); window.dispatchEvent(new CustomEvent("pf-perpiece", { detail: true })); }}
        className={`rounded-md bg-success font-semibold text-primary-foreground hover:opacity-90 ${compact ? "mt-1 px-2 py-1 text-xs" : "w-full px-3 py-2 text-sm"}`}>
        {of} জানতে এখানে চাপুন
      </button>
    );
  }
  return (
    <div className={`relative rounded-md border-2 border-success bg-background text-foreground ${compact ? "mt-1 p-2 text-xs" : "p-3 text-sm"}`}>
      <button type="button" data-ro-ok aria-label="বন্ধ করুন" onClick={() => { setOpen(false); setQ(""); window.dispatchEvent(new CustomEvent("pf-perpiece-qty", { detail: 0 })); window.dispatchEvent(new CustomEvent("pf-perpiece", { detail: false })); }}
        className="absolute right-1 top-1 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
        <X className="h-4 w-4" />
      </button>
      <label className="block pr-6 font-semibold">কয় পিস লাগবে? (তৈরি জিনিসের সংখ্যা)
        <input autoFocus inputMode="numeric" value={q} onChange={(e) => setQ(e.target.value)}
          className="mt-1 h-10 w-full rounded-md border-2 border-border bg-background px-2 text-base outline-none focus:border-primary" />
      </label>
      <div className={`mt-2 font-bold ${compact ? "text-sm" : "text-lg"}`}>
        {n > 0 ? <>{label} {tk2(Math.round((total / n) * 100) / 100)}</> : <span className="text-muted-foreground">সংখ্যা লিখলে {of} আসবে</span>}
      </div>
    </div>
  );
}
