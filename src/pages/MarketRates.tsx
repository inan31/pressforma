import { useEffect, useState } from "react";
import { markSeen } from "@/lib/central";
import { Link } from "react-router-dom";
import { ArrowLeft, Copy, RefreshCw, TrendingDown, TrendingUp, Search } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { copyCostItems, loadCentralCache, refreshCentral, trendOf } from "@/lib/central";
import { usePresetLists, savePapers, savePlates, saveSizes, paperQty, paperSheetPrice, type PaperPreset } from "@/lib/settings/presets";
import { loadCostGroups, saveCostGroups, type CostGroup, type CostPreset } from "@/lib/press/costLine";
import { GROUP_TONES, GROUP_TEXT } from "@/components/press/CostPresetsBox";

const nid = () => Math.random().toString(36).slice(2, 10);
const dt = (s?: string) => (s ? new Date(s).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
type Item = { id: string; name: string; price?: string; qty?: number; w?: number; h?: number; note?: string };

/** Member view of the owner's live বাজারদর with copy-to-own buttons. */
export default function MarketRates() {
  const [cache, setCache] = useState(loadCentralCache);
  const [status, setStatus] = useState("আগের সংরক্ষিত দাম"), [search, setSearch] = useState(""), [kindFilter, setKindFilter] = useState("all");
  const match = (name: string) => name.toLowerCase().includes(search.trim().toLowerCase());
  const update = async () => { setStatus("নতুন তথ্য আসছে…"); const ok = await refreshCentral(); setStatus(ok ? "সর্বশেষ তথ্য পাওয়া গেছে" : "নতুন তথ্য আনা যায়নি · আগের সংরক্ষিত দাম"); return ok; };
  const { papers, plates, sizes } = usePresetLists();
  useEffect(() => {
    const f = () => setCache(loadCentralCache());
    window.addEventListener("pf:settings-changed", f);
    void update();
    const ch = supabase.channel("central-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "central_presets" }, () => { void update().then(ok => { if(ok) toast.info("নতুন বাজারদর এসেছে"); }); })
      .subscribe();
    return () => { window.removeEventListener("pf:settings-changed", f); supabase.removeChannel(ch); markSeen(); };
  }, []);
  const latest = Object.values(cache.updated).sort().pop();
  const has = (kind: "papers" | "plates" | "sizes", x: Item) => ({ papers, plates, sizes }[kind] as Item[]).some((o) => !o.id.startsWith("c:") && o.name.replace(/\s*\(নিজের\)$/, "") === x.name);
  const copy = (kind: "papers" | "plates" | "sizes", x: Item) => {
    const { note: _n, ...rest } = x; const c = { ...rest, id: nid() };
    if (kind === "papers") savePapers([...papers, c as (typeof papers)[number]]);
    if (kind === "plates") savePlates([...plates, c as (typeof plates)[number]]);
    if (kind === "sizes") saveSizes([...sizes, c as (typeof sizes)[number]]);
    toast.success("কপি হয়েছে — সেটিংয়ে দেখুন");
  };
  const copyCost = (g: CostGroup, items: CostPreset[]) => {
    const own = loadCostGroups().filter((x) => !x.id.startsWith("c:"));
    saveCostGroups(copyCostItems(own, g.name, items));
    toast.success(`কপি হয়েছে — সেটিংয়ের "${g.name}" ভাগে দেখুন`);
  };
  const price = (kind: string, x: Item) => kind === "sizes" ? `${x.w} × ${x.h}` : `৳${x.price ?? ""}`;

  const Card = ({ kind, x }: { kind: "papers" | "plates" | "sizes"; x: Item }) => {
    const t = trendOf(cache.history, x.id);
    return (
      <div className="flex flex-col gap-2 rounded-lg border-2 border-border bg-card p-3">
        <p className="font-semibold leading-tight">{x.name}</p>
        <p className="font-display text-2xl font-bold tabular-nums">{price(kind, x)}{kind === "papers" ? <span className="text-sm font-normal text-muted-foreground"> / {paperQty(x as PaperPreset)} শিট</span> : kind === "plates" ? <span className="text-sm font-normal text-muted-foreground"> / প্লেট</span> : null}</p>
        {kind === "papers" && <p className="text-sm text-muted-foreground">{x.w} × {x.h} ইঞ্চি · প্রতি শিট ৳{paperSheetPrice(x as PaperPreset) || "—"}</p>}
        {t.dir !== 0 && <p className={`flex items-center gap-1 text-xs ${t.dir > 0 ? "text-destructive" : "text-success"}`}>{t.dir > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}আগে {t.old} · {dt(t.at)}</p>}
        {x.note && <details className="rounded-md bg-muted/60 px-2 py-1 text-xs"><summary className="cursor-pointer font-semibold">বিস্তারিত</summary><p className="mt-1 whitespace-pre-line">{x.note}</p></details>}
        <Button size="sm" variant={has(kind, x) ? "outline" : "default"} className="mt-auto" onClick={() => copy(kind, x)}><Copy className="h-4 w-4" /> {has(kind, x) ? "আবার কপি" : "নিজের তালিকায় কপি"}</Button>
      </div>
    );
  };
  const section = (kind: "papers" | "plates" | "sizes", title: string, tone: string) => {
    const l = ((cache.data[kind] as Item[] | undefined) ?? []).filter((x) => (x.name || "").trim() && match(x.name));
    if (!l.length || (kindFilter !== "all" && kindFilter !== kind)) return null;
    return (
      <section className={`space-y-3 border-t-2 pt-7 ${tone}`}>
        <h2 className="font-display text-xl font-bold">{title} <span className="text-sm font-normal text-muted-foreground">({l.length}) · শেষ আপডেট {dt(cache.updated[kind])}</span></h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{l.map((x) => <Card key={x.id} kind={kind} x={x} />)}</div>
      </section>
    );
  };
  const groups = (cache.data.costGroups as CostGroup[] | undefined) ?? [];
  const empty = !["papers", "plates", "sizes", "costGroups"].some((k) => ((cache.data as Record<string, unknown[]>)[k] || []).length);

  return (
    <div className="container max-w-6xl space-y-9 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Button variant="outline" size="sm" asChild><Link to="/settings"><ArrowLeft className="mr-1 h-4 w-4" />সেটিং</Link></Button>
          <h1 className="font-display text-2xl font-bold">PressForma বাজারদর</h1>
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold text-muted-foreground">{status}</span>
            <span className="text-muted-foreground">শেষ আপডেট: {dt(latest)} · দাম বাজার অনুযায়ী বদলাতে পারে</span>
          </p>
        </div>
        <Button variant="outline" onClick={() => void update().then(ok => ok ? toast.success("সর্বশেষ দাম পাওয়া গেছে") : toast.error("নতুন তথ্য আনা যায়নি"))}><RefreshCw className="h-4 w-4" /> নতুন দাম আনুন</Button>
      </div>
      <div className="flex flex-wrap gap-3"><div className="flex flex-1 min-w-0 items-center gap-2"><Search className="h-4 w-4 shrink-0 text-muted-foreground"/><Input aria-label="বাজারদর খুঁজুন" placeholder="নাম দিয়ে খুঁজুন" value={search} onChange={e=>setSearch(e.target.value)}/></div><select aria-label="বাজারদরের বিভাগ" className="h-10 max-w-full rounded-md border border-input bg-background px-3" value={kindFilter} onChange={e=>setKindFilter(e.target.value)}>{[["all","সব বিভাগ"],["papers","কাগজ"],["plates","প্লেট"],["sizes","মাপ"],["costGroups","খরচের ভাগ"]].map(([k,l])=><option key={k} value={k}>{l}</option>)}</select></div>
      {!empty && <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-lg border-2 border-border bg-card p-3"><p className="text-xs text-muted-foreground">তালিকার মোট তথ্য</p><p className="font-display text-2xl font-bold">{(["papers", "plates", "sizes"] as const).reduce((n, k) => n + (((cache.data[k] as Item[]) || []).filter((x) => x.name?.trim()).length), 0) + groups.reduce((n, g) => n + g.items.length, 0)}</p></div>
        <div className="rounded-lg border-2 border-border bg-card p-3 sm:col-span-2"><p className="text-xs text-muted-foreground">সাম্প্রতিক দাম পরিবর্তন</p>{cache.history.length ? cache.history.slice(0, 3).map((h) => <p key={h.id} className="text-sm">• {h.name}: আগে {h.old_price} → এখন <b>{h.new_price}</b><span className="block text-xs text-muted-foreground">{dt(h.changed_at)}</span></p>) : <p className="text-sm text-muted-foreground">এখনো দাম পরিবর্তনের রেকর্ড নেই</p>}</div>
      </div>}
      {empty && <p className="rounded-lg border-2 border-dashed border-border p-8 text-center text-muted-foreground">এখনো কোনো বাজারদর পাওয়া যায়নি। মেয়াদ চালু থাকলে নতুন দাম এখানে আসবে।</p>}
      {section("papers", "কাগজের দাম", "border-primary/60")}
      {section("plates", "প্লেটের দাম", "border-accent/60")}
      {section("sizes", "কাজের মাপ", "border-success/60")}
      {groups.length > 0 && (kindFilter === "all" || kindFilter === "costGroups") && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold">খরচের তালিকা <span className="text-sm font-normal text-muted-foreground">· শেষ আপডেট {dt(cache.updated.costGroups)}</span></h2>
          {groups.filter(g => match(g.name) || g.items.some(i => match(i.name))).map((g, gi) => {
            const copyable = g.items.filter((i) => !i.refOnly);
            return (
              <div key={g.id} className={`space-y-2 border-t-2 pt-6 pb-3 ${GROUP_TONES[gi % GROUP_TONES.length]}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className={`text-lg font-bold ${GROUP_TEXT[gi % GROUP_TEXT.length]}`}>{g.name}</h3>
                  {copyable.length > 0 && <Button size="sm" variant="outline" onClick={() => copyCost(g, copyable)}><Copy className="h-4 w-4" /> পুরো ভাগ কপি</Button>}
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {g.items.filter((i) => i.name.trim() && (match(g.name) || match(i.name))).map((i) => (
                    <div key={i.id} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background p-2">
                      <span className="min-w-0"><b>{i.name}</b><span className="block text-sm tabular-nums text-muted-foreground">{i.f.filter(Boolean).join(" × ") || i.total || "—"}</span>{i.note && <details className="mt-1 text-xs"><summary className="cursor-pointer font-semibold">বিস্তারিত</summary><p className="mt-1 whitespace-pre-line">{i.note}</p></details>}</span>
                      {i.refOnly ? <span className="shrink-0 rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">শুধু ধারণার জন্য</span>
                        : <Button size="sm" variant="ghost" onClick={() => copyCost(g, [i])}><Copy className="h-4 w-4" /> কপি</Button>}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
