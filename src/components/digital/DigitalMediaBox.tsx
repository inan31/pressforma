import { useEffect, useState } from "react";
import { Plus, Trash2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loadMedia, saveMedia, loadWaste, saveWaste, defaultMedia, newMediaId, loadBoards, saveBoards, type BoardPreset } from "@/lib/digital/media";
import { rollSqft, type DigitalMedia, type DigitalWaste } from "@/lib/digital/compute";

const n = (s: string) => { const v = parseFloat(String(s).replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))); return Number.isFinite(v) ? v : 0; };

/** Settings box: the shop's own roll media list + default waste for digital printing. */
export default function DigitalMediaBox() {
  const [list, setList] = useState<DigitalMedia[]>(loadMedia);
  const [waste, setWaste] = useState<DigitalWaste>(loadWaste);
  const [boards, setBoards] = useState<BoardPreset[]>(loadBoards);
  useEffect(() => {
    const on = () => { setList(loadMedia()); setWaste(loadWaste()); setBoards(loadBoards()); };
    window.addEventListener("pf-digital-media", on);
    return () => window.removeEventListener("pf-digital-media", on);
  }, []);
  const up = (next: DigitalMedia[]) => { setList(next); saveMedia(next); };
  const patch = (id: string, p: Partial<DigitalMedia>) => up(list.map((m) => (m.id === id ? { ...m, ...p } : m)));
  const upB = (next: BoardPreset[]) => { setBoards(next); saveBoards(next); };
  const patchB = (id: string, p: Partial<BoardPreset>) => upB(boards.map((b) => (b.id === id ? { ...b, ...p } : b)));
  const upW = (p: Partial<DigitalWaste>) => { const w = { ...waste, ...p }; setWaste(w); saveWaste(w); };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border-2 border-foreground/20 bg-muted/40 p-3">
        <p className="mb-2 text-sm font-bold">1. রোলের নষ্ট ও ফাঁক সেটিং</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {([
            ["startFt", "শুরুতে নষ্ট (ফুট)"],
            ["sideIn", "দুই পাশে কিনারা (ইঞ্চি)"],
            ["gapIn", "দুই কাজের ফাঁক (ইঞ্চি)"],
            ["overlapIn", "জোড়ায় বাড়তি (ইঞ্চি)"],
          ] as const).map(([k, l]) => (
            <label key={k} className="text-xs font-semibold text-muted-foreground">
              {l}
              <Input inputMode="decimal" value={waste[k] ? String(waste[k]) : ""} onChange={(e) => upW({ [k]: n(e.target.value) })} className="mt-1 h-10" />
            </label>
          ))}
        </div>
      </div>
      <p className="text-sm font-bold">2. রোলের মিডিয়া</p>
      <div className="space-y-2">
        {list.map((m) => (
          <div key={m.id} className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-foreground/15 p-2">
            <Input value={m.name} onChange={(e) => patch(m.id, { name: e.target.value })} className="h-11 w-full min-w-0 sm:h-10 sm:w-52" placeholder="নাম (যেমন চায়না সাদা PVC)" aria-label="মিডিয়ার নাম" />
            <label className="flex items-center gap-1 text-xs">চওড়া<Input inputMode="decimal" value={String(m.widthFt)} onChange={(e) => patch(m.id, { widthFt: n(e.target.value) })} className="h-10 w-20" />ফুট</label>
            <label className="flex items-center gap-1 text-xs">লম্বা<Input inputMode="decimal" value={String(m.lengthFt)} onChange={(e) => patch(m.id, { lengthFt: n(e.target.value) })} className="h-10 w-20" />ফুট</label>
            <label className="flex items-center gap-1 text-xs">কেনা ৳<Input inputMode="decimal" value={String(m.buyRate || "")} onChange={(e) => patch(m.id, { buyRate: n(e.target.value) })} className="h-10 w-20" /></label>
            <label className="flex items-center gap-1 text-xs">বিক্রি ৳<Input inputMode="decimal" value={String(m.sellRate || "")} onChange={(e) => patch(m.id, { sellRate: n(e.target.value) })} className="h-10 w-20" /></label>
            <span className="rounded-md bg-muted px-2 py-1 text-xs font-semibold">পুরো রোল {rollSqft(m)} sq ft</span>
            <Button size="icon" variant="ghost" className="ml-auto text-destructive" aria-label="মুছুন" onClick={() => window.confirm("এই মিডিয়া মুছবেন?") && up(list.filter((x) => x.id !== m.id))}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => up([...list, { id: newMediaId(), name: "", kind: "PVC", widthFt: 3, lengthFt: 164, buyRate: 0, sellRate: 0 }])}><Plus className="h-4 w-4" /> মিডিয়া যোগ</Button>
        <Button variant="ghost" onClick={() => window.confirm("শুরুর নমুনা তালিকা ফিরিয়ে আনবেন? নিজের বদল মুছে যাবে।") && up(defaultMedia())}><RotateCcw className="h-4 w-4" /> নমুনা তালিকা ফেরত</Button>
      </div>
      <p className="text-xs text-muted-foreground">দাম প্রতি স্কয়ার ফিট। কেনা দাম = আপনার মিডিয়ার খরচ, বিক্রি দাম = কাস্টমারের রেট (ফাঁকা রাখলে হিসাবের পাতায় লিখবেন)।</p>
      <div className="rounded-xl border-2 border-foreground/20 p-3">
        <p className="mb-2 text-sm font-bold">3. PVC / ফোম বোর্ড</p>
        <div className="space-y-2">
          {boards.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-foreground/15 p-2">
              <Input value={b.name} onChange={(e) => patchB(b.id, { name: e.target.value })} className="h-11 w-full min-w-0 sm:h-10 sm:w-52" placeholder="যেমন 5mm PVC বোর্ড" aria-label="বোর্ডের নাম" />
              <label className="flex items-center gap-1 text-xs">চওড়া<Input inputMode="decimal" value={String(b.wFt || "")} onChange={(e) => patchB(b.id, { wFt: n(e.target.value) })} className="h-10 w-20" />ফুট</label>
              <label className="flex items-center gap-1 text-xs">লম্বা<Input inputMode="decimal" value={String(b.hFt || "")} onChange={(e) => patchB(b.id, { hFt: n(e.target.value) })} className="h-10 w-20" />ফুট</label>
              <label className="flex items-center gap-1 text-xs">দাম ৳<Input inputMode="decimal" value={String(b.price || "")} onChange={(e) => patchB(b.id, { price: n(e.target.value) })} className="h-10 w-24" /></label>
              <Button size="icon" variant="ghost" className="ml-auto text-destructive" aria-label="মুছুন" onClick={() => window.confirm("এই বোর্ড মুছবেন?") && upB(boards.filter((x) => x.id !== b.id))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
        <Button variant="outline" className="mt-2" onClick={() => upB([...boards, { id: newMediaId(), name: "", wFt: 0, hFt: 0, price: 0 }])}><Plus className="h-4 w-4" /> বোর্ড যোগ</Button>
      </div>
    </div>
  );
}
