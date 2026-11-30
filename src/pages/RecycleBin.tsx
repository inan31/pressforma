import { Fragment, useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Trash2, RotateCcw, Search, Eye, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { listTrash, trashAction, trashDetail, TRASH_KINDS, type TrashItem, type TrashKind } from "@/lib/recycleBin";
import { canRestore, nextBinEmpty, remainingDays } from "@/lib/recycleRules";
import { removeNoteMedia } from "@/lib/notes/store";
import { formatBDT } from "@/lib/job/cost";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { GuestStartCard } from "@/components/auth/GuestDialogs";
import { WORK_TYPES, workLabel, type WorkType } from "@/lib/savedWork";

type Rec = Record<string, unknown>;
const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const arr = (v: unknown): Rec[] => (Array.isArray(v) ? (v as Rec[]) : []);

/** Media paths a note/folder bin item owns, removed only on permanent delete. */
function mediaOf(kind: TrashKind, d: Rec | null): { images: string[]; audio: string[] } {
  if (!d) return { images: [], audio: [] };
  const list = kind === "note" ? [d] : arr(d.notes);
  return { images: list.map((n) => str(n.image_path)).filter(Boolean), audio: list.map((n) => str(n.audio_path)).filter(Boolean) };
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  if (!rows.length) return null;
  return <div className="overflow-x-auto rounded-md border border-border"><table className="w-full text-sm"><thead className="bg-muted/60"><tr>{head.map((h) => <th key={h} className="px-2 py-1.5 text-left font-semibold">{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i} className="border-t border-border">{r.map((c, j) => <td key={j} className="px-2 py-1.5 align-top">{c}</td>)}</tr>)}</tbody></table></div>;
}

/** Read-only view of what was inside a deleted item. */
function Preview({ kind, d, bn }: { kind: TrashKind; d: Rec; bn: boolean }) {
  const data = (d.data ?? {}) as Rec;
  const info: [string, string][] = [];
  let table: { head: string[]; rows: string[][] } | null = null;
  if (kind === "job") {
    info.push([bn ? "কাজের নাম" : "Job", str(d.job_name)], [bn ? "কাস্টমার" : "Customer", str(d.customer)], [bn ? "কপি" : "Copies", str(d.copies)]);
    table = { head: [bn ? "অংশ" : "Part", bn ? "কত" : "Qty", bn ? "কাগজ" : "Sheet"], rows: arr(d.segments).map((s) => [str(s.name) || str(s.kind), str(s.qty), s.sheetW ? `${str(s.sheetW)}×${str(s.sheetH)}` : ""]) };
  } else if (kind === "custom") {
    const c = (data.client ?? {}) as Rec;
    info.push([bn ? "নম্বর" : "No.", str(d.number)], [bn ? "কাস্টমার" : "Customer", str(c.name) || str(d.client_name)], [bn ? "প্রতিষ্ঠান" : "Company", str(c.company)], [bn ? "ফোন" : "Phone", str(c.phone)]);
    table = { head: [bn ? "বিবরণ" : "Description", bn ? "কত" : "Qty", bn ? "দাম" : "Price"], rows: arr(data.lines).map((l) => [str(l.description), str(l.qty), str(l.unitPrice)]) };
  } else if (kind === "gang") {
    const auto = (data.auto ?? null) as Rec | null;
    const src = auto ?? data;
    info.push([bn ? "নাম" : "Name", str(d.name)], [bn ? "কাস্টমার" : "Customer", str(d.customer)], [bn ? "কাগজ" : "Sheet", src.sheetW ? `${str(src.sheetW)}×${str(src.sheetH)}` : ""]);
    table = { head: [bn ? "কাজ" : "Job", bn ? "মাপ" : "Size", bn ? "পিস" : "Pieces"], rows: arr(src.items).map((it) => [str(it.name), str(it.size) || `${str(it.w)}×${str(it.h)}`, str(it.qty ?? it.need)]) };
  } else if (kind === "magazine") {
    info.push([bn ? "নাম" : "Name", str(d.name)], [bn ? "কপি" : "Copies", str(data.copies)]);
    table = { head: [bn ? "অংশ" : "Part", bn ? "ধরন" : "Type"], rows: arr(data.segs).map((s) => [str(s.name) || str((s.seg as Rec | undefined)?.name), str(s.type)]) };
  } else if (kind === "digital") {
    info.push([bn ? "কাজের নাম" : "Job", str(d.job_name)], [bn ? "কাস্টমার" : "Customer", str(d.customer)]);
    table = { head: [bn ? "কাজ" : "Item", bn ? "মাপ" : "Size", bn ? "কত" : "Qty"], rows: data.engine === "laser" ? (Array.isArray(data.parts) ? (data.parts as Rec[]) : [{ kind: data.tab, book: data.book, sheet: data.sheet } as Rec]).flatMap((p) => p.kind === "book" ? [[bn ? "বই" : "Book", `${str((p.book as Rec | undefined)?.pages)} ${bn ? "পৃষ্ঠা" : "pages"}`, str((p.book as Rec | undefined)?.copies)]] : arr((p.sheet as Rec | undefined)?.items).map((it) => [str(it.name), `${str(it.w)}×${str(it.h)}`, str(it.qty)])) : arr(data.items).map((it) => [str(it.name), `${str(it.w)}×${str(it.h)} ${str(it.unit)}`, str(it.qty)]) };
  } else if (kind === "folder") {
    info.push([bn ? "ফোল্ডার" : "Folder", str(d.title)], [bn ? "ভাগ" : "Group", str(d.group_label)]);
    table = { head: [bn ? "ধরন" : "Type", bn ? "লেখা" : "Text"], rows: arr(d.notes).map((n) => [n.kind === "video" ? (bn ? "ভিডিও" : "Video") : n.kind === "image" ? (bn ? "ছবি" : "Image") : n.kind === "audio" ? (bn ? "ভয়েস" : "Voice") : (bn ? "লেখা" : "Text"), str(n.body)]) };
  } else {
    info.push([bn ? "ধরন" : "Type", d.kind === 'video' ? (bn ? 'ভিডিও' : 'Video') : d.kind === "image" ? (bn ? "ছবি" : "Image") : d.kind === "audio" ? (bn ? "ভয়েস" : "Voice") : (bn ? "লেখা" : "Text")]);
  }
  return <div className="space-y-4">
    <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">{info.filter(([, v]) => v).map(([k, v]) => <Fragment key={k}><dt className="text-muted-foreground">{k}</dt><dd className="break-words font-semibold">{v}</dd></Fragment>)}</dl>
    {kind === "note" && str(d.body) && <p className="whitespace-pre-wrap rounded-md border border-border bg-muted/40 p-3 text-sm">{str(d.body)}</p>}
    {table && <Table head={table.head} rows={table.rows} />}
    {"grand_total" in d && Number(d.grand_total) > 0 && <p className="text-right text-lg font-bold text-primary">{bn ? "মোট" : "Total"}: {formatBDT(Number(d.grand_total))}</p>}
    <p className="text-xs text-muted-foreground">{bn ? "এখানে শুধু দেখা যায়। বদলাতে চাইলে আগে ফেরত আনুন।" : "View only. Restore it to edit."}</p>
  </div>;
}

export default function RecycleBin() {
  const { user, loading: authLoading, access } = useAuth();
  const { lang } = useI18n(); const bn = lang !== "en";
  const [items,setItems] = useState<TrashItem[]>([]);
  const [loading,setLoading] = useState(true); const [error,setError] = useState(false);
  const [busy,setBusy] = useState(false);
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "custom" ? "custom" : params.get("tab") === "notes" ? "notes" : "job";
  const query = params.get("q") ?? "";
  const kindFilter = params.get("type") ?? "all";
  const changeParam = (key: string, value: string) => { const next = new URLSearchParams(params); if (value === "all" || !value) next.delete(key); else next.set(key, value); if (key === "tab") next.delete("type"); setParams(next, { replace: true }); };
  const [confirm,setConfirm] = useState<TrashItem | "all" | null>(null);
  const [view,setView] = useState<{ item: TrashItem; data: Rec | null; loading: boolean } | null>(null);
  const [loadedAt,setLoadedAt] = useState(Date.now());
  const labels: Record<TrashKind,string> = {
    job: bn ? "হিসাবের কাজ" : "Calculation", custom: bn ? "বিল / ক্যাশ মেমো" : "Bill / cash memo", gang: bn ? "অনেক কাজ — অটো লেআউট" : "Auto layout",
    magazine: bn ? "ম্যাগাজিন ও বই" : "Magazine & book", digital: bn ? "ডিজিটাল প্রিন্ট" : "Digital print", folder: bn ? "নোটের ফোল্ডার" : "Note folder", note: bn ? "নোট" : "Note",
  };
  const refresh = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true); setError(false);
    try { setItems(await listTrash()); setLoadedAt(Date.now()); } catch { setError(true); } finally { setLoading(false); }
  },[user]);
  useEffect(() => { void refresh(); },[refresh]);
  if (!authLoading && !user) {
    return <div className="container max-w-4xl py-8"><GuestStartCard titleBn="রিসাইকেল বিন" titleEn="Recycle Bin" descBn="মুছে ফেলা কোটেশন ও নোট ৩০ দিন এখানে থাকে। দেখতে এক ক্লিকে গেস্ট হিসেবে শুরু করুন বা সাইন ইন করুন।" descEn="Deleted quotations and notes stay here for 30 days. Start a 1-click guest account or sign in to open your recycle bin." /></div>;
  }
  async function open(item: TrashItem) {
    setView({ item, data: null, loading: true });
    try { const data = await trashDetail(item.kind, item.id); setView({ item, data, loading: false }); }
    catch { setView({ item, data: null, loading: false }); toast.error(bn ? "ভেতরের তথ্য আনা যায়নি" : "Could not load details"); }
  }
  async function restore(item: TrashItem) {
    setBusy(true);
    try { await trashAction(item.kind,"restore",item.id); toast.success(bn ? "ফেরত আনা হয়েছে" : "Restored"); setView(null); await refresh(); }
    catch { toast.error(bn ? "ফেরত আনা যায়নি। সময়সীমা বা অনুমতি যাচাই করুন।" : "Could not restore. Check expiry or permission."); }
    finally { setBusy(false); }
  }
  async function dropMedia(list: TrashItem[]) {
    for (const it of list) if (it.kind === "note" || it.kind === "folder") {
      try { const m = mediaOf(it.kind, await trashDetail(it.kind, it.id)); await removeNoteMedia(m.images, m.audio); } catch { /* keep going */ }
    }
  }
  async function remove() {
    const target = confirm; if (!target) return;
    setBusy(true);
    try {
      if (target === "all") { await dropMedia(items); for (const kind of TRASH_KINDS) await trashAction(kind,"empty"); }
      else { await dropMedia([target]); await trashAction(target.kind,"delete",target.id); }
      toast.success(bn ? "স্থায়ীভাবে মুছে ফেলা হয়েছে" : "Permanently deleted");
    } catch { toast.error(bn ? "পুরো কাজ সম্পন্ন হয়নি। তালিকা দেখে আবার চেষ্টা করুন।" : "Action incomplete. Refresh and retry."); }
    finally { setConfirm(null); setView(null); await refresh(); setBusy(false); }
  }
  const noteLabels: Record<string,string> = { folder: bn ? "ফোল্ডার" : "Folders", text: bn ? "লেখা" : "Text", image: bn ? "ছবি" : "Images", video: bn ? "ভিডিও" : "Video", audio: bn ? "ভয়েস" : "Voice" };
  const itemLabel = (item: TrashItem) => item.kind === "custom" ? labels.custom : item.kind === "note" || item.kind === "folder" ? noteLabels[item.subtype] ?? labels[item.kind] : workLabel(item.subtype as WorkType, bn);
  const inTab = items.filter(i => tab === "custom" ? i.kind === "custom" : tab === "notes" ? i.kind === "note" || i.kind === "folder" : i.kind !== "custom" && i.kind !== "note" && i.kind !== "folder");
  const filters = tab === "job" ? WORK_TYPES : tab === "notes" ? Object.keys(noteLabels) : [];
  const filtered=inTab.filter(i => (kindFilter === "all" || i.subtype === kindFilter) && `${i.title} ${i.customer} ${itemLabel(i)}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="container max-w-5xl py-6">
    <Button asChild variant="outline"><Link to="/quotes"><ArrowLeft />{bn ? "সেভ করা কাজে ফিরুন" : "Back to saved work"}</Link></Button>
    <div className="my-6 flex flex-wrap items-center justify-between gap-4"><h1 className="flex items-center gap-3 text-2xl font-bold"><Trash2 className="text-primary" />{bn ? "রিসাইকেল বিন" : "Recycle bin"}</h1><Button variant="destructive" disabled={busy || loading || error || !items.length} onClick={() => setConfirm("all")}><Trash2 />{bn ? "বিন খালি করুন" : "Empty bin"}</Button></div>
    {(() => { const { at, daysLeft: left } = nextBinEmpty(access?.started_at); const dt = new Date(at); const s = `${dt.getDate()}/${dt.getMonth() + 1}/${dt.getFullYear()}`; return <div className="mb-3 rounded-xl border-2 border-destructive/40 bg-destructive/10 p-3 text-sm font-semibold text-destructive">{bn ? `প্রতি ৩০ দিন পর পর (আপনার অ্যাকাউন্ট খোলার দিন থেকে গুনে) এই বিন নিজে থেকে পুরো খালি হয়ে যাবে — পরের খালি হবে: ${s} (আর ${left} দিন)` : `This bin empties itself every 30 days, counted from when your account opened — next: ${s} (${left} days left)`}</div>; })()}
    <p className="mb-5 text-sm text-muted-foreground">{bn ? "মুছে ফেলা কাজ, বিল আর নোট খালি হওয়ার আগে পর্যন্ত ফেরত আনতে পারবেন। কোনোটাতে চাপ দিলে ভেতরে কী ছিল দেখা যাবে।" : "Deleted work, bills and notes can be restored until the bin empties. Tap one to see inside."}</p>
    <div className="mb-4 flex flex-wrap gap-1 border-b border-border">{(["job", "custom", "notes"] as const).map(t => <Button key={t} variant="ghost" aria-pressed={tab === t} className={cn("rounded-none border-b-2", tab === t ? "border-primary text-primary" : "border-transparent")} onClick={() => changeParam("tab", t)}>{t === "job" ? (bn ? "হিসাবের কাজ" : "Calculations") : t === "custom" ? labels.custom : (bn ? "নোট" : "Notes")}</Button>)}</div>
    {filters.length > 0 && <div className="mb-3 flex flex-wrap gap-1.5">{["all", ...filters].map(k => <Button key={k} size="sm" className="h-auto whitespace-normal rounded-lg border-2 px-3 py-1.5 text-xs" variant={kindFilter === k ? "default" : "outline"} onClick={() => changeParam("type", k)}>{k === "all" ? (bn ? "সব" : "All") : tab === "notes" ? noteLabels[k] : workLabel(k as WorkType,bn)} <span className="opacity-70">({k === "all" ? inTab.length : inTab.filter(i => i.subtype === k).length})</span></Button>)}</div>}
    <div className="relative mb-3"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label={bn ? "বিনে খুঁজুন" : "Search bin"} placeholder={bn ? "নাম বা কাস্টমার দিয়ে খুঁজুন" : "Search name or customer"} value={query} onChange={e=>changeParam("q",e.target.value)} className="pl-10" /></div>
    {loading ? <p role="status">{bn ? "তালিকা আসছে…" : "Loading…"}</p> : error ? <div role="alert"><p>{bn ? "তালিকা আনা যায়নি" : "Could not load"}</p><Button variant="outline" onClick={refresh}>{bn ? "আবার চেষ্টা করুন" : "Retry"}</Button></div> : !filtered.length ? <div className="py-12 text-center text-muted-foreground">{bn ? (query ? "কিছু পাওয়া যায়নি" : "রিসাইকেল বিন খালি") : "No items found"}</div> : <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{filtered.map(item => {
      const now=Date.parse(item.server_now) + Date.now() - loadedAt; const available=canRestore(item.deleted_at,now);
      return <article key={`${item.kind}-${item.id}`} className="flex flex-col gap-3 rounded-lg border-2 border-border bg-card p-3 transition hover:border-primary/50">
        <button type="button" className="min-w-0 flex-1 text-left" onClick={() => open(item)}>
          <p className="text-xs font-semibold text-primary">{itemLabel(item)}</p>
          <h2 className="break-words text-base font-bold">{item.title || item.customer || labels[item.kind]}</h2>
          {item.customer && <p className="break-words text-sm text-muted-foreground">{item.customer}</p>}
          <p className="mt-2 text-xs text-muted-foreground">{bn ? "মুছে ফেলা: " : "Deleted: "}{new Date(item.deleted_at).toLocaleDateString("en-GB")} · <span className={cn(!available && "text-destructive")}>{available ? `${Math.min(remainingDays(item.deleted_at,now), nextBinEmpty(access?.started_at, now).daysLeft)} ${bn ? "দিন বাকি" : "days left"}` : (bn ? "সময় শেষ" : "Expired")}</span></p>
          {Number(item.grand_total) > 0 && <p className="mt-1 text-sm font-semibold">{formatBDT(Number(item.grand_total))}</p>}
        </button>
        <div className="mt-auto grid grid-cols-3 gap-1.5"><Button size="sm" variant="outline" className="px-1" onClick={() => open(item)}><Eye />{bn ? "দেখুন" : "View"}</Button><Button size="sm" variant="outline" className="px-1" disabled={busy || !available} onClick={()=>restore(item)}><RotateCcw />{bn ? "ফেরত" : "Restore"}</Button><Button size="sm" variant="destructive" className="px-1" disabled={busy} onClick={()=>setConfirm(item)}><Trash2 />{bn ? "মুছুন" : "Delete"}</Button></div>
      </article>;
    })}</div>}
    <Dialog open={view !== null} onOpenChange={(o) => { if (!o) setView(null); }}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader><DialogTitle>{view?.item.title || view?.item.customer || (view ? labels[view.item.kind] : "")}</DialogTitle><DialogDescription>{view ? labels[view.item.kind] : ""}</DialogDescription></DialogHeader>
        {view?.loading ? <Loader2 className="mx-auto my-8 h-6 w-6 animate-spin" /> : view?.data ? <Preview kind={view.item.kind} d={view.data} bn={bn} /> : <p className="text-sm text-muted-foreground">{bn ? "তথ্য পাওয়া যায়নি" : "No details"}</p>}
        {view && <div className="flex flex-wrap justify-end gap-2 pt-2"><Button variant="outline" disabled={busy || !canRestore(view.item.deleted_at, Date.parse(view.item.server_now) + Date.now() - loadedAt)} onClick={() => restore(view.item)}><RotateCcw />{bn ? "ফেরত আনুন" : "Restore"}</Button></div>}
      </DialogContent>
    </Dialog>
    <AlertDialog open={confirm!==null} onOpenChange={open=>{ if (!open && !busy) setConfirm(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{bn ? (confirm==="all" ? "পুরো বিন খালি করবেন?" : "স্থায়ীভাবে মুছবেন?") : "Delete permanently?"}</AlertDialogTitle><AlertDialogDescription>{bn ? "এই কাজের পরে আর ফেরত আনা যাবে না।" : "This cannot be undone."}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={busy}>{bn ? "বাতিল" : "Cancel"}</AlertDialogCancel><Button variant="destructive" disabled={busy} onClick={remove}>{bn ? (busy ? "মুছে ফেলা হচ্ছে…" : "নিশ্চিত করুন") : "Confirm"}</Button></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}
