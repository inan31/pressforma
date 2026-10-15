// Settings: colour laser / photocopy rate list (papers, b/w, lamination, binding).
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loadRates, saveRates, defaultRates, newRateId } from "@/lib/laser/rates";
import type { LaserPaper, LaserRates } from "@/lib/laser/compute";

const n = (v: string) => { const x = parseFloat(v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))); return Number.isFinite(x) ? x : 0; };
const KIND: Record<LaserPaper["kind"], string> = { offset: "অফসেট", art: "আর্ট পেপার / কার্ড", sticker: "স্টিকার" };

function Num({ value, onNum, className }: { value: number; onNum: (v: number) => void; className?: string }) {
  const [t, setT] = useState(value ? String(value) : "");
  return <Input className={className} inputMode="decimal" value={t} onChange={(e) => { setT(e.target.value); onNum(n(e.target.value)); }} />;
}

export default function LaserRatesBox() {
  const [r, setR] = useState<LaserRates>(loadRates);
  const up = (x: LaserRates) => { setR(x); saveRates(x); };
  const upP = (id: string, p: Partial<LaserPaper>) => up({ ...r, papers: r.papers.map((x) => (x.id === id ? { ...x, ...p } : x)) });
  return (
    <div className="space-y-4">
      {(["offset", "art", "sticker"] as const).map((k) => (
        <div key={k} className="space-y-2">
          <b className="text-sm">{KIND[k]}</b>
          <div className="hidden sm:grid sm:grid-cols-[minmax(8rem,1fr)_4rem_4rem_4.5rem_4.5rem_auto] gap-1 text-[11px] text-muted-foreground"><span>নাম</span><span>চওড়া</span><span>লম্বা</span><span>এক পিঠ ৳</span><span>দুই পিঠ ৳</span><span /></div>
          {r.papers.filter((p) => p.kind === k).map((p) => (
            <div key={p.id} className="grid min-w-0 grid-cols-2 items-end gap-2 border-b border-border pb-4 sm:grid-cols-[minmax(8rem,1fr)_4rem_4rem_4.5rem_4.5rem_auto] sm:items-center sm:gap-1 sm:border-0 sm:pb-0">
              <Input aria-label="কাগজের নাম" className="col-span-2 h-11 min-w-0 text-sm sm:col-span-1 sm:h-9" value={p.name} onChange={(e) => upP(p.id, { name: e.target.value })} />
              <label className="min-w-0 text-xs text-muted-foreground"><span className="mb-1 block sm:hidden">চওড়া</span><Num className="h-11 w-full min-w-0 text-sm sm:h-9" value={p.w} onNum={(v) => upP(p.id, { w: v })} /></label>
              <label className="min-w-0 text-xs text-muted-foreground"><span className="mb-1 block sm:hidden">লম্বা</span><Num className="h-11 w-full min-w-0 text-sm sm:h-9" value={p.h} onNum={(v) => upP(p.id, { h: v })} /></label>
              <label className="min-w-0 text-xs text-muted-foreground"><span className="mb-1 block sm:hidden">এক পিঠ ৳</span><Num className="h-11 w-full min-w-0 text-sm sm:h-9" value={p.one} onNum={(v) => upP(p.id, { one: v })} /></label>
              <label className="min-w-0 text-xs text-muted-foreground"><span className="mb-1 block sm:hidden">দুই পিঠ ৳</span><Num className="h-11 w-full min-w-0 text-sm sm:h-9" value={p.two} onNum={(v) => upP(p.id, { two: v })} /></label>
              <Button size="icon" variant="ghost" className="text-destructive" aria-label="মুছুন" onClick={() => { if (window.confirm("মুছবেন?")) up({ ...r, papers: r.papers.filter((x) => x.id !== p.id) }); }}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => up({ ...r, papers: [...r.papers, { id: newRateId(), name: "", kind: k, w: 8.27, h: 11.69, one: 0, two: 0 }] })}><Plus className="h-4 w-4" /> কাগজ যোগ</Button>
        </div>
      ))}
      <div className="flex flex-wrap items-end gap-3 text-xs text-muted-foreground">
        <label className="flex flex-col gap-1">সাদা-কালো / ফটোকপি এক পিঠ ৳<Num className="h-9 w-24" value={r.bwOne} onNum={(v) => up({ ...r, bwOne: v })} /></label>
        <label className="flex flex-col gap-1">দুই পিঠ ৳<Num className="h-9 w-24" value={r.bwTwo} onNum={(v) => up({ ...r, bwTwo: v })} /></label>
        <label className="flex flex-col gap-1">লেমিনেশন প্রতি শিট ৳<Num className="h-9 w-24" value={r.lamPerSheet} onNum={(v) => up({ ...r, lamPerSheet: v })} /></label>
      </div>
      <div className="space-y-2">
        <b className="text-sm">বাঁধাই (প্রতি কপি)</b>
        {r.bindings.map((b) => (
          <div key={b.id} className="grid min-w-0 grid-cols-[minmax(0,1fr)_5rem_2.5rem] items-center gap-2">
            <Input aria-label="বাঁধাইয়ের নাম" className="h-11 min-w-0 w-full" value={b.name} onChange={(e) => up({ ...r, bindings: r.bindings.map((x) => (x.id === b.id ? { ...x, name: e.target.value } : x)) })} />
            <Num className="h-11 min-w-0 w-full" value={b.rate} onNum={(v) => up({ ...r, bindings: r.bindings.map((x) => (x.id === b.id ? { ...x, rate: v } : x)) })} />
            <Button size="icon" variant="ghost" className="text-destructive" aria-label="মুছুন" onClick={() => up({ ...r, bindings: r.bindings.filter((x) => x.id !== b.id) })}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={() => up({ ...r, bindings: [...r.bindings, { id: newRateId(), name: "", rate: 0 }] })}><Plus className="h-4 w-4" /> বাঁধাই যোগ</Button>
      </div>
      <Button variant="outline" size="sm" onClick={() => { if (window.confirm("লেজারের সব রেট শুরুর নমুনায় ফিরবে?")) { up(defaultRates()); window.location.reload(); } }}>নমুনা রেটে ফেরত</Button>
    </div>
  );
}
