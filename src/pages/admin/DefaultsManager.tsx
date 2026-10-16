import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { fetchDefaults, publishDefaults, snapshot, withSamples, isEditingDefaults, startEditingDefaults, type DefaultsSnapshot } from "@/lib/defaults";

const LABELS: [string, string][] = [["pf.presets.papers.v1", "কাগজ"], ["pf.presets.plates.v1", "প্লেট"], ["pf.presets.sizes.v1", "কাজের মাপ"], ["mag-machines-v1", "মেশিন ও ছাপার রেট"], ["pf.presets.costGroups.v1", "অন্যান্য খরচ (ভাগ)"], ["pf.laser.rates.v1", "কালার লেজার কাগজ"], ["pf.digital.media.v1", "ব্যানার/স্টিকার মিডিয়া"]];
const count = (v?: string) => { try { const p = JSON.parse(v || "null"); return Array.isArray(p) ? p.length : p?.papers?.length ?? (p ? 1 : 0); } catch { return 0; } };

export default function DefaultsManager() {
  const [cur, setCur] = useState<{ data: DefaultsSnapshot; updated_at: string } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = () => fetchDefaults().then(setCur).catch(() => toast.error("শুরুর সেটিং আনা যায়নি")).finally(() => setLoaded(true));
  useEffect(() => { void load(); }, []);
  const editing = isEditingDefaults();
  const has = !!cur && Object.keys(cur.data).length > 0;
  const shown = withSamples(has ? cur!.data : {});

  function arrange() {
    if (!editing) startEditingDefaults(has ? cur!.data : null);
    window.location.assign("/settings");
  }
  async function publishMine() {
    setBusy(true);
    try { await publishDefaults(withSamples(snapshot())); toast.success("শুরুর সেটিং সেভ হয়েছে"); await load(); } catch { toast.error("সেভ হয়নি, আবার চেষ্টা করুন"); } finally { setBusy(false); }
  }

  return <div className="space-y-5">
    <div className="rounded-lg border-2 border-border p-4 space-y-2">
      <h2 className="text-xl font-bold">শুরুর সেটিং (নতুন ব্যবহারকারীর জন্য)</h2>
      <p className="text-sm text-muted-foreground">নতুন কেউ প্রথমবার ঢুকলে এখানকার কাগজ, প্লেট, মাপ, মেশিন, ছাপার রেট ও খরচ তার নিজের সেটিং-এ বসে যাবে। পরে সে নিজে বদলাতে বা মুছতে পারবে।</p>
    </div>

    <div className="rounded-lg border-2 border-primary p-4 space-y-3">
      <h3 className="font-semibold">নতুনরা এখন যা পাবে</h3>
      {!loaded ? <p className="text-sm text-muted-foreground">আনা হচ্ছে…</p> : <>
        <div className="grid gap-1 sm:grid-cols-2">{LABELS.map(([k, l]) => <p key={k} className="text-sm">{l}: <b>{count(shown[k])}</b>টা</p>)}</div>
        <p className="text-xs text-muted-foreground">{has ? `শেষ সেভ: ${new Date(cur!.updated_at).toLocaleString("en-GB")}` : "এখনো সেভ করা হয়নি — তাই আগের নমুনা জিনিসগুলোই যাবে।"}</p>
      </>}
      <Button size="lg" className="h-14 w-full text-lg sm:w-auto" disabled={!loaded} onClick={arrange}>{editing ? "সাজানো চালিয়ে যান" : "শুরুর সেটিং সাজান"}</Button>
      <p className="text-sm">চাপলে সেটিং পাতা খুলবে, সেখানে আগের সব নমুনা থাকবে। যা খুশি কাটুন, মুছুন, যোগ করুন, তারপর উপরে "সেভ করুন" চাপুন। আপনার নিজের সেটিং বদলাবে না।</p>
    </div>

    <details className="rounded-lg border border-border p-3">
      <summary className="cursor-pointer text-sm font-semibold">আরও</summary>
      <div className="mt-3 space-y-2">
        <p className="text-sm text-muted-foreground">চাইলে আপনার নিজের এখনকার সেটিং সরাসরি শুরুর সেটিং হিসেবে রাখতে পারেন।</p>
        <AlertDialog><AlertDialogTrigger asChild><Button variant="outline" disabled={busy || editing}>আমার নিজের সেটিং শুরুর সেটিং হিসেবে রাখুন</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>শুরুর সেটিং বদলাবেন?</AlertDialogTitle><AlertDialogDescription>এখন থেকে নতুন ব্যবহারকারীরা আপনার নিজের এখনকার সেটিং পাবে। যারা আগে থেকে আছে তাদের সেটিং বদলাবে না।</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>না</AlertDialogCancel><AlertDialogAction onClick={publishMine}>হ্যাঁ, রাখুন</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
      </div>
    </details>
  </div>;
}
