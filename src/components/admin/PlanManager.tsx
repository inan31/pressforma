import { useEffect, useState } from "react";
import { Plus, Save, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { PLANS, toPlan, type Plan, type Region } from "@/lib/plans";

type Row = Plan & { featuresText: string; isNew?: boolean };
const toRow = (p: Plan, isNew = false): Row => ({ ...p, enabled: p.enabled !== false, featuresText: p.features.join("\n"), isNew });

export default function PlanManager({ region }: { region: Region }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("subscription_plans").select("*").eq("region", region).order("sort_order");
    if (error) toast.error("Could not load plans");
    setRows((data ?? []).map(r => toRow(toPlan(r as Record<string, unknown>))));
    setLoading(false);
  };
  useEffect(() => { void load(); }, [region]);
  const set = (i: number, patch: Partial<Row>) => setRows(r => r.map((x, j) => j === i ? { ...x, ...patch } : x));
  const save = async (r: Row, i: number) => {
    const id = r.id.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-");
    if (!id || !r.name.trim()) return toast.error("Enter both plan code and name");
    const { error } = await supabase.from("subscription_plans").upsert({ id, name: r.name.trim(), price: Number(r.price) || 0, per: r.per, note: r.note, badge: r.badge ?? "", features: r.featuresText.split("\n").map(s => s.trim()).filter(Boolean), enabled: r.enabled !== false, sort_order: i, region, currency: region === "bd" ? "BDT" : "USD", updated_at: new Date().toISOString() });
    if (error) return toast.error("Save failed");
    toast.success("Saved"); void load();
  };
  const remove = async (r: Row) => {
    if (!r.isNew) { if (!confirm(`Delete plan "${r.name}"?`)) return; const { error } = await supabase.from("subscription_plans").delete().eq("id", r.id); if (error) return toast.error("Delete failed"); }
    void load();
  };
  const move = async (i: number, d: number) => {
    const j = i + d; if (j < 0 || j >= rows.length) return;
    const next = [...rows]; [next[i], next[j]] = [next[j], next[i]]; setRows(next);
    await Promise.all(next.filter(x => !x.isNew).map((x, k) => supabase.from("subscription_plans").update({ sort_order: k }).eq("id", x.id)));
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="text-lg font-bold">{region === "bd" ? "Bangladesh Plans" : "International Plans"}</h2><p className="text-sm text-muted-foreground">Plans listed here appear on the public Plans and Register pages.</p></div>
        <div className="flex gap-2">
          {!rows.length && !loading && region === "intl" && <Button variant="outline" onClick={() => setRows(PLANS.map(p => toRow(p, true)))}>Start from Samples</Button>}
          <Button onClick={() => setRows(r => [...r, toRow({ id: "", name: "", price: 0, per: "/ month", note: "", features: [] }, true)])}><Plus />New Plan</Button>
        </div>
      </div>
      {loading ? <p className="text-sm text-muted-foreground">Loading…</p> : rows.map((r, i) => (
        <article key={(r.id || "new") + i} className="space-y-3 rounded-xl border-2 border-border bg-surface p-4" data-no-tx>
          <div className="grid gap-3 sm:grid-cols-4">
            <label className="text-xs font-semibold">Code (ID)<Input value={r.id} disabled={!r.isNew} onChange={e => set(i, { id: e.target.value })} placeholder="monthly" /></label>
            <label className="text-xs font-semibold">Name<Input value={r.name} onChange={e => set(i, { name: e.target.value })} /></label>
            <label className="text-xs font-semibold">{region === "bd" ? "Price (BDT)" : "Price (USD)"}<Input inputMode="decimal" value={String(r.price)} onChange={e => set(i, { price: e.target.value.replace(/[^0-9.]/g, "") as unknown as number })} /></label>
            <label className="text-xs font-semibold">Billing Period<Input value={r.per} onChange={e => set(i, { per: e.target.value })} placeholder="/ month" /></label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold">Short Note<Input value={r.note} onChange={e => set(i, { note: e.target.value })} /></label>
            <label className="text-xs font-semibold">Badge (Optional)<Input value={r.badge ?? ""} onChange={e => set(i, { badge: e.target.value })} placeholder="Best value" /></label>
          </div>
          <label className="block text-xs font-semibold">Features (one per line)<Textarea rows={4} value={r.featuresText} onChange={e => set(i, { featuresText: e.target.value })} /></label>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-sm"><Switch checked={r.enabled !== false} onCheckedChange={v => set(i, { enabled: v })} />Enabled</label>
            <div className="ml-auto flex gap-2">
              <Button size="icon" variant="ghost" onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp /></Button>
              <Button size="icon" variant="ghost" onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown /></Button>
              <Button variant="outline" onClick={() => remove(r)}><Trash2 />Delete</Button>
              <Button onClick={() => save(r, i)}><Save />Save</Button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
