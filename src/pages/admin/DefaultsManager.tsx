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
      toast.success("Default settings saved — new users will start with these");
    } catch { toast.error("Save failed — check your connection and try again"); }
    finally { setBusy(false); }
  }
  function discard() {
    stopEditingDefaults();
    startEditingDefaults(cur && Object.keys(cur.data).length ? cur.data : null);
    setDirty(false); onDirty?.(false); setVer((v) => v + 1);
  }

  const saveBtn = <Button size="lg" className="h-12 text-base" disabled={!ready || busy} onClick={save}>{busy ? "Saving…" : "Save Defaults"}</Button>;

  return <div className="space-y-5">
    <div data-no-tx className="sticky top-2 z-40 space-y-2 rounded-lg border-2 border-accent bg-card p-4 shadow-lg">
      <p className="text-base font-bold">New-Member Default Settings (not your personal settings)</p>
      <p className="text-sm text-muted-foreground">Edit papers, plates, sizes, machines, print rates, costs, laser, and digital rates below. Clicking "Save Defaults" sets the starting template for newly registered users without changing existing accounts or your own settings.</p>
      <p className="text-xs text-muted-foreground">{cur?.updated_at ? `Last saved: ${new Date(cur.updated_at).toLocaleString("en-GB")}` : "Not saved yet — showing built-in defaults."}{dirty ? " · Unsaved changes" : ""}</p>
      <div className="flex flex-wrap gap-2">
        {saveBtn}
        <AlertDialog>
          <AlertDialogTrigger asChild><Button variant="outline" size="lg" className="h-12" disabled={!dirty || busy}>Discard Changes</Button></AlertDialogTrigger>
          <AlertDialogContent data-no-tx><AlertDialogHeader><AlertDialogTitle>Discard changes?</AlertDialogTitle><AlertDialogDescription>This will restore the last saved default settings.</AlertDialogDescription></AlertDialogHeader>
            <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={discard}>Yes, Discard</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
    {!ready ? <p data-no-tx className="text-muted-foreground">Loading…</p> : <SettingsPage key={ver} embedded />}
    {ready && <div data-no-tx className="flex justify-end">{saveBtn}</div>}
  </div>;
}
