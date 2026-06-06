import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PaperRow } from "@/lib/settings/v2/types";
import NumField from "@/components/ui/NumField";

const newId = (p: string) => `${p}-${Math.random().toString(36).slice(2, 7)}`;
const cell = "h-8 text-sm";

export default function PaperTab({
  papers, onChange, bn,
}: { papers: PaperRow[]; onChange: (next: PaperRow[]) => void; bn: boolean }) {
  const upd = (i: number, patch: Partial<PaperRow>) => {
    const a = [...papers]; a[i] = { ...a[i], ...patch }; onChange(a);
  };
  const del = (i: number) => onChange(papers.filter((_, x) => x !== i));
  const add = () => onChange([
    ...papers,
    { id: newId("p"), nameBn: "নতুন কাগজ", nameEn: "New Paper", gsm: 80, pricePerRim: 0 },
  ]);

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-border overflow-hidden">
        <div className="hidden md:grid grid-cols-[1fr_1fr_90px_140px_44px] gap-2 px-3 py-2 bg-muted/50 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
          <div>{bn ? "নাম (বাংলা)" : "Name (Bn)"}</div>
          <div>{bn ? "নাম (English)" : "Name (En)"}</div>
          <div>GSM</div>
          <div>{bn ? "প্রতি রিম (৳)" : "Per rim (৳)"}</div>
          <div />
        </div>
        <div className="divide-y divide-border">
          {papers.map((p, i) => (
            <div key={p.id} className="grid grid-cols-2 md:grid-cols-[1fr_1fr_90px_140px_44px] gap-2 px-3 py-2 items-center">
              <Input className={cell} value={p.nameBn} onChange={(e) => upd(i, { nameBn: e.target.value })} placeholder="বাংলা নাম" />
              <Input className={cell} value={p.nameEn} onChange={(e) => upd(i, { nameEn: e.target.value })} placeholder="English name" />
              <NumField  className={cell} inputMode="numeric" value={p.gsm} onChange={(e) => upd(i, { gsm: Number(e.target.value) || 0 })} />
              <NumField  className={cell} inputMode="decimal" value={p.pricePerRim} onChange={(e) => upd(i, { pricePerRim: Number(e.target.value) || 0 })} />
              <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => del(i)} aria-label="Delete">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>
      <Button variant="outline" size="sm" onClick={add}>
        <Plus className="h-4 w-4 mr-1.5" />
        {bn ? "নতুন কাগজ যোগ করুন" : "Add paper"}
      </Button>
      <p className="text-[11px] text-muted-foreground">
        {bn ? "১ রিম = ৫০০ শিট (২৩×৩৬ reference)" : "1 rim = 500 sheets (23×36 reference)"}
      </p>
    </div>
  );
}
