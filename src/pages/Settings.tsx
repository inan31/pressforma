import { toast } from "sonner";
import { resetToDefaults, isEditingDefaults } from "@/lib/defaults";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import CostPresetsBox from "@/components/press/CostPresetsBox";
import DigitalMediaBox from "@/components/digital/DigitalMediaBox";
import LaserRatesBox from "@/components/laser/LaserRatesBox";
import CentralPanel from "@/components/CentralPanel";
import { isCentral } from "@/lib/central";
import UnitToggle from "@/components/UnitToggle";
import { PinSettings } from "@/components/PinGate";
import UnitInput from "@/components/UnitInput";
import { useUnit } from "@/lib/useUnit";
import { UNIT_LABEL_SHORT } from "@/lib/units";
import { StepBox } from "@/components/press/StepUI";
import { usePresetLists, saveSizes, savePapers, savePlates, saveNoteGroups, loadNoteGroups, type NoteGroup, paperQty, paperSheetPrice, resetPresetLists, type NotePreset, type SizePreset, type PaperPreset, type PlatePreset } from "@/lib/settings/presets";
import { loadMachines, saveMachines, BUILTIN, type Machine } from "@/lib/magazine/machines";
import { newId } from "@/lib/gang/compute";

const n = (v: string) => { const x = parseFloat(v); return Number.isFinite(x) ? x : 0; };

