import { useEffect, useState } from "react";
import { Plus, Save, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import BdSignupManager from "./BdSignupManager";
import { PLANS, toPlan, type Plan, type Region } from "@/lib/plans";

type Row = Plan & { featuresText: string; isNew?: boolean };
const toRow = (p: Plan, isNew = false): Row => ({ ...p, enabled: p.enabled !== false, featuresText: p.features.join("\n"), isNew });

export default function PlanManager() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [region, setRegion] = useState<Region>("bd");
  const [trial, setTrial] = useState("");
  useEffect(() => { void supabase.from("site_pages").select("data").eq("slug", "trial").maybeSingle().then(({ data }) => setTrial(String((data?.data as { days?: string } | null)?.days ?? ""))); }, []);
  const saveTrial = async () => {
    const { error } = await supabase.from("site_pages").upsert({ slug: "trial", data: { days: trial.replace(/[^0-9]/g, "") }, updated_at: new Date().toISOString() });
    if (error) toast.error("সেভ হয়নি"); else toast.success("ট্রায়াল সেভ হয়েছে");
  };
  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("subscription_plans").select("*").eq("region", region).order("sort_order");
    if (error) toast.error("প্ল্যান লোড হয়নি");
    setRows((data ?? []).map(r => toRow(toPlan(r as Record<string, unknown>))));
    setLoading(false);
  };
  useEffect(() => { void load(); }, [region]);
  const set = (i: number, patch: Partial<Row>) => setRows(r => r.map((x, j) => j === i ? { ...x, ...patch } : x));
  const save = async (r: Row, i: number) => {
    const id = r.id.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-");
    if (!id || !r.name.trim()) return toast.error("নাম ও কোড দিন");
    const { error } = await supabase.from("subscription_plans").upsert({ id, name: r.name.trim(), price: Number(r.price) || 0, per: r.per, note: r.note, badge: r.badge ?? "", features: r.featuresText.split("\n").map(s => s.trim()).filter(Boolean), enabled: r.enabled !== false, sort_order: i, region, currency: region === "bd" ? "BDT" : "USD", updated_at: new Date().toISOString() });
    if (error) return toast.error("সেভ হয়নি");
    toast.success("সেভ হয়েছে"); void load();
  };
  const remove = async (r: Row) => {
    if (!r.isNew) { if (!confirm(`"${r.name}" প্ল্যান মুছবেন?`)) return; const { error } = await supabase.from("subscription_plans").delete().eq("id", r.id); if (error) return toast.error("মোছা যায়নি"); }
    void load();
  };
  const move = async (i: number, d: number) => {
    const j = i + d; if (j < 0 || j >= rows.length) return;
    const next = [...rows]; [next[i], next[j]] = [next[j], next[i]]; setRows(next);
    await Promise.all(next.filter(x => !x.isNew).map((x, k) => supabase.from("subscription_plans").update({ sort_order: k }).eq("id", x.id)));
  };
  return (
    <div className="space-y-4">
      <BdSignupManager />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex w-full flex-wrap items-end gap-2 rounded-xl border-2 border-border bg-surface p-3">
          <label className="text-xs font-semibold">নতুন গ্রাহকের ট্রায়াল (দিন, ০ = বন্ধ)<Input inputMode="numeric" value={trial} onChange={e => setTrial(e.target.value.replace(/[^0-9]/g, ""))} className="w-32" /></label>
          <Button variant="outline" onClick={saveTrial}><Save />সেভ</Button>
          <p className="text-xs text-muted-foreground">ইমেইল যাচাইয়ের পর এত দিন সব কাজ খোলা থাকবে।</p>
        </div>
        <div className="flex w-full gap-2">{(["bd", "intl"] as const).map(k => <Button key={k} variant={region === k ? "default" : "outline"} onClick={() => setRegion(k)}>{k === "bd" ? "দেশীয় (৳)" : "আন্তর্জাতিক ($)"}</Button>)}</div>
        <div><h2 className="text-lg font-bold">{region === "bd" ? "দেশীয় প্ল্যান" : "আন্তর্জাতিক প্ল্যান"}</h2><p className="text-sm text-muted-foreground">এখানে যা থাকবে, Plans ও Register পাতায় সেটাই দেখাবে। কোনো প্ল্যান না থাকলে নমুনা দাম দেখায়।</p></div>
        <div className="flex gap-2">
          {!rows.length && !loading && region === "intl" && <Button variant="outline" onClick={() => setRows(PLANS.map(p => toRow(p, true)))}>নমুনা থেকে শুরু</Button>}
          <Button onClick={() => setRows(r => [...r, toRow({ id: "", name: "", price: 0, per: "/ month", note: "", features: [] }, true)])}><Plus />নতুন প্ল্যান</Button>
        </div>
      </div>
      {loading ? <p className="text-sm text-muted-foreground">লোড হচ্ছে…</p> : rows.map((r, i) => (
        <article key={(r.id || "new") + i} className="space-y-3 rounded-xl border-2 border-border bg-surface p-4" data-no-tx>
          <div className="grid gap-3 sm:grid-cols-4">
            <label className="text-xs font-semibold">কোড (ইংরেজি)<Input value={r.id} disabled={!r.isNew} onChange={e => set(i, { id: e.target.value })} placeholder="monthly" /></label>
            <label className="text-xs font-semibold">নাম<Input value={r.name} onChange={e => set(i, { name: e.target.value })} /></label>
            <label className="text-xs font-semibold">{region === "bd" ? "দাম (৳)" : "দাম (USD)"}<Input inputMode="decimal" value={String(r.price)} onChange={e => set(i, { price: e.target.value.replace(/[^0-9.]/g, "") as unknown as number })} /></label>
            <label className="text-xs font-semibold">সময়কাল<Input value={r.per} onChange={e => set(i, { per: e.target.value })} placeholder="/ month" /></label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold">ছোট বিবরণ<Input value={r.note} onChange={e => set(i, { note: e.target.value })} /></label>
            <label className="text-xs font-semibold">ব্যাজ (ঐচ্ছিক)<Input value={r.badge ?? ""} onChange={e => set(i, { badge: e.target.value })} placeholder="Best value" /></label>
          </div>
          <label className="block text-xs font-semibold">সুবিধা (প্রতি লাইনে একটা)<Textarea rows={4} value={r.featuresText} onChange={e => set(i, { featuresText: e.target.value })} /></label>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-sm"><Switch checked={r.enabled !== false} onCheckedChange={v => set(i, { enabled: v })} />চালু</label>
            <div className="ml-auto flex gap-2">
              <Button size="icon" variant="ghost" onClick={() => move(i, -1)} aria-label="উপরে"><ArrowUp /></Button>
              <Button size="icon" variant="ghost" onClick={() => move(i, 1)} aria-label="নিচে"><ArrowDown /></Button>
              <Button variant="outline" onClick={() => remove(r)}><Trash2 />মুছুন</Button>
              <Button onClick={() => save(r, i)}><Save />সেভ</Button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
