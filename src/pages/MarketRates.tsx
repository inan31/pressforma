import MarketDisclaimerBox from "@/components/MarketDisclaimerBox";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { markSeen } from "@/lib/central";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { GuestStartCard } from "@/components/auth/GuestDialogs";
import { loadMedia, saveMedia, loadBoards, saveBoards, type BoardPreset } from "@/lib/digital/media";
import { loadRates, saveRates } from "@/lib/laser/rates";
import type { DigitalMedia } from "@/lib/digital/compute";
import type { LaserPaper } from "@/lib/laser/compute";
import { ArrowLeft, Copy, RefreshCw, TrendingDown, TrendingUp } from "lucide-react";
import { toast } from "sonner";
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
  const { user, loading, marketOk, accessLoading } = useAuth();
  if (!loading && !user) {
    return <div className="container max-w-3xl py-8"><GuestStartCard titleBn="বাজারদর" titleEn="Market Rates" descBn="কাগজ, বোর্ড ও প্রিন্টিং বাজারদর দেখতে এক ক্লিকে গেস্ট পরিচয় শুরু করুন (ফ্রি ট্রায়ালে বাজারদর খোলা থাকবে) অথবা সাইন ইন করুন।" descEn="Start a 1-click guest account (market rates are included in the free trial) or sign in to browse market rates." /></div>;
  }
  if (accessLoading) return <div className="container py-10 text-muted-foreground">তথ্য আসছে…</div>;
  if (!marketOk) return <div className="container max-w-xl space-y-3 py-12 text-center"><h1 className="text-2xl font-bold">বাজারদর দেখতে প্ল্যান লাগবে</h1><p className="text-muted-foreground">ট্রায়াল বা সাবস্ক্রিপশন চালু থাকলে বাজারদর দেখা যাবে। "পুরো অ্যাপ" অথবা "শুধু বাজারদর" প্ল্যান নিতে আমাদের সাথে যোগাযোগ করুন।</p><Button asChild variant="outline"><Link to="/plans">প্ল্যান দেখুন</Link></Button></div>;
  return <MarketRatesInner />;
}

