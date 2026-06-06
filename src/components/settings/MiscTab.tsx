import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MiscSettings } from "@/lib/settings/v2/types";
import NumField from "@/components/ui/NumField";

type Props = { misc: MiscSettings; onChange: (next: MiscSettings) => void; bn: boolean };

const cell = "h-8 text-sm";

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs font-medium">{label}</Label>
      {children}
      {hint && <p className="text-[10px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

export default function MiscTab({ misc, onChange, bn }: Props) {
  const upd = (patch: Partial<MiscSettings>) => onChange({ ...misc, ...patch });
  const num = (v: string) => Number(v) || 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Row label={bn ? "কাটিং প্রতি কাট (৳)" : "Cutting per cut (৳)"}>
        <NumField  className={cell} inputMode="decimal" value={misc.cuttingPerCut} onChange={(e) => upd({ cuttingPerCut: num(e.target.value) })} />
      </Row>

      <Row label={bn ? "Lamination Matte (প্রতি sqft ৳)" : "Lamination Matte (per sqft ৳)"}>
        <NumField  className={cell} inputMode="decimal" value={misc.laminationMattePerSqft} onChange={(e) => upd({ laminationMattePerSqft: num(e.target.value) })} />
      </Row>

      <Row label={bn ? "Lamination Gloss (প্রতি sqft ৳)" : "Lamination Gloss (per sqft ৳)"}>
        <NumField  className={cell} inputMode="decimal" value={misc.laminationGlossPerSqft} onChange={(e) => upd({ laminationGlossPerSqft: num(e.target.value) })} />
      </Row>

      <Row label={bn ? "Makeready wastage (শিট)" : "Makeready wastage (sheets)"} hint={bn ? "প্রতি চাকার শুরুতে নষ্ট হয় যত শিট" : "Sheets wasted at the start of each run"}>
        <NumField  className={cell} inputMode="numeric" value={misc.makereadyWastage} onChange={(e) => upd({ makereadyWastage: num(e.target.value) })} />
      </Row>

      <Row label={bn ? "Run wastage %" : "Run wastage %"} hint={bn ? "চাকা চলার সময় নষ্টের শতাংশ (যেমন 3 = ৩%)" : "Wastage during press run (e.g. 3 = 3%)"}>
        <NumField  className={cell} inputMode="decimal" step="0.5" value={Math.round(misc.runWastagePct * 1000) / 10} onChange={(e) => upd({ runWastagePct: num(e.target.value) / 100 })} />
      </Row>

      <Row label={bn ? "Default Profit %" : "Default Profit %"}>
        <NumField  className={cell} inputMode="decimal" value={misc.defaultProfitPct} onChange={(e) => upd({ defaultProfitPct: num(e.target.value) })} />
      </Row>

      <Row label={bn ? "Default VAT %" : "Default VAT %"}>
        <NumField  className={cell} inputMode="decimal" value={misc.defaultVatPct} onChange={(e) => upd({ defaultVatPct: num(e.target.value) })} />
      </Row>

      <Row label={bn ? "Carrying charge (৳)" : "Carrying charge (৳)"} hint={bn ? "প্রতি জব ডেলিভারির খরচ" : "Delivery charge per job"}>
        <NumField  className={cell} inputMode="decimal" value={misc.carrying} onChange={(e) => upd({ carrying: num(e.target.value) })} />
      </Row>
    </div>
  );
}
