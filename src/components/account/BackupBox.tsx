import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { buildBackup, readBackup, restoreBackup } from "@/lib/backup";
import { requireDeletePin } from "@/lib/deletePin";

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export default function BackupBox() {
  const { user, readOnly } = useAuth() as { user: { id: string } | null; readOnly?: boolean };
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState<{ blob: Blob; name: string; count: number } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  if (!user) return null;

  const make = async () => {
    setBusy(true);
    try { setReady(await buildBackup(user.id)); }
    catch { toast.error("ব্যাকআপ বানানো যায়নি, আবার চেষ্টা করুন"); }
    finally { setBusy(false); }
  };
  const restore = async (f: File) => {
    try {
      const b = await readBackup(f);
      await requireDeletePin();
      setBusy(true);
      const n = await restoreBackup(b, user.id);
      toast.success(n ? `${n}টা জিনিস ফেরত এসেছে` : "সব আগে থেকেই আছে, নতুন কিছু লাগেনি");
    } catch (e) {
      if ((e as Error)?.name === "DeleteCancelled") return;
      toast.error("এই ফাইল থেকে ফেরত আনা যায়নি");
    } finally { setBusy(false); if (file.current) file.current.value = ""; }
  };

  return (
    <section className="space-y-3 rounded-2xl border-[3px] border-primary/50 bg-card p-4">
      <h2 className="text-xl font-bold">আমার সব কাজের ব্যাকআপ</h2>
      <p className="text-sm text-muted-foreground">নোট, কর্মচারী খাতা, অরডারের খাতা, ক্যাশ মেমো/বিল — রিসাইকেল বিনের গুলোসহ — এক ফাইলে নামবে। ভেতরে Excel-এ খোলার CSV-ও থাকবে। ছবি/ভিডিও/অডিও ফাইলে থাকে না। মাসে একবার নিয়ে Google Drive বা পেনড্রাইভে রাখুন।</p>
      <div className="flex flex-wrap gap-2">
        {ready
          ? <Button data-ro-ok onClick={() => { save(ready.blob, ready.name); setReady(null); }}><Download />ফাইল ডাউনলোড ({ready.count}টা)</Button>
          : <Button data-ro-ok disabled={busy} onClick={make}><Download />{busy ? "তৈরি হচ্ছে..." : "ব্যাকআপ তৈরি করুন"}</Button>}
        {!readOnly && <Button variant="outline" disabled={busy} onClick={() => file.current?.click()}><Upload />ব্যাকআপ থেকে ফেরত আনুন</Button>}
        <input ref={file} type="file" accept=".zip,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) restore(f); }} />
      </div>
      <p className="text-xs text-muted-foreground">ফেরত আনলে শুধু যেগুলো নেই সেগুলো যোগ হয়, আগেরগুলো দুইবার হয় না।</p>
    </section>
  );
}