function MarketRatesInner() {
  const [cache, setCache] = useState(loadCentralCache);
  const location = useLocation(), navigate = useNavigate();
  const [seg, part] = (location.hash.slice(1) || "offset").split("-");
  const segment = seg === "digital" || seg === "laser" ? seg : "offset";
  const offPart = ["papers", "plates", "sizes", "cost"].includes(part) ? part : "papers";
  const go = (h: string) => navigate({ pathname: location.pathname, search: location.search, hash: `#${h}` }, { replace: true });
  const [, bump] = useState(0);
  const sameName = (a: string, b: string) => a.trim() === b.trim();
  const copyMedia = (list: DigitalMedia[]) => { const own = loadMedia(); const add = list.filter((x) => !own.some((o) => sameName(o.name, x.name))).map((x) => ({ ...x, id: nid() })); saveMedia([...own, ...add]); bump((n) => n + 1); toast.success(add.length ? `${add.length}টি মিডিয়া কপি হয়েছে — সেটিংয়ে দেখুন` : "আগেই আপনার তালিকায় আছে"); };
  const copyLaser = (list: LaserPaper[]) => { const r = loadRates(); const add = list.filter((x) => !r.papers.some((o) => sameName(o.name, x.name))).map((x) => ({ ...x, id: nid() })); saveRates({ ...r, papers: [...r.papers, ...add] }); bump((n) => n + 1); toast.success(add.length ? `${add.length}টি কাগজ কপি হয়েছে — সেটিংয়ে দেখুন` : "আগেই আপনার তালিকায় আছে"); };
  const copyBoards = (list: BoardPreset[]) => { const own = loadBoards(); const add = list.filter((x) => !own.some((o) => sameName(o.name, x.name))).map((x) => ({ ...x, id: nid() })); saveBoards([...own, ...add]); bump((n) => n + 1); toast.success(add.length ? `${add.length}টি বোর্ড কপি হয়েছে — সেটিংয়ে দেখুন` : "সবগুলো আগেই আপনার তালিকায় আছে"); };
  const [status, setStatus] = useState("আগের সংরক্ষিত দাম");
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
      <div className="flex flex-col gap-2 rounded-xl border-2 border-border bg-card p-3">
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
    const l = ((cache.data[kind] as Item[] | undefined) ?? []).filter((x) => (x.name || "").trim());
    if (!l.length) return null;
    return (
      <section className={`space-y-3 rounded-2xl border-[3px] p-4 ${tone}`}>
        <h2 className="font-display text-xl font-bold">{title} <span className="text-sm font-normal text-muted-foreground">({l.length}) · শেষ আপডেট {dt(cache.updated[kind])}</span></h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{l.map((x) => <Card key={x.id} kind={kind} x={x} />)}</div>
      </section>
    );
  };
  const groups = (cache.data.costGroups as CostGroup[] | undefined) ?? [];
  const media = ((cache.data.digitalMedia as DigitalMedia[] | undefined) ?? []).filter((x) => x.name?.trim());
  const boards = ((cache.data.digitalBoards as BoardPreset[] | undefined) ?? []).filter((x) => x.name?.trim());
  const laser = ((cache.data.laserPapers as LaserPaper[] | undefined) ?? []).filter((x) => x.name?.trim());
  const empty = !["papers", "plates", "sizes", "costGroups", "digitalMedia", "laserPapers", "digitalBoards"].some((k) => ((cache.data as Record<string, unknown[]>)[k] || []).length);

  return (
    <div className="container max-w-6xl space-y-5 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Button variant="outline" size="sm" asChild><Link to="/settings"><ArrowLeft className="mr-1 h-4 w-4" />সেটিং</Link></Button>
          <h1 className="font-display text-2xl font-bold">PressForma বাজারদর</h1>
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-bold ${status === "সর্বশেষ তথ্য পাওয়া গেছে" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}><span className={`h-2.5 w-2.5 rounded-full ${status === "সর্বশেষ তথ্য পাওয়া গেছে" ? "bg-success" : "bg-muted-foreground"}`} />{status === "সর্বশেষ তথ্য পাওয়া গেছে" ? "লাইভ" : status}</span>
            <span className="text-muted-foreground">শেষ আপডেট: {dt(latest)} · দাম বাজার অনুযায়ী বদলাতে পারে</span>
          </p>
        </div>
        <Button variant="outline" onClick={() => void update().then(ok => ok ? toast.success("সর্বশেষ দাম পাওয়া গেছে") : toast.error("নতুন তথ্য আনা যায়নি"))}><RefreshCw className="h-4 w-4" /> নতুন দাম আনুন</Button>
      </div>
      <MarketDisclaimerBox />
      {!empty && <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-lg border-2 border-border bg-card p-3"><p className="text-xs text-muted-foreground">তালিকার মোট তথ্য</p><p className="font-display text-2xl font-bold">{(["papers", "plates", "sizes"] as const).reduce((n, k) => n + (((cache.data[k] as Item[]) || []).filter((x) => x.name?.trim()).length), 0) + groups.reduce((n, g) => n + g.items.length, 0)}</p></div>
        <div className="rounded-lg border-2 border-border bg-card p-3 sm:col-span-2"><p className="text-xs text-muted-foreground">সাম্প্রতিক দাম পরিবর্তন</p>{cache.history.length ? cache.history.slice(0, 3).map((h) => <p key={h.id} className="text-sm">• {h.name}: আগে {h.old_price} → এখন <b>{h.new_price}</b><span className="block text-xs text-muted-foreground">{dt(h.changed_at)}</span></p>) : <p className="text-sm text-muted-foreground">এখনো দাম পরিবর্তনের রেকর্ড নেই</p>}</div>
      </div>}
      {empty && <p className="rounded-lg border-2 border-dashed border-border p-8 text-center text-muted-foreground">এখনো কোনো বাজারদর পাওয়া যায়নি। মেয়াদ চালু থাকলে নতুন দাম এখানে আসবে।</p>}
      <div className="grid grid-cols-3 gap-2">{([["offset", "অফসেট সেকশন"], ["digital", "ডিজিটাল প্রিন্ট মিডিয়া"], ["laser", "কালার লেজার / ফটোকপি"]] as const).map(([id, label]) => <Button key={id} variant={segment === id ? "default" : "outline"} aria-pressed={segment === id} className="h-auto min-h-12 whitespace-normal border-2 px-2 py-2 text-sm sm:min-h-14 sm:px-3 sm:py-3 sm:text-base" onClick={() => go(id)}>{label}</Button>)}</div>
      {segment === "offset" && <div className="flex flex-wrap gap-2">{([["papers", "কাগজের দাম"], ["plates", "প্লেটের দাম"], ["sizes", "কাজের মাপ"], ["cost", "খরচের তালিকা"]] as const).map(([id, label]) => <Button key={id} size="sm" variant={offPart === id ? "default" : "outline"} aria-pressed={offPart === id} className="rounded-lg border-2 font-semibold" onClick={() => go(`offset-${id}`)}>{label}</Button>)}</div>}
      {segment === "offset" && offPart === "papers" && (section("papers", "কাগজের দাম", "border-primary/60 bg-primary/5") ?? <Empty />)}
      {segment === "offset" && offPart === "plates" && (section("plates", "প্লেটের দাম", "border-accent/60 bg-accent/5") ?? <Empty />)}
      {segment === "offset" && offPart === "sizes" && (section("sizes", "কাজের মাপ", "border-success/60 bg-success/5") ?? <Empty />)}
      {segment === "offset" && offPart === "cost" && !groups.length && <Empty />}
      {segment === "digital" && (media.length || boards.length ? <>{media.length > 0 && <section className="space-y-3 rounded-2xl border-[3px] border-primary/60 bg-primary/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-xl font-bold">ডিজিটাল প্রিন্ট মিডিয়া <span className="text-sm font-normal text-muted-foreground">({media.length}) · শেষ আপডেট {dt(cache.updated.digitalMedia)}</span></h2><Button size="sm" variant="outline" onClick={() => copyMedia(media)}><Copy className="h-4 w-4" /> সব কপি</Button></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{media.map((x) => { const mine = loadMedia().some((o) => sameName(o.name, x.name)); const t = trendOf(cache.history, x.id); return <div key={x.id} className="flex flex-col gap-2 rounded-xl border-2 border-border bg-card p-3"><p className="font-semibold leading-tight">{x.name}</p><p className="font-display text-2xl font-bold tabular-nums">৳{x.buyRate}<span className="text-sm font-normal text-muted-foreground"> / বর্গফুট</span></p><p className="text-sm text-muted-foreground">{x.kind} · চওড়া {x.widthFt} ফুট · রোল {x.lengthFt} ফুট</p>{t.dir !== 0 && <p className={`flex items-center gap-1 text-xs ${t.dir > 0 ? "text-destructive" : "text-success"}`}>{t.dir > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}আগে ৳{t.old} · {dt(t.at)}</p>}<Button size="sm" variant={mine ? "outline" : "default"} className="mt-auto" onClick={() => copyMedia([x])}><Copy className="h-4 w-4" /> {mine ? "আপনার তালিকায় আছে" : "নিজের তালিকায় কপি"}</Button></div>; })}</div>
      </section>}
      {boards.length > 0 && <section className="space-y-3 rounded-2xl border-[3px] border-primary/60 bg-primary/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-xl font-bold">PVC / ফোম বোর্ড <span className="text-sm font-normal text-muted-foreground">({boards.length}) · শেষ আপডেট {dt(cache.updated.digitalBoards)}</span></h2><Button size="sm" variant="outline" onClick={() => copyBoards(boards)}><Copy className="h-4 w-4" /> সব কপি</Button></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{boards.map((x) => { const mine = loadBoards().some((o) => sameName(o.name, x.name)); const t = trendOf(cache.history, x.id); return <div key={x.id} className="flex flex-col gap-2 rounded-xl border-2 border-border bg-card p-3"><p className="font-semibold leading-tight">{x.name}</p><p className="font-display text-2xl font-bold tabular-nums">৳{x.price}<span className="text-sm font-normal text-muted-foreground"> / বোর্ড</span></p><p className="text-sm text-muted-foreground">{x.wFt} × {x.hFt} ফুট</p>{t.dir !== 0 && <p className={`flex items-center gap-1 text-xs ${t.dir > 0 ? "text-destructive" : "text-success"}`}>{t.dir > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}আগে ৳{t.old} · {dt(t.at)}</p>}<Button size="sm" variant={mine ? "outline" : "default"} className="mt-auto" onClick={() => copyBoards([x])}><Copy className="h-4 w-4" /> {mine ? "আপনার তালিকায় আছে" : "নিজের তালিকায় কপি"}</Button></div>; })}</div>
      </section>}</> : <Empty />)}
      {segment === "laser" && (laser.length ? <section className="space-y-3 rounded-2xl border-[3px] border-accent/60 bg-accent/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-xl font-bold">কালার লেজার / ফটোকপি <span className="text-sm font-normal text-muted-foreground">({laser.length}) · শেষ আপডেট {dt(cache.updated.laserPapers)}</span></h2><Button size="sm" variant="outline" onClick={() => copyLaser(laser)}><Copy className="h-4 w-4" /> সব কপি</Button></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{laser.map((x) => { const mine = loadRates().papers.some((o) => sameName(o.name, x.name)); const t = trendOf(cache.history, x.id); return <div key={x.id} className="flex flex-col gap-2 rounded-xl border-2 border-border bg-card p-3"><p className="font-semibold leading-tight">{x.name}</p><p className="font-display text-xl font-bold tabular-nums">এক পিঠ ৳{x.one}{x.two > 0 && <> · দুই পিঠ ৳{x.two}</>}</p><p className="text-sm text-muted-foreground">{x.w} × {x.h} ইঞ্চি · প্রতি শিট</p>{t.dir !== 0 && <p className={`flex items-center gap-1 text-xs ${t.dir > 0 ? "text-destructive" : "text-success"}`}>{t.dir > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}আগে {t.old} · {dt(t.at)}</p>}<Button size="sm" variant={mine ? "outline" : "default"} className="mt-auto" onClick={() => copyLaser([x])}><Copy className="h-4 w-4" /> {mine ? "আপনার তালিকায় আছে" : "নিজের তালিকায় কপি"}</Button></div>; })}</div>
      </section> : <Empty />)}
      {segment === "offset" && offPart === "cost" && groups.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold">খরচের তালিকা <span className="text-sm font-normal text-muted-foreground">· শেষ আপডেট {dt(cache.updated.costGroups)}</span></h2>
          {groups.map((g, gi) => {
            const copyable = g.items.filter((i) => !i.refOnly);
            return (
              <div key={g.id} className={`space-y-2 rounded-2xl border-[3px] p-3 ${GROUP_TONES[gi % GROUP_TONES.length]}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className={`text-lg font-bold ${GROUP_TEXT[gi % GROUP_TEXT.length]}`}>{g.name}</h3>
                  {copyable.length > 0 && <Button size="sm" variant="outline" onClick={() => copyCost(g, copyable)}><Copy className="h-4 w-4" /> পুরো ভাগ কপি</Button>}
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {g.items.filter((i) => i.name.trim()).map((i) => (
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

function Empty() { return <p className="rounded-lg border-2 border-dashed border-border p-8 text-center text-muted-foreground">এই ভাগে এখনো কোনো বাজারদর দেওয়া হয়নি।</p>; }
