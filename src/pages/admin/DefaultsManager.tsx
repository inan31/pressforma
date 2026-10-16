import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import SettingsPage from "@/pages/Settings";
import { fetchDefaults, publishDefaults, editedSnapshot, startEditingDefaults, stopEditingDefaults, type DefaultsSnapshot } from "@/lib/defaults";

/** Admin edits the new-member defaults right here; admin's own settings are backed up and restored on leave. */
export default function DefaultsManager({ onDirty }: { onDirty?: (d: boolean) => void }) {
  const [cur, setCur] = useState<{ data: DefaultsSnapshot; updated_at: string } | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [ver, setVer] = useState(0);

  useEffect(() => {
    let alive = true;
    fetchDefaults().catch(() => null).then((d) => {
      if (!alive) return;
      setCur(d);
      startEditingDefaults(d && Object.keys(d.data).length ? d.data : null);
      setReady(true);
    });
    return () => { alive = false; stopEditingDefaults(); onDirty?.(false); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ready) return;
    const mark = () => { setDirty(true); onDirty?.(true); };
    const t = setTimeout(() => window.addEventListener("pf:settings-changed", mark), 300);
    const warn = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", warn);
    return () => { clearTimeout(t); window.removeEventListener("pf:settings-changed", mark); window.removeEventListener("beforeunload", warn); };
  }, [ready, dirty, onDirty]);

  async function save() {
    setBusy(true);
    try {
      const snap = editedSnapshot();
      await publishDefaults(snap);
      setCur({ data: snap, updated_at: new Date().toISOString() });
      setDirty(false); onDirty?.(false);
      toast.success("শুরুর সেটিং সেভ হয়েছে — নতুন ব্যবহারকারীরা এটাই পাবে");
    } catch { toast.error("সেভ হয়নি, ইন্টারনেট দেখে আবার চাপুন"); }
    finally { setBusy(false); }
  }
  function discard() {
    stopEditingDefaults();
    startEditingDefaults(cur && Object.keys(cur.data).length ? cur.data : null);
    setDirty(false); onDirty?.(false); setVer((v) => v + 1);
  }

  const saveBtn = <Button size="lg" className="h-12 text-base" disabled={!ready || busy} onClick={save}>{busy ? "সেভ হচ্ছে…" : "সেভ করুন"}</Button>;

  return <div className="space-y-5">
    <div className="sticky top-2 z-40 space-y-2 rounded-lg border-2 border-accent bg-card p-4 shadow-lg">
      <p className="text-base font-bold">এটা নতুন ব্যবহারকারীদের শুরুর সেটিং — আপনার নিজের সেটিং নয়</p>
      <p className="text-sm text-muted-foreground">নিচে কাগজ, প্লেট, মাপ, মেশিন ও ছাপার রেট, খরচ, লেজার আর ব্যানারের রেট যা খুশি বদলান, মুছুন বা যোগ করুন। "সেভ করুন" চাপলে একদম নতুন ব্যবহারকারীরা প্রথম ঢুকেই এগুলো পাবে। আপনার নিজের সেটিং আর পুরোনো ব্যবহারকারীদের সেটিং বদলাবে না।</p>
      <p className="text-xs text-muted-foreground">{cur?.updated_at ? `শেষ সেভ: ${new Date(cur.updated_at).toLocaleString("en-GB")}` : "এখনো সেভ হয়নি — আগের নমুনাগুলো দেখানো হচ্ছে।"}{dirty ? " · সেভ না করা বদল আছে" : ""}</p>
      <div className="flex flex-wrap gap-2">
        {saveBtn}
        <AlertDialog>
          <AlertDialogTrigger asChild><Button variant="outline" size="lg" className="h-12" disabled={!dirty || busy}>বদল বাতিল</Button></AlertDialogTrigger>
          <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>বদল বাতিল করবেন?</AlertDialogTitle><AlertDialogDescription>শেষবার সেভ করা শুরুর সেটিং আবার দেখাবে।</AlertDialogDescription></AlertDialogHeader>
            <AlertDialogFooter><AlertDialogCancel>না</AlertDialogCancel><AlertDialogAction onClick={discard}>হ্যাঁ, বাতিল</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
    {!ready ? <p className="text-muted-foreground">আনা হচ্ছে…</p> : <SettingsPage key={ver} embedded />}
    {ready && <div className="flex justify-end">{saveBtn}</div>}
  </div>;
}
