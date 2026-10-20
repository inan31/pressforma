// Ask the shop how many finished pieces they need, then show total ÷ that number.
// Presentation only: never saved, never changes any cost.
import { useState } from "react";

const tk2 = (n: number) => `৳${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

export default function PerPieceAsk({ total, compact, label = "প্রতি পিস" }: { total: number; compact?: boolean; label?: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const n = /^\d+(\.\d+)?$/.test(q.trim()) ? parseFloat(q) : 0;
  if (!open) {
    return (
      <button type="button" data-ro-ok onClick={() => setOpen(true)}
        className={`rounded-md border-2 border-accent bg-background font-semibold text-foreground hover:bg-accent/10 ${compact ? "mt-1 px-2 py-1 text-xs" : "w-full px-3 py-3 text-base"}`}>
        {label}র দাম জানতে এখানে চাপুন
      </button>
    );
  }
  return (
    <div className={`rounded-md border-2 border-accent bg-background text-foreground ${compact ? "mt-1 p-2 text-xs" : "p-3 text-sm"}`}>
      <label className="block font-semibold">কয় পিস লাগবে? (তৈরি জিনিসের সংখ্যা)
        <input autoFocus inputMode="numeric" value={q} onChange={(e) => setQ(e.target.value)}
          className="mt-1 h-11 w-full rounded-md border-2 border-border bg-background px-2 text-base outline-none focus:border-primary" />
      </label>
      <div className={`mt-2 font-bold ${compact ? "text-sm" : "text-lg"}`}>
        {n > 0 ? <>{label} {tk2(Math.round((total / n) * 100) / 100)}</> : <span className="text-muted-foreground">সংখ্যা লিখলে {label}র দাম আসবে</span>}
      </div>
    </div>
  );
}
