import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { BoardRow } from "@/lib/settings/v2/types";
import NumField from "@/components/ui/NumField";

const newId = (p: string) => `${p}-${Math.random().toString(36).slice(2, 7)}`;
const cell = "h-8 text-sm";

export default function BoardTab({
  boards, onChange, bn,
}: { boards: BoardRow[]; onChange: (next: BoardRow[]) => void; bn: boolean }) {
  const upd = (i: number, patch: Partial<BoardRow>) => {
    const a = [...boards]; a[i] = { ...a[i], ...patch }; onChange(a);
  };
  const del = (i: number) => onChange(boards.filter((_, x) => x !== i));
  const add = () => onChange([
    ...boards,
    { id: newId("b"), nameBn: "নতুন বোর্ড", nameEn: "New Board", gsm: 300, wIn: 31.5, hIn: 41.5, pricePerSheet: 0 },
  ]);

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-border overflow-hidden">
        <div className="hidden md:grid grid-cols-[1fr_1fr_80px_80px_80px_140px_44px] gap-2 px-3 py-2 bg-muted/50 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
          <div>{bn ? "নাম (বাংলা)" : "Name (Bn)"}</div>
          <div>{bn ? "নাম (English)" : "Name (En)"}</div>
          <div>GSM</div>
          <div>W (in)</div>
          <div>H (in)</div>
          <div>{bn ? "প্রতি শিট (৳)" : "Per sheet (৳)"}</div>
          <div />
        </div>
        <div className="divide-y divide-border">
          {boards.map((b, i) => (
            <div key={b.id} className="grid grid-cols-2 md:grid-cols-[1fr_1fr_80px_80px_80px_140px_44px] gap-2 px-3 py-2 items-center">
              <Input className={cell} value={b.nameBn} onChange={(e) => upd(i, { nameBn: e.target.value })} placeholder="বাংলা নাম" />
              <Input className={cell} value={b.nameEn} onChange={(e) => upd(i, { nameEn: e.target.value })} placeholder="English name" />
              <NumField  className={cell} inputMode="numeric" value={b.gsm} onChange={(e) => upd(i, { gsm: Number(e.target.value) || 0 })} />
              <NumField  className={cell} inputMode="decimal" step="0.5" value={b.wIn} onChange={(e) => upd(i, { wIn: Number(e.target.value) || 0 })} />
              <NumField  className={cell} inputMode="decimal" step="0.5" value={b.hIn} onChange={(e) => upd(i, { hIn: Number(e.target.value) || 0 })} />
              <NumField  className={cell} inputMode="decimal" value={b.pricePerSheet} onChange={(e) => upd(i, { pricePerSheet: Number(e.target.value) || 0 })} />
              <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => del(i)} aria-label="Delete">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>
      <Button variant="outline" size="sm" onClick={add}>
        <Plus className="h-4 w-4 mr-1.5" />
        {bn ? "নতুন বোর্ড যোগ করুন" : "Add board"}
      </Button>
      <p className="text-[11px] text-muted-foreground">
        {bn ? "ডুপ্লেক্স BD-তে ৩১.৫×৪১.৫, সুইডিশ ২৮×৪৪ — দাম এক একটা শিটের জন্য।" : "Duplex 31.5×41.5, Swedish 28×44 — price per single sheet."}
      </p>
    </div>
  );
}
