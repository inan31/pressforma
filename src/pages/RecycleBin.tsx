import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Trash2, RotateCcw, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { listTrash, trashAction, type TrashItem, type TrashKind } from "@/lib/recycleBin";
import { canRestore, remainingDays } from "@/lib/recycleRules";
import { formatBDT } from "@/lib/job/cost";
import { useI18n } from "@/lib/i18n";
export default function RecycleBin() {
  const { lang } = useI18n(); const bn = lang !== "en";
  const [items,setItems] = useState<TrashItem[]>([]);
  const [loading,setLoading] = useState(true); const [error,setError] = useState(false);
  const [busy,setBusy] = useState(false); const [query,setQuery] = useState("");
  const [confirm,setConfirm] = useState<TrashItem | "all" | null>(null);
  const [loadedAt,setLoadedAt] = useState(Date.now());
  const labels: Record<TrashKind,string> = { job: bn ? "জব কোটেশন" : "Job quote", custom: bn ? "কাস্টম কোটেশন" : "Custom quote", gang: bn ? "গ্যাং" : "Gang", magazine: bn ? "ম্যাগাজিন ও বই" : "Magazine & book" };
  const refresh = useCallback(async () => {
    setLoading(true); setError(false);
    try { setItems(await listTrash()); setLoadedAt(Date.now()); } catch { setError(true); } finally { setLoading(false); }
  },[]);
  useEffect(() => { void refresh(); },[refresh]);
  async function restore(item: TrashItem) {
    setBusy(true);
    try { await trashAction(item.kind,"restore",item.id); toast.success(bn ? "ফেরত আনা হয়েছে" : "Restored"); await refresh(); }
    catch { toast.error(bn ? "ফেরত আনা যায়নি। সময়সীমা বা অনুমতি যাচাই করুন।" : "Could not restore. Check expiry or permission."); }
    finally { setBusy(false); }
  }
  async function remove() {
    const target = confirm; if (!target) return;
    setBusy(true);
    try {
      if (target === "all") { for (const kind of ["job","custom","gang","magazine"] as const) await trashAction(kind,"empty"); }
      else await trashAction(target.kind,"delete",target.id);
      toast.success(bn ? "স্থায়ীভাবে মুছে ফেলা হয়েছে" : "Permanently deleted");
    } catch { toast.error(bn ? "পুরো কাজ সম্পন্ন হয়নি। তালিকা দেখে আবার চেষ্টা করুন।" : "Action incomplete. Refresh and retry."); }
    finally { setConfirm(null); await refresh(); setBusy(false); }
  }
  const filtered=items.filter(i => `${i.title} ${i.customer} ${labels[i.kind]}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="container max-w-5xl py-6">
    <Button asChild variant="outline"><Link to="/quotes"><ArrowLeft />{bn ? "সেভ করা কাজে ফিরুন" : "Back to saved work"}</Link></Button>
    <div className="my-6 flex flex-wrap items-center justify-between gap-4"><h1 className="flex items-center gap-3 text-2xl font-bold"><Trash2 className="text-primary" />{bn ? "রিসাইকেল বিন" : "Recycle bin"}</h1><Button variant="destructive" disabled={busy || loading || error || !items.length} onClick={() => setConfirm("all")}><Trash2 />{bn ? "বিন খালি করুন" : "Empty bin"}</Button></div>
    <p className="mb-5 text-sm text-muted-foreground">{bn ? "মুছে ফেলার পর 30 দিনের মধ্যে কোটেশন ফেরত আনতে পারবেন।" : "Quotations can be restored within 30 days of deletion."}</p>
    <div className="relative mb-6"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label={bn ? "বিনে খুঁজুন" : "Search bin"} placeholder={bn ? "নাম বা কাস্টমার দিয়ে খুঁজুন" : "Search name or customer"} value={query} onChange={e=>setQuery(e.target.value)} className="pl-10" /></div>
    {loading ? <p role="status">{bn ? "তালিকা আসছে…" : "Loading…"}</p> : error ? <div role="alert"><p>{bn ? "তালিকা আনা যায়নি" : "Could not load"}</p><Button variant="outline" onClick={refresh}>{bn ? "আবার চেষ্টা করুন" : "Retry"}</Button></div> : !filtered.length ? <div className="py-12 text-center text-muted-foreground">{bn ? (query ? "কিছু পাওয়া যায়নি" : "রিসাইকেল বিন খালি") : "No items found"}</div> : <div className="grid gap-3">{filtered.map(item => {
      const now=Date.parse(item.server_now) + Date.now() - loadedAt; const available=canRestore(item.deleted_at,now);
      return <article key={`${item.kind}-${item.id}`} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-4"><div className="min-w-0 flex-1"><p className="text-xs text-primary">{labels[item.kind]}</p><h2 className="break-words text-lg font-bold">{item.title || item.customer || labels[item.kind]}</h2><p className="break-words text-sm text-muted-foreground">{item.customer}</p><p className="mt-2 text-xs text-muted-foreground">{bn ? "মুছে ফেলা: " : "Deleted: "}{new Date(item.deleted_at).toLocaleDateString("en-GB")} · {available ? `${remainingDays(item.deleted_at,now)} ${bn ? "দিন বাকি" : "days left"}` : (bn ? "সময় শেষ" : "Expired")}</p><p className="mt-1 text-sm font-semibold">{formatBDT(Number(item.grand_total))}</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy || !available} onClick={()=>restore(item)}><RotateCcw />{bn ? "ফেরত আনুন" : "Restore"}</Button><Button variant="destructive" disabled={busy} onClick={()=>setConfirm(item)}><Trash2 />{bn ? "স্থায়ীভাবে মুছুন" : "Delete permanently"}</Button></div></article>;
    })}</div>}
    <AlertDialog open={confirm!==null} onOpenChange={open=>{ if (!open && !busy) setConfirm(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{bn ? (confirm==="all" ? "পুরো বিন খালি করবেন?" : "স্থায়ীভাবে মুছবেন?") : "Delete permanently?"}</AlertDialogTitle><AlertDialogDescription>{bn ? "এই কাজের পরে আর ফেরত আনা যাবে না।" : "This cannot be undone."}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={busy}>{bn ? "বাতিল" : "Cancel"}</AlertDialogCancel><Button variant="destructive" disabled={busy} onClick={remove}>{bn ? (busy ? "মুছে ফেলা হচ্ছে…" : "নিশ্চিত করুন") : "Confirm"}</Button></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}