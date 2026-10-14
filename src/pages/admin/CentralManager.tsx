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

const nid = () => Math.random().toString(36).slice(2, 10);
const num = (v: string) => v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[।,]/g, ".").replace(/[^\d.]/g, "");
/** Numeric box that keeps the typed text (so "22." stays while typing a decimal) and reports a number. */
function NumBox({ value, onNum, className, placeholder }: { value: number; onNum: (n: number) => void; className?: string; placeholder?: string }) {
  const [txt, setTxt] = useState(value ? String(value) : "");
  useEffect(() => { if (Number(txt || 0) !== (value || 0)) setTxt(value ? String(value) : ""); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Input className={className} inputMode="decimal" value={txt} placeholder={placeholder} onChange={(e) => { const t = num(e.target.value); setTxt(t); onNum(Number(t) || 0); }} />;
}
type Data = { papers: PaperPreset[]; plates: PlatePreset[]; sizes: SizePreset[]; costGroups: CostGroup[] };
const LABEL: Record<CentralKind, string> = { papers: "কাগজ", plates: "প্লেট", sizes: "কাজের মাপ", costGroups: "খরচের ভাগ" };

/** Owner's central বাজারদর editor; saving pushes to every opted-in member and logs price changes. */
export default function CentralManager({onDirty}:{onDirty?:(dirty:boolean)=>void}) {
  const [d, setD] = useState<Data>({ papers: [], plates: [], sizes: [], costGroups: [] });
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
    const next: Data = { papers: [], plates: [], sizes: [], costGroups: DEFAULT_COST_GROUPS };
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
  const up = <K extends "papers" | "plates" | "sizes">(k: K, id: string, p: Partial<Data[K][number]>) => set(k, (d[k] as { id: string }[]).map((x) => (x.id === id ? { ...x, ...p } : x)) as Data[K]);
  const del = <K extends "papers" | "plates" | "sizes">(k: K, id: string) => set(k, (d[k] as { id: string }[]).filter((x) => x.id !== id) as Data[K]);
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-border pb-5">
        <p className="text-sm text-muted-foreground">কাগজ, প্লেট, মাপ, খরচ — যা বদলাবেন, "আপডেট করুন" চাপলে সব একসাথে কাস্টমারদের বাজারদর পাতায় চলে যাবে।</p>
        <Button size="lg" disabled={busy || !orig || !dirty} onClick={save}><Save className="h-4 w-4" /> {busy ? "সংরক্ষণ চলছে…" : "আপডেট করুন"}</Button>
      </div>
      <div className="flex flex-wrap gap-2">{(Object.keys(LABEL) as CentralKind[]).map((k) => <Button key={k} size="sm" variant={tab === k ? "default" : "outline"} onClick={() => setTab(k)}>{LABEL[k]}</Button>)}</div>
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
      {tab === "costGroups" && <CostGroupsEditor groups={d.costGroups} onChange={(g) => set("costGroups", g)} admin />}
    </div>
  );
}
