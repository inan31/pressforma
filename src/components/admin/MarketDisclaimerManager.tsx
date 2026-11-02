import { useEffect, useState } from "react";
import { Save, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { MARKET_DISCLAIMER_DEFAULT, normalizeMarketDisclaimer, type MarketDisclaimer } from "@/lib/marketDisclaimer";

export default function MarketDisclaimerManager() {
  const [d, setD] = useState<MarketDisclaimer>(MARKET_DISCLAIMER_DEFAULT);
  const [busy, setBusy] = useState(false);
  useEffect(() => { supabase.from("site_pages").select("data").eq("slug", "market-disclaimer").maybeSingle().then(({ data }) => { if (data) setD(normalizeMarketDisclaimer(data.data)); }); }, []);
  async function save() {
    setBusy(true);
    const clean = normalizeMarketDisclaimer(d);
    const { error } = await supabase.from("site_pages").upsert({ slug: "market-disclaimer", data: clean as never, updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) toast.error("সেভ হয়নি"); else { setD(clean); toast.success("সেভ হয়েছে"); }
  }
  const set = (k: keyof MarketDisclaimer, v: string) => setD(x => ({ ...x, [k]: v }));
  return (
    <div className="space-y-3 rounded-2xl border-2 border-border bg-surface p-4">
      <div>
        <h2 className="text-lg font-bold">বাজারদর পাতার সতর্কবার্তা</h2>
        <p className="text-sm text-muted-foreground">বাজারদর পাতার উপরে যে বড় বক্স দেখায় তার লেখা। কোনো ঘর ফাঁকা রাখলে আগের লেখা থাকবে।</p>
      </div>
      <label className="flex items-center gap-3 text-sm font-semibold"><Switch checked={d.enabled} onCheckedChange={v => setD(x => ({ ...x, enabled: v }))} />{d.enabled ? "বক্স চালু" : "বক্স বন্ধ"}</label>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2 rounded-xl border-2 border-border p-3">
          <h3 className="font-bold">বাংলা অংশ</h3>
          <Input data-no-tx value={d.bnTitle} onChange={e => set("bnTitle", e.target.value)} />
          <Textarea data-no-tx rows={6} value={d.bnBody} onChange={e => set("bnBody", e.target.value)} />
        </div>
        <div className="space-y-2 rounded-xl border-2 border-border p-3">
          <h3 className="font-bold">English অংশ</h3>
          <Input data-no-tx value={d.enTitle} onChange={e => set("enTitle", e.target.value)} />
          <Textarea data-no-tx rows={6} value={d.enBody} onChange={e => set("enBody", e.target.value)} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={save} disabled={busy}><Save />সেভ করুন</Button>
        <Button type="button" variant="outline" onClick={() => setD(MARKET_DISCLAIMER_DEFAULT)}><RotateCcw />আগের লেখায় ফেরত (সেভ চাপলে কার্যকর)</Button>
      </div>
    </div>
  );
}