export default function SettingsPage({ embedded = false }: { embedded?: boolean } = {}) {
  const { unit } = useUnit();
  const location = useLocation();
  const navigate = useNavigate();
  const hashSection = location.hash === "#digital" ? "digital" : location.hash === "#laser" ? "laser" : "offset";
  const [localSection, setLocalSection] = useState<string>("offset");
  const section = embedded ? localSection : hashSection;
  const u = UNIT_LABEL_SHORT[unit];
  const { sizes, papers, plates, notes } = usePresetLists();
  const [groups, setGroups] = useState<NoteGroup[]>(loadNoteGroups);
  const upG = (l: NoteGroup[]) => { setGroups(l); saveNoteGroups(l); };
  const patchG = (gid: string, p: Partial<NoteGroup>) => upG(groups.map((g) => (g.id === gid ? { ...g, ...p } : g)));
  const upRow = (g: NoteGroup, rid: string, p: Partial<NotePreset>) => patchG(g.id, { rows: g.rows.map((r) => (r.id === rid ? { ...r, ...p } : r)) });
  const moveG = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= groups.length) return; const l = [...groups]; [l[i], l[j]] = [l[j], l[i]]; upG(l); };
  const upPl = (id: string, p: Partial<PlatePreset>) => savePlates(plates.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const [ms, setMs] = useState<Machine[]>(loadMachines);
  const [more, setMore] = useState<Record<string, boolean>>({});
  const upMs = (l: Machine[]) => { setMs(l); saveMachines(l); };
  const upS = (id: string, p: Partial<SizePreset>) => saveSizes(sizes.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const upP = (id: string, p: Partial<PaperPreset>) => savePapers(papers.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const upM = (id: string, p: Partial<Machine>) => upMs(ms.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const editingDefaults = embedded || isEditingDefaults();
  const del = <T,>(ok: () => T) => { if (window.confirm("মুছবেন?")) ok(); };

  return (
    <div className={embedded ? "space-y-8" : "mx-auto max-w-4xl space-y-8 px-3 py-6"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {!embedded && <h1 className="text-2xl font-bold">সেটিং — প্রচলিত মাপ, মেশিন, কাগজ ও ম্যাটেরিয়াল, প্লেট</h1>}
        <div className="flex items-center gap-2">
          <UnitToggle />
          {!editingDefaults && <><AlertDialog><AlertDialogTrigger asChild><Button variant="outline">শুরুর সেটিং আনুন</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>শুরুর সেটিং আনবেন?</AlertDialogTitle><AlertDialogDescription>আপনার এখনকার কাগজ, প্লেট, মেশিন, ছাপার রেট ও খরচের জায়গায় অ্যাডমিনের দেওয়া শুরুর সেটিং বসবে। সেভ করা কাজ বদলাবে না।</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>না</AlertDialogCancel><AlertDialogAction onClick={async () => { try { if (await resetToDefaults()) { toast.success("শুরুর সেটিং আনা হয়েছে"); setTimeout(() => window.location.reload(), 400); } else toast.error("এখনো কোনো শুরুর সেটিং রাখা হয়নি"); } catch { toast.error("আনা যায়নি, ইন্টারনেট দেখুন"); } }}>হ্যাঁ, আনুন</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog><AlertDialog><AlertDialogTrigger asChild><Button variant="outline" className="border-destructive text-destructive">রিসেট</Button></AlertDialogTrigger><AlertDialogContent className="border-2 border-destructive"><AlertDialogHeader><AlertDialogTitle className="text-destructive">সাবধান! সব মুছে যাবে</AlertDialogTitle><AlertDialogDescription className="space-y-2 text-base text-foreground"><span className="block">আপনার নিজের যোগ করা সব কাগজ, প্লেট, কাজের মাপ ও মেশিন মুছে যাবে, শুধু শুরুর তালিকা ফিরে আসবে। এটা আর ফেরত আনা যাবে না।</span><span className="block text-muted-foreground">সেভ করা কাজ, অর্ডার ও বিল মুছবে না।</span><span className="block font-semibold">আপনি কি সত্যিই মুছে ফেলতে চান?</span></AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>না, রাখুন</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => { resetPresetLists(); upMs(BUILTIN.map((m) => ({ ...m }))); }}>হ্যাঁ, সব মুছে শুরু করুন</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></>}
        </div>
      </div>
      <p className="text-sm text-muted-foreground">এখানে যা লিখবেন, Job, Gang, Magazine-এর "প্রচলিত মাপ" বাক্সে সেটাই আসবে। প্রতিটা কাজে চাইলে হাতে বদলানো যাবে। মাপের একক উপরের টগলে বদলান (ভেতরে সব ইঞ্চিতেই জমা থাকে)।</p>
      {!embedded && <CentralPanel />}
      {!editingDefaults && <PinSettings />}

      <nav aria-label="প্রিন্টিং বিভাগ" className="grid grid-cols-3 gap-2">
        {([["offset", "অফসেট সেকশন"], ["digital", "ডিজিটাল প্রিন্ট মিডিয়া"], ["laser", "কালার লেজার প্রিন্টার / ফটোকপি"]] as const).map(([id, label]) => (
          <Button key={id} variant={section === id ? "default" : "outline"} className="h-auto min-h-12 whitespace-normal border-2 px-2 py-2 text-sm sm:min-h-14 sm:px-3 sm:py-3 sm:text-base" aria-pressed={section === id} onClick={() => embedded ? setLocalSection(id) : navigate({ pathname: location.pathname, hash: `#${id}` }, { replace: true })}>{label}</Button>
        ))}
      </nav>
      <div hidden={section !== "offset"} className="space-y-8" aria-label="অফসেট সেকশন">
      <StepBox n={1} title="কাজের প্রচলিত মাপ" hint="যেমন A4 8.5 × 11.25">
        <div className="space-y-2">
          {sizes.filter((x) => !isCentral(x)).map((x) => (
            <div key={x.id} className="flex flex-wrap items-center gap-2">
              <Input value={x.name} onChange={(e) => upS(x.id, { name: e.target.value })} className="h-11 w-full min-w-0 sm:h-10 sm:w-44" placeholder="নাম" />
              <UnitInput value={x.w ? String(x.w) : ""} onChange={(v) => upS(x.id, { w: n(v) })} className="h-10 w-20 rounded-md border border-border bg-background px-2 text-sm" ariaLabel="চওড়া" />
              <span>×</span>
              <UnitInput value={x.h ? String(x.h) : ""} onChange={(v) => upS(x.id, { h: n(v) })} className="h-10 w-20 rounded-md border border-border bg-background px-2 text-sm" ariaLabel="লম্বা" />
              <span className="text-xs text-muted-foreground">{u}</span>
              <Button size="icon" variant="ghost" className="text-destructive" onClick={() => del(() => saveSizes(sizes.filter((y) => y.id !== x.id)))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          <Button variant="outline" onClick={() => saveSizes([...sizes, { id: newId(), name: "নতুন মাপ", w: 0, h: 0 }])}><Plus className="h-4 w-4" /> মাপ যোগ</Button>
        </div>
      </StepBox>

      <StepBox n={2} title="মেশিন" hint="নাম, মাপ, প্লেট রেট, ছাপার রেট (প্রতি রং প্রতি 1000)">
        <div className="space-y-2">
          {ms.map((m) => (
            <div key={m.id} className="flex flex-wrap items-center gap-2">
              <Input value={m.name} onChange={(e) => upM(m.id, { name: e.target.value })} className="h-11 w-full min-w-0 sm:h-10 sm:w-36" />
              <UnitInput value={m.w ? String(m.w) : ""} onChange={(v) => upM(m.id, { w: n(v) })} className="h-10 w-20 rounded-md border border-border bg-background px-2 text-sm" ariaLabel="চওড়া" />
              <span>×</span>
              <UnitInput value={m.h ? String(m.h) : ""} onChange={(v) => upM(m.id, { h: n(v) })} className="h-10 w-20 rounded-md border border-border bg-background px-2 text-sm" ariaLabel="লম্বা" />
              <span className="text-xs text-muted-foreground">{u}</span>
              <Input inputMode="decimal" value={m.plateRate} placeholder="প্লেট ৳" onChange={(e) => upM(m.id, { plateRate: e.target.value })} className="h-10 w-24" />
              <Input inputMode="decimal" value={m.printRate} placeholder="ছাপা ৳/1000" onChange={(e) => upM(m.id, { printRate: e.target.value })} className="h-10 w-28" />
              <button type="button" className="text-xs text-primary underline" onClick={() => setMore((o) => ({ ...o, [m.id]: !o[m.id] }))}>{more[m.id] || m.minW || m.minH ? "কম দেখান" : "আরো কিছু"}</button>
              {(more[m.id] || !!m.minW || !!m.minH) && <>
              <UnitInput value={m.minW ? String(m.minW) : ""} onChange={(v) => upM(m.id, { minW: n(v) || undefined })} className="h-10 w-24 rounded-md border border-border bg-background px-2 text-sm" placeholder="সর্বনিম্ন W" ariaLabel="সর্বনিম্ন W" />
              <UnitInput value={m.minH ? String(m.minH) : ""} onChange={(v) => upM(m.id, { minH: n(v) || undefined })} className="h-10 w-24 rounded-md border border-border bg-background px-2 text-sm" placeholder="সর্বনিম্ন H" ariaLabel="সর্বনিম্ন H" />
              </>}
              <Button size="icon" variant="ghost" className="text-destructive" onClick={() => del(() => upMs(ms.filter((y) => y.id !== m.id)))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          <Button variant="outline" onClick={() => upMs([...ms, { id: newId(), name: "নতুন মেশিন", w: 0, h: 0, plateRate: "", printRate: "", enabled: true }])}><Plus className="h-4 w-4" /> মেশিন যোগ</Button>
        </div>
      </StepBox>

      <StepBox n={3} title="কাগজ ও ম্যাটেরিয়াল" hint="কাগজ, বোর্ড, ফোম — কয়টায় বিক্রি হয় আর সেই কয়টার মোট দাম লিখুন, প্রতি শিটের দাম নিজে বের হবে">
        <div className="space-y-3">
          {papers.filter((p) => !isCentral(p)).map((p) => {
            const q = paperQty(p); const per = paperSheetPrice(p);
            return (
            <div key={p.id} className="space-y-2 rounded-lg border-2 border-border p-2">
              <div className="flex flex-wrap items-center gap-2">
                <Input value={p.name} onChange={(e) => upP(p.id, { name: e.target.value })} className="h-11 w-full min-w-0 sm:h-10 sm:w-56" placeholder="যেমন অফসেট 80 গ্রাম / সুইডিশ বোর্ড / ফোম" />
                <UnitInput value={p.w ? String(p.w) : ""} onChange={(v) => upP(p.id, { w: n(v) })} className="h-10 w-20 rounded-md border border-border bg-background px-2 text-sm" ariaLabel="চওড়া" />
                <span>×</span>
                <UnitInput value={p.h ? String(p.h) : ""} onChange={(v) => upP(p.id, { h: n(v) })} className="h-10 w-20 rounded-md border border-border bg-background px-2 text-sm" ariaLabel="লম্বা" />
                <span className="text-xs text-muted-foreground">{u}</span>
                <Button size="icon" variant="ghost" className="ml-auto text-destructive" onClick={() => del(() => savePapers(papers.filter((y) => y.id !== p.id)))}><Trash2 className="h-4 w-4" /></Button>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span>বিক্রি হয়</span>
                <Input inputMode="numeric" value={String(q)} onChange={(e) => upP(p.id, { qty: Math.max(1, Math.round(n(e.target.value))) || 1, unit: undefined })} className="h-10 w-20" aria-label="কয়টায় বিক্রি" />
                <span>টায়</span>
                <span>— মোট দাম ৳</span>
                <Input inputMode="decimal" value={p.price} placeholder="যেমন 3200" onChange={(e) => upP(p.id, { price: e.target.value.replace(/[^\d.]/g, "") })} className="h-10 w-28" aria-label="মোট দাম" />
                <span className="rounded-md bg-muted px-2 py-1 font-semibold">প্রতি শিট/পিস: {per ? `৳${per}` : "—"}</span>
              </div>
            </div>
          ); })}
          <Button variant="outline" onClick={() => savePapers([...papers, { id: newId(), name: "", w: 23, h: 36, price: "", qty: 500 }])}><Plus className="h-4 w-4" /> কাগজ / ম্যাটেরিয়াল যোগ</Button>
        </div>
      </StepBox>

      <StepBox n={4} title="খরচের তালিকা" hint="লেমিনেশন, ফয়েল, ডাইস, স্ক্রিন প্রিন্ট… কাজের খরচের ঘরে 'সেটিং থেকে নিন' বাছলে এখান থেকে ভরবে, তারপরও বদলানো যায়">
        <CostPresetsBox />
      </StepBox>

      <StepBox n={5} title="প্লেটের দাম" hint="যেমন GTO প্লেট, ডিমাই প্লেট — দামের তালিকার প্লেট ঘরে বাছলে দাম নিজে বসবে">
        <div className="space-y-2">
          {plates.filter((p) => !isCentral(p)).map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-2">
              <Input value={p.name} onChange={(e) => upPl(p.id, { name: e.target.value })} className="h-11 w-full min-w-0 sm:h-10 sm:w-48" placeholder="নাম" />
              <Input inputMode="decimal" value={p.price} placeholder="দাম ৳" onChange={(e) => upPl(p.id, { price: e.target.value.replace(/[^\d.]/g, "") })} className="h-10 w-28" />
              <span className="text-xs text-muted-foreground">প্রতি প্লেট</span>
              <Button size="icon" variant="ghost" className="text-destructive" onClick={() => del(() => savePlates(plates.filter((y) => y.id !== p.id)))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          <Button variant="outline" onClick={() => savePlates([...plates, { id: newId(), name: "নতুন প্লেট", price: "" }])}><Plus className="h-4 w-4" /> প্লেট যোগ</Button>
        </div>
      </StepBox>

      </div>
      <div hidden={section !== "digital"} aria-label="ডিজিটাল প্রিন্ট মিডিয়া">
        <StepBox n={1} title="ডিজিটাল প্রিন্টের মিডিয়া" hint="PVC, ভিনাইল, ক্লিয়ার, ফ্রস্টেড স্টিকার… রোলের চওড়া, লম্বা আর প্রতি স্কয়ার ফিটের দাম — ডিজিটাল প্রিন্টের হিসাবে বাছাই করা যাবে">
          <DigitalMediaBox />
        </StepBox>
      </div>

      <div hidden={section !== "laser"} aria-label="কালার লেজার / ফটোকপি">
        <StepBox n={1} title="কালার লেজার / ফটোকপি রেট" hint="কাটা শিটের এক পিঠ / দুই পিঠ দাম, সাদা-কালো রেট, লেমিনেশন ও বাঁধাই — শুরুর দাম নমুনা, নিজের দাম বসান">
          <LaserRatesBox />
        </StepBox>
      </div>

      <section className="space-y-6 border-t-2 border-border pt-6" aria-label="নিজের তথ্য ও নোট">
      <h2 className="text-lg font-bold">নিজের তথ্য ও নোট</h2>
      {groups.map((g, gi) => (
        <StepBox key={g.id} n={gi + 1} title={g.title || "নতুন ভাগ"} hint="নিজের রাখা তথ্য — কোনো হিসাবে যায় না"
          right={<div className="flex gap-1">
            <Button size="icon" variant="outline" disabled={gi === 0} onClick={() => moveG(gi, -1)} aria-label="উপরে"><ArrowUp className="h-4 w-4" /></Button>
            <Button size="icon" variant="outline" disabled={gi === groups.length - 1} onClick={() => moveG(gi, 1)} aria-label="নিচে"><ArrowDown className="h-4 w-4" /></Button>
            <Button size="icon" variant="outline" className="text-destructive" onClick={() => del(() => upG(groups.filter((x) => x.id !== g.id)))} aria-label="ভাগ মুছুন"><Trash2 className="h-4 w-4" /></Button>
          </div>}>
          <div className="space-y-2">
            <Input value={g.title} onChange={(e) => patchG(g.id, { title: e.target.value })} className="h-11 text-base font-bold" placeholder="ভাগের নাম (যেমন লেমিনেশন)" />
            {g.rows.map((x) => (
              <div key={x.id} className="flex flex-wrap items-center gap-2">
                <Input value={x.name} onChange={(e) => upRow(g, x.id, { name: e.target.value })} className="h-11 w-full min-w-0 sm:h-10 sm:w-48" placeholder="নাম (যেমন ম্যাট)" />
                <Input value={x.value} onChange={(e) => upRow(g, x.id, { value: e.target.value })} className="h-10 w-28" placeholder="মান / দাম" />
                <Input value={x.note} onChange={(e) => upRow(g, x.id, { note: e.target.value })} className="h-11 min-w-0 basis-full sm:basis-0 sm:flex-1" placeholder="নোট (যেমন প্রতি বর্গইঞ্চি)" />
                <Button size="icon" variant="ghost" className="text-destructive" onClick={() => patchG(g.id, { rows: g.rows.filter((y) => y.id !== x.id) })}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
            <Button variant="outline" onClick={() => patchG(g.id, { rows: [...g.rows, { id: newId(), name: "", value: "", note: "" }] })}><Plus className="h-4 w-4" /> লাইন যোগ</Button>
          </div>
        </StepBox>
      ))}
      <Button variant="outline" className="h-14 w-full border-2 border-dashed text-base font-bold" onClick={() => upG([...groups, { id: newId(), title: "", rows: [{ id: newId(), name: "", value: "", note: "" }] }])}>
        <Plus className="h-5 w-5" /> নতুন ভাগ (যেমন লেমিনেশন, বাঁধাই)
      </Button>
      </section>
    </div>
  );
}
