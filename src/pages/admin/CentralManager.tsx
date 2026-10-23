import { useEffect, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { refreshCentral, type CentralKind } from "@/lib/central";
import { CostGroupsEditor } from "@/components/press/CostPresetsBox";
import { DEFAULT_COST_GROUPS, type CostGroup } from "@/lib/press/costLine";
import type { PaperPreset, PlatePreset, SizePreset } from "@/lib/settings/presets";
import type { Json } from "@/integrations/supabase/types";
import type { DigitalMedia } from "@/lib/digital/compute";
import type { LaserPaper } from "@/lib/laser/compute";
import { loadMedia, loadBoards, type BoardPreset } from "@/lib/digital/media";
import { loadRates } from "@/lib/laser/rates";

const nid = () => Math.random().toString(36).slice(2, 10);
const num = (v: string) => v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[।]/g, ".").replace(/[^\d.]/g, "");
/** Numeric box that keeps the typed text (so "22." stays while typing a decimal) and reports a number. */
function NumBox({ value, onNum, className, placeholder }: { value: number; onNum: (n: number) => void; className?: string; placeholder?: string }) {
  const [txt, setTxt] = useState(value ? String(value) : "");
  useEffect(() => { if (Number(txt || 0) !== (value || 0)) setTxt(value ? String(value) : ""); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Input className={className} inputMode="decimal" value={txt} placeholder={placeholder} onChange={(e) => { const t = num(e.target.value); setTxt(t); onNum(Number(t) || 0); }} />;
}
type Data = { papers: PaperPreset[]; plates: PlatePreset[]; sizes: SizePreset[]; costGroups: CostGroup[]; digitalMedia: DigitalMedia[]; laserPapers: LaserPaper[]; digitalBoards: BoardPreset[] };
const LABEL: Record<CentralKind, string> = { papers: "কাগজ", plates: "প্লেট", sizes: "কাজের মাপ", costGroups: "খরচের ভাগ", digitalMedia: "ডিজিটাল মিডিয়া", laserPapers: "লেজার কাগজ", digitalBoards: "PVC / ফোম বোর্ড" };
const SEGMENTS: [string, string, CentralKind[]][] = [["offset", "অফসেট সেকশন", ["papers", "plates", "sizes", "costGroups"]], ["digital", "ডিজিটাল প্রিন্ট মিডিয়া", ["digitalMedia", "digitalBoards"]], ["laser", "কালার লেজার / ফটোকপি", ["laserPapers"]]];

/** Owner's central বাজারদর editor; saving pushes to every opted-in member and logs price changes. */
export default function CentralManager({onDirty}:{onDirty?:(dirty:boolean)=>void}) {
  const [d, setD] = useState<Data>({ papers: [], plates: [], sizes: [], costGroups: [], digitalMedia: [], laserPapers: [], digitalBoards: [] });
  const [orig, setOrig] = useState<Data | null>(null);
  const [upd, setUpd] = useState<Partial<Record<CentralKind, string>>>({});
  const [tab, setTab] = useState<CentralKind>("papers");
  const [busy, setBusy] = useState(false);
  const dirty = orig !== null && JSON.stringify(orig) !== JSON.stringify(d);
  useEffect(()=>{onDirty?.(dirty);return()=>onDirty?.(false);},[dirty,onDirty]);
  useEffect(() => { const warn = (e: BeforeUnloadEvent) => { if(dirty){e.preventDefault();e.returnValue="";} }; window.addEventListener("beforeunload",warn); return () => window.removeEventListener("beforeunload",warn); }, [dirty]);
  async function load() {
    const { data, error } = await supabase.from("central_presets").select("*");
    if (error) return toast.error("বাজারদর পড়া যায়নি");
    const next: Data = { papers: [], plates: [], sizes: [], costGroups: DEFAULT_COST_GROUPS, digitalMedia: [], laserPapers: [], digitalBoards: [] };
    const u: Partial<Record<CentralKind, string>> = {};
    for (const r of data || []) { (next as Record<string, unknown>)[r.kind] = r.data; u[r.kind as CentralKind] = r.updated_at; }
    setD(next); setOrig(JSON.parse(JSON.stringify(next))); setUpd(u);
  }
  useEffect(() => { void load(); }, []);
  async function save() {
    setBusy(true);
    try {
      const { data: changed, error } = await supabase.rpc("admin_publish_market", { p_data: d as unknown as Json, p_expected: upd as unknown as Json });
      if (error) throw error;
      toast.success(changed ? `${changed}টি বিভাগ আপডেট হয়েছে` : "কোনো পরিবর্তন নেই");
      await load(); void refreshCentral();
    } catch { toast.error("সংরক্ষণ হয়নি; অন্য কেউ বদলে থাকলে পাতা আবার খুলুন"); } finally { setBusy(false); }
  }
  const set = <K extends CentralKind>(k: K, v: Data[K]) => setD({ ...d, [k]: v });
  const up = <K extends "papers" | "plates" | "sizes" | "digitalMedia" | "laserPapers" | "digitalBoards">(k: K, id: string, p: Partial<Data[K][number]>) => set(k, (d[k] as { id: string }[]).map((x) => (x.id === id ? { ...x, ...p } : x)) as Data[K]);
  const del = <K extends "papers" | "plates" | "sizes" | "digitalMedia" | "laserPapers" | "digitalBoards">(k: K, id: string) => set(k, (d[k] as { id: string }[]).filter((x) => x.id !== id) as Data[K]);
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-border pb-5">
        <p className="text-sm text-muted-foreground">অফসেট, ডিজিটাল মিডিয়া, লেজার — যা বদলাবেন, "আপডেট করুন" চাপলে সব একসাথে কাস্টমারদের বাজারদর পাতায় চলে যাবে।</p>
        <Button size="lg" disabled={busy || !orig || !dirty} onClick={save}><Save className="h-4 w-4" /> {busy ? "সংরক্ষণ চলছে…" : "আপডেট করুন"}</Button>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">{SEGMENTS.map(([id, name, kinds]) => <Button key={id} size="lg" variant={kinds.includes(tab) ? "default" : "outline"} className="h-auto whitespace-normal border-2 py-3" onClick={() => setTab(kinds[0])}>{name}</Button>)}</div>
      {SEGMENTS.map((sg) => sg[2]).filter((ks) => ks.length > 1 && ks.includes(tab)).map((ks) => <div key={ks[0]} className="flex flex-wrap gap-2">{ks.map((k) => <Button key={k} size="sm" variant={tab === k ? "default" : "outline"} onClick={() => setTab(k)}>{LABEL[k]}</Button>)}</div>)}
      <p className="text-sm text-muted-foreground">শেষ আপডেট: {upd[tab] ? new Date(upd[tab] || "").toLocaleString("en-GB") : "এখনো পাঠানো হয়নি"}</p>
      {tab === "papers" && <div className="space-y-2">{d.papers.map((p) => (
        <div key={p.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-2">
          <Input className="h-10 w-48" value={p.name} placeholder="নাম, যেমন অফসেট 80gsm 23×36" onChange={(e) => up("papers", p.id, { name: e.target.value })} />
          <NumBox className="h-10 w-16" value={p.w} placeholder="W" onNum={(n) => up("papers", p.id, { w: n })} />×
          <NumBox className="h-10 w-16" value={p.h} placeholder="H" onNum={(n) => up("papers", p.id, { h: n })} />
          <NumBox className="h-10 w-20" value={p.qty} placeholder="শিট" onNum={(n) => up("papers", p.id, { qty: n })} />
          <span className="text-sm">শিট =</span>
          <Input className="h-10 w-24" inputMode="decimal" value={p.price} placeholder="৳" onChange={(e) => up("papers", p.id, { price: num(e.target.value) })} />
          <Button size="icon" variant="ghost" className="text-destructive" onClick={() => del("papers", p.id)}><Trash2 className="h-4 w-4" /></Button>
          <Input className="h-9 basis-full text-sm" value={(p as { note?: string }).note || ""} placeholder="বিস্তারিত / বোঝানোর কথা (ঐচ্ছিক)" onChange={(e) => up("papers", p.id, { note: e.target.value } as never)} />
        </div>))}
        <Button variant="outline" onClick={() => set("papers", [...d.papers, { id: nid(), name: "", w: 23, h: 36, qty: 500, price: "" }])}><Plus className="h-4 w-4" /> কাগজ যোগ</Button></div>}
      {tab === "plates" && <div className="space-y-2">{d.plates.map((p) => (
        <div key={p.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-2"><Input className="h-10 w-48" value={p.name} placeholder="যেমন GTO প্লেট" onChange={(e) => up("plates", p.id, { name: e.target.value })} />
          <Input className="h-10 w-28" inputMode="decimal" value={p.price} placeholder="৳" onChange={(e) => up("plates", p.id, { price: num(e.target.value) })} />
          <Button size="icon" variant="ghost" className="text-destructive" onClick={() => del("plates", p.id)}><Trash2 className="h-4 w-4" /></Button><Input className="h-9 basis-full text-sm" value={(p as { note?: string }).note || ""} placeholder="বিস্তারিত / বোঝানোর কথা (ঐচ্ছিক)" onChange={(e) => up("plates", p.id, { note: e.target.value } as never)} /></div>))}
        <Button variant="outline" onClick={() => set("plates", [...d.plates, { id: nid(), name: "", price: "" }])}><Plus className="h-4 w-4" /> প্লেট যোগ</Button></div>}
      {tab === "sizes" && <div className="space-y-2">{d.sizes.map((p) => (
        <div key={p.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-2"><Input className="h-10 w-44" value={p.name} placeholder="নাম" onChange={(e) => up("sizes", p.id, { name: e.target.value })} />
          <NumBox className="h-10 w-20" value={p.w} placeholder="W (ইঞ্চি)" onNum={(n) => up("sizes", p.id, { w: n })} />×
          <NumBox className="h-10 w-20" value={p.h} placeholder="H (ইঞ্চি)" onNum={(n) => up("sizes", p.id, { h: n })} />
          <Button size="icon" variant="ghost" className="text-destructive" onClick={() => del("sizes", p.id)}><Trash2 className="h-4 w-4" /></Button><Input className="h-9 basis-full text-sm" value={(p as { note?: string }).note || ""} placeholder="বিস্তারিত / বোঝানোর কথা (ঐচ্ছিক)" onChange={(e) => up("sizes", p.id, { note: e.target.value } as never)} /></div>))}
        <Button variant="outline" onClick={() => set("sizes", [...d.sizes, { id: nid(), name: "", w: 0, h: 0 }])}><Plus className="h-4 w-4" /> মাপ যোগ</Button></div>}
      {tab === "digitalMedia" && <div className="space-y-2">
        <Button variant="secondary" onClick={() => { const mine = loadMedia(); const have = new Set(d.digitalMedia.map((x) => x.name.trim())); const add = mine.filter((x) => !have.has(x.name.trim())).map((x) => ({ ...x, id: nid() })); set("digitalMedia", [...d.digitalMedia, ...add]); toast.success(`${add.length}টি মিডিয়া আনা হয়েছে`); }}>আমার সেটিং থেকে আনুন</Button>
        {d.digitalMedia.map((p) => (
        <div key={p.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-2">
          <Input className="h-10 w-52" value={p.name} placeholder="যেমন চায়না সাদা PVC 5.25 ফুট" onChange={(e) => up("digitalMedia", p.id, { name: e.target.value })} />
          <Input className="h-10 w-24" value={p.kind} placeholder="ধরন" onChange={(e) => up("digitalMedia", p.id, { kind: e.target.value })} />
          <span className="text-sm">চওড়া</span><NumBox className="h-10 w-16" value={p.widthFt} placeholder="ফুট" onNum={(n) => up("digitalMedia", p.id, { widthFt: n })} />
          <span className="text-sm">রোল</span><NumBox className="h-10 w-16" value={p.lengthFt} placeholder="ফুট" onNum={(n) => up("digitalMedia", p.id, { lengthFt: n })} />
          <span className="text-sm">৳/বর্গফুট</span><NumBox className="h-10 w-20" value={p.buyRate} placeholder="৳" onNum={(n) => up("digitalMedia", p.id, { buyRate: n })} />
          <Button size="icon" variant="ghost" className="text-destructive" onClick={() => del("digitalMedia", p.id)}><Trash2 className="h-4 w-4" /></Button>
        </div>))}
        <Button variant="outline" onClick={() => set("digitalMedia", [...d.digitalMedia, { id: nid(), name: "", kind: "PVC", widthFt: 0, lengthFt: 164, buyRate: 0, sellRate: 0 }])}><Plus className="h-4 w-4" /> মিডিয়া যোগ</Button></div>}
      {tab === "digitalBoards" && <div className="space-y-2">
        <Button variant="secondary" onClick={() => { const mine = loadBoards(); const have = new Set(d.digitalBoards.map((x) => x.name.trim())); const add = mine.filter((x) => x.name.trim() && !have.has(x.name.trim())).map((x) => ({ ...x, id: nid() })); set("digitalBoards", [...d.digitalBoards, ...add]); toast.success(add.length ? `${add.length}টি বোর্ড আনা হলো — "আপডেট করুন" চাপুন` : "নতুন কিছু নেই"); }}>আমার সেটিং থেকে বোর্ড আনুন</Button>
        {d.digitalBoards.map((p) => (
        <div key={p.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-2">
          <Input className="h-10 w-52" value={p.name} placeholder="যেমন PVC বোর্ড 5mm" onChange={(e) => up("digitalBoards", p.id, { name: e.target.value })} />
          <NumBox className="h-10 w-16" value={p.wFt} placeholder="চওড়া" onNum={(n) => up("digitalBoards", p.id, { wFt: n })} />×
          <NumBox className="h-10 w-16" value={p.hFt} placeholder="লম্বা" onNum={(n) => up("digitalBoards", p.id, { hFt: n })} /><span className="text-sm">ফুট</span>
          <span className="text-sm">৳/বোর্ড</span><NumBox className="h-10 w-20" value={p.price} placeholder="৳" onNum={(n) => up("digitalBoards", p.id, { price: n })} />
          <Button size="icon" variant="ghost" className="text-destructive" onClick={() => del("digitalBoards", p.id)}><Trash2 className="h-4 w-4" /></Button>
        </div>))}
        <Button variant="outline" onClick={() => set("digitalBoards", [...d.digitalBoards, { id: nid(), name: "", wFt: 4, hFt: 8, price: 0 }])}><Plus className="h-4 w-4" /> বোর্ড যোগ</Button></div>}
      {tab === "laserPapers" && <div className="space-y-2">
        <Button variant="secondary" onClick={() => { const mine = loadRates().papers; const have = new Set(d.laserPapers.map((x) => x.name.trim())); const add = mine.filter((x) => !have.has(x.name.trim())).map((x) => ({ ...x, id: nid() })); set("laserPapers", [...d.laserPapers, ...add]); toast.success(`${add.length}টি কাগজ আনা হয়েছে`); }}>আমার সেটিং থেকে আনুন</Button>
        {d.laserPapers.map((p) => (
        <div key={p.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-2">
          <Input className="h-10 w-48" value={p.name} placeholder="যেমন আর্ট পেপার A4" onChange={(e) => up("laserPapers", p.id, { name: e.target.value })} />
          <select className="h-10 rounded-md border border-input bg-background px-2" value={p.kind} onChange={(e) => up("laserPapers", p.id, { kind: e.target.value as LaserPaper["kind"] })}><option value="offset">অফসেট</option><option value="art">আর্ট</option><option value="sticker">স্টিকার</option></select>
          <NumBox className="h-10 w-16" value={p.w} placeholder="W" onNum={(n) => up("laserPapers", p.id, { w: n })} />×<NumBox className="h-10 w-16" value={p.h} placeholder="H" onNum={(n) => up("laserPapers", p.id, { h: n })} />
          <span className="text-sm">এক পিঠ ৳</span><NumBox className="h-10 w-16" value={p.one} onNum={(n) => up("laserPapers", p.id, { one: n })} />
          <span className="text-sm">দুই পিঠ ৳</span><NumBox className="h-10 w-16" value={p.two} onNum={(n) => up("laserPapers", p.id, { two: n })} />
          <Button size="icon" variant="ghost" className="text-destructive" onClick={() => del("laserPapers", p.id)}><Trash2 className="h-4 w-4" /></Button>
        </div>))}
        <Button variant="outline" onClick={() => set("laserPapers", [...d.laserPapers, { id: nid(), name: "", kind: "offset", w: 8.27, h: 11.69, one: 0, two: 0 }])}><Plus className="h-4 w-4" /> কাগজ যোগ</Button></div>}
      {tab === "costGroups" && <CostGroupsEditor groups={d.costGroups} onChange={(g) => set("costGroups", g)} admin />}
    </div>
  );
}
