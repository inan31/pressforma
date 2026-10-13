import { useEffect, useState } from "react";
import { Copy, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { CENTRAL_KINDS, isCentral, lastSeen, loadCentralCache, loadToggles, markSeen, refreshCentral, saveToggles, type CentralKind } from "@/lib/central";
import { usePresetLists, savePapers, savePlates, saveSizes } from "@/lib/settings/presets";

const LABEL: Record<CentralKind, string> = { papers: "কাগজের দাম", plates: "প্লেটের দাম", sizes: "কাজের মাপ", costGroups: "খরচের তালিকা" };
const nid = () => Math.random().toString(36).slice(2, 10);
const d = (s?: string) => (s ? new Date(s).toLocaleDateString("en-GB") : "—");

/** Member opt-in to the owner's live বাজারদর, plus what changed since last visit. */
export default function CentralPanel() {
  const [t, setT] = useState(loadToggles);
  const [cache, setCache] = useState(loadCentralCache);
  const [seen] = useState(lastSeen);
  const { papers, plates, sizes } = usePresetLists();
  useEffect(() => {
    const f = () => { setCache(loadCentralCache()); setT(loadToggles()); };
    window.addEventListener("pf:settings-changed", f);
    void refreshCentral();
    return () => { window.removeEventListener("pf:settings-changed", f); markSeen(); };
  }, []);
  const news = cache.history.filter((h) => h.changed_at > seen && t[h.kind as CentralKind]).slice(0, 10);
  const any = CENTRAL_KINDS.some((k) => (cache.data[k] || []).length);
  const copy = (kind: "papers" | "plates" | "sizes", item: { id: string; name: string }) => {
    const c = { ...item, id: nid(), name: item.name + " (নিজের)" };
    if (kind === "papers") savePapers([...papers, c as (typeof papers)[number]]);
    if (kind === "plates") savePlates([...plates, c as (typeof plates)[number]]);
    if (kind === "sizes") saveSizes([...sizes, c as (typeof sizes)[number]]);
  };
  const lists = { papers, plates, sizes };
  return (
    <section className="space-y-3 rounded-xl border-2 border-accent/60 bg-accent/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="text-lg font-bold">PressForma বাজারদর</h2><p className="text-sm text-muted-foreground">চালু করলে আমাদের নিয়মিত আপডেট করা দাম আপনার তালিকায় নিজে আসবে। নিজের জিনিসও পাশে থাকবে।</p></div>
        <Button size="sm" variant="outline" onClick={() => void refreshCentral()}><RefreshCw className="h-4 w-4" /> নতুন দাম আনুন</Button>
      </div>
      {!any && <p className="text-sm text-muted-foreground">এখনো কোনো বাজারদর পাওয়া যায়নি (মেয়াদ চালু থাকলে নতুন দাম আসবে)।</p>}
      {news.length > 0 && <div className="rounded-lg border border-warning bg-warning/10 p-3 text-sm"><strong>দাম বদলেছে:</strong>{news.map((h) => <p key={h.id}>• {h.name}: {h.old_price} → <b>{h.new_price}</b> ({d(h.changed_at)})</p>)}</div>}
      <div className="grid gap-2 sm:grid-cols-2">
        {CENTRAL_KINDS.map((k) => (
          <label key={k} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background p-3">
            <span><b>{LABEL[k]}</b><span className="block text-xs text-muted-foreground">শেষ আপডেট: {d(cache.updated[k])}</span></span>
            <Switch checked={t[k]} onCheckedChange={(v) => { const n = { ...t, [k]: v }; setT(n); saveToggles(n); }} />
          </label>
        ))}
      </div>
      {(["papers", "plates", "sizes"] as const).filter((k) => t[k]).map((k) => {
        const l = (lists[k] as { id: string; name: string; price?: string; qty?: number; w?: number; h?: number }[]).filter(isCentral);
        return l.length ? <div key={k} className="space-y-1"><p className="text-sm font-semibold">{LABEL[k]} (বাজারদর)</p>{l.map((x) => (
          <div key={x.id} className="flex items-center justify-between gap-2 border-t border-border py-1 text-sm">
            <span>{x.name} <span className="tabular-nums text-muted-foreground">{k === "sizes" ? `${x.w}×${x.h}` : `৳${x.price}${x.qty ? ` / ${x.qty} শিট` : ""}`}</span></span>
            <Button size="sm" variant="ghost" onClick={() => copy(k, x)}><Copy className="h-4 w-4" /> নিজের কপি</Button>
          </div>))}</div> : null;
      })}
    </section>
  );
}
