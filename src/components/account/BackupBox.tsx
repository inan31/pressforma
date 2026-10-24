import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { readBackup, restoreBackup } from "@/lib/backup";
import { requireDeletePin } from "@/lib/deletePin";
import SectionBackupButton from "./SectionBackupButton";

export default function BackupBox() {
  const { user, readOnly } = useAuth();
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  if (!user) return null;
  const restore = async (f: File) => {
    try {
      const b = await readBackup(f);
      await requireDeletePin();
      setBusy(true);
      const tid = toast.loading("ফেরত আনা হচ্ছে...");
      const n = await restoreBackup(b, user.id, (t) => toast.loading(t, { id: tid })).finally(() => toast.dismiss(tid));
      toast.success(n ? `${n}টা জিনিস ফেরত এসেছে` : "সব আগে থেকেই আছে, নতুন কিছু লাগেনি");
    } catch (e) {
      if ((e as Error)?.message === "delete-cancelled") return;
      toast.error("এই ফাইল থেকে ফেরত আনা যায়নি");
    } finally { setBusy(false); if (file.current) file.current.value = ""; }
  };
  return (
    <section className="space-y-3 rounded-2xl border-[3px] border-primary/50 bg-card p-4">
      <h2 className="text-xl font-bold">আমার সব কাজের ব্যাকআপ</h2>
      <p className="text-sm text-muted-foreground">নোট, অর্ডারের খাতা, কর্মচারীর খাতা আর ক্যাশ মেমো — ছবি, ভিডিও, অডিওসহ — আলাদা আলাদা ফোল্ডারে একটা ZIP ফাইলে নামবে। লেখাগুলো পিসির নোটপ্যাডে খোলা যাবে। মাসে একবার নিয়ে Google Drive বা পেনড্রাইভে রাখুন।</p>
      <div className="flex flex-wrap gap-2">
        <SectionBackupButton size="default" label="সব ব্যাকআপ ডাউনলোড" />
        {!readOnly && <Button variant="outline" size="sm" disabled={busy} onClick={() => { if (window.confirm('বিপদে কাজে লাগবে: তথ্য হারিয়ে গেলে আগের নামানো ZIP থেকে নোট, অর্ডার, কর্মচারী খাতা, মেমো আর ছবি ফেরত আনে। যা আছে তা দুইবার ঢোকে না। ZIP ফাইল বাছবেন?')) file.current?.click(); }}><Upload />ব্যাকআপ থেকে ফেরত আনুন (বিপদে)</Button>}
        <input ref={file} type="file" accept=".zip,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) restore(f); }} />
      </div>
      <p className="text-xs text-muted-foreground">ফেরত আনলে শুধু যেগুলো নেই সেগুলো যোগ হয়, আগেরগুলো দুইবার হয় না।</p>
    </section>
  );
}
