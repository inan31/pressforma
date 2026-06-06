import { useState, useEffect } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { hasV1Backup, restoreV1Backup } from "@/lib/settings/v2/migrate";
import { toast } from "sonner";

export default function RestoreBackupBanner({ bn }: { bn: boolean }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    setShow(hasV1Backup());
  }, []);

  if (!show) return null;

  const handleRestore = () => {
    restoreV1Backup();
    toast.success(bn ? "পুরাতন settings ফিরিয়ে আনা হয়েছে। পেজ reload হচ্ছে…" : "Old settings restored. Reloading…");
    setTimeout(() => window.location.reload(), 600);
  };

  return (
    <div className="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/5 px-4 py-3 mb-4">
      <AlertCircle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold">
          {bn ? "পুরাতন settings backup আছে" : "Old settings backup available"}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {bn
            ? "নতুন সরল Settings-এ migrate করা হয়েছে। কিছু ভুল লাগলে পুরাতনটায় ফেরা যাবে।"
            : "Migrated to new simplified Settings. Roll back to old version any time."}
        </p>
      </div>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" size="sm" className="shrink-0">
            <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
            {bn ? "পুরাতনটায় ফিরে যান" : "Restore"}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{bn ? "পুরাতন settings ফেরাতে চান?" : "Restore old settings?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {bn
                ? "নতুন settings মুছে পুরাতনটা ফিরে আসবে। পেজ reload হবে।"
                : "Your current new-style settings will be wiped and the old data restored. The page will reload."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{bn ? "বাতিল" : "Cancel"}</AlertDialogCancel>
            <AlertDialogAction onClick={handleRestore}>{bn ? "হ্যাঁ, ফেরাও" : "Yes, restore"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
