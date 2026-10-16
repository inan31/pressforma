import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { editedSnapshot, isEditingDefaults, publishDefaults, stopEditingDefaults } from "@/lib/defaults";

/** Shown on Settings while the admin is arranging the new-member defaults. */
export default function DefaultsEditBanner() {
  const [busy, setBusy] = useState(false);
  if (!isEditingDefaults()) return null;
  const leave = () => { stopEditingDefaults(); window.location.assign("/badmin?tab=defaults"); };
  async function save() {
    setBusy(true);
    try { await publishDefaults(editedSnapshot()); toast.success("শুরুর সেটিং সেভ হয়েছে"); setTimeout(leave, 500); }
    catch { toast.error("সেভ হয়নি, ইন্টারনেট দেখে আবার চাপুন"); setBusy(false); }
  }
  return (
    <div className="sticky top-2 z-40 space-y-3 rounded-lg border-2 border-accent bg-accent/15 p-4 shadow-lg">
      <p className="text-base font-bold">আপনি এখন নতুন ব্যবহারকারীদের "শুরুর সেটিং" সাজাচ্ছেন</p>
      <p className="text-sm">নিচে যা কাটবেন, মুছবেন, যোগ করবেন বা বাজারদর থেকে আনবেন, নতুনরা সেটাই পাবে। শেষ হলে "সেভ করুন" চাপুন। আপনার নিজের সেটিং আলাদা রাখা আছে, সেভ বা বাতিলের পর ফিরে আসবে।</p>
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy} onClick={save}>{busy ? "সেভ হচ্ছে…" : "সেভ করুন"}</Button>
        <AlertDialog>
          <AlertDialogTrigger asChild><Button variant="outline" disabled={busy}>বাতিল</Button></AlertDialogTrigger>
          <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>বাতিল করবেন?</AlertDialogTitle><AlertDialogDescription>এখানে করা বদল রাখা হবে না। আগে সেভ করা শুরুর সেটিং আগের মতোই থাকবে, আর আপনার নিজের সেটিং ফিরে আসবে।</AlertDialogDescription></AlertDialogHeader>
            <AlertDialogFooter><AlertDialogCancel>না</AlertDialogCancel><AlertDialogAction onClick={leave}>হ্যাঁ, বাতিল</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
