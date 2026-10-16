import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { fetchDefaults, publishDefaults, snapshot, applySnapshot, type DefaultsSnapshot } from "@/lib/defaults";

const LABELS: [string, string][] = [["pf.presets.papers.v1", "কাগজ"], ["pf.presets.plates.v1", "প্লেট"], ["pf.presets.sizes.v1", "কাজের মাপ"], ["mag-machines-v1", "মেশিন ও ছাপার রেট"], ["pf.presets.costGroups.v1", "অন্যান্য খরচ"], ["pf.laser.rates.v1", "কালার লেজার রেট"], ["pf.digital.media.v1", "ব্যানার/স্টিকার মিডিয়া"]];
const count = (v?: string) => { try { const p = JSON.parse(v || "null"); return Array.isArray(p) ? p.length : p?.papers?.length ?? (p ? 1 : 0); } catch { return 0; } };

export default function DefaultsManager() {
  const [cur, setCur] = useState<{ data: DefaultsSnapshot; updated_at: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => fetchDefaults().then(setCur).catch(() => toast.error("শুরুর সেটিং আনা যায়নি"));
  useEffect(() => { void load(); }, []);
  const mine = snapshot();
  async function publish() {
    setBusy(true);
    try { await publishDefaults(mine); toast.success("শুরুর সেটিং সেভ হয়েছে"); await load(); } catch { toast.error("সেভ হয়নি, আবার চেষ্টা করুন"); } finally { setBusy(false); }
  }
  function bringToMine() { if (!cur) return; applySnapshot(cur.data); window.dispatchEvent(new CustomEvent("pf:settings-changed")); toast.success("শুরুর সেটিং আপনার সেটিং-এ আনা হয়েছে"); }
  return <div className="space-y-5">
    <div className="rounded-lg border-2 border-border p-4 space-y-2">
      <h2 className="text-xl font-bold">শুরুর সেটিং (নতুন ব্যবহারকারীর জন্য)</h2>
      <p className="text-sm text-muted-foreground">নতুন কেউ প্রথমবার ঢুকলে এই কাগজ, প্লেট, মেশিন, ছাপার রেট ও খরচ তার নিজের সেটিং-এ বসে যাবে। পরে সে নিজে বদলাতে বা মুছতে পারবে। পুরোনো ব্যবহারকারীর সেটিং নিজে থেকে বদলাবে না।</p>
      <p className="text-sm">কীভাবে: আগে <Link to="/settings" className="underline font-semibold">সেটিং</Link> পাতায় যেমন চান তেমন দাম বসান, তারপর নিচের বোতাম চাপুন।</p>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-lg border-2 border-border p-4"><h3 className="font-semibold mb-2">আপনার এখনকার সেটিং</h3>{LABELS.map(([k, l]) => <p key={k} className="text-sm">{l}: {count(mine[k])}</p>)}</div>
      <div className="rounded-lg border-2 border-primary p-4"><h3 className="font-semibold mb-2">এখন যে শুরুর সেটিং চালু</h3>{cur && Object.keys(cur.data).length ? <>{LABELS.map(([k, l]) => <p key={k} className="text-sm">{l}: {count(cur.data[k])}</p>)}<p className="text-xs text-muted-foreground mt-2">শেষ বদল: {new Date(cur.updated_at).toLocaleString("en-GB")}</p></> : <p className="text-sm text-muted-foreground">এখনো কিছু রাখা হয়নি।</p>}</div>
    </div>
    <div className="flex flex-wrap gap-3">
      <AlertDialog><AlertDialogTrigger asChild><Button disabled={busy}>আমার সেটিং শুরুর সেটিং হিসেবে রাখুন</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>শুরুর সেটিং বদলাবেন?</AlertDialogTitle><AlertDialogDescription>এখন থেকে নতুন ব্যবহারকারীরা আপনার এখনকার সেটিং পাবে। যারা আগে থেকে আছে তাদের সেটিং বদলাবে না।</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>না</AlertDialogCancel><AlertDialogAction onClick={publish}>হ্যাঁ, রাখুন</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
      <AlertDialog><AlertDialogTrigger asChild><Button variant="outline" disabled={!cur || !Object.keys(cur.data).length}>শুরুর সেটিং আমার সেটিং-এ আনুন</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>আপনার সেটিং বদলে যাবে</AlertDialogTitle><AlertDialogDescription>আপনার এখনকার কাগজ, প্লেট, মেশিন ও খরচের জায়গায় শুরুর সেটিং বসবে। সেভ করা কাজ বদলাবে না।</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>না</AlertDialogCancel><AlertDialogAction onClick={bringToMine}>হ্যাঁ, আনুন</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </div>
  </div>;
}
