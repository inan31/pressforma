import { useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { buildBackup, ownSource, saveBlob, type Section } from "@/lib/backup";
import { ALL_SECTIONS } from "@/lib/backupText";

/** One-click folder-wise ZIP of the signed-in member's own data. */
export default function SectionBackupButton({ sections = ALL_SECTIONS, label = "ব্যাকআপ ডাউনলোড", size = "sm" }: { sections?: Section[]; label?: string; size?: "sm" | "default" }) {
  const { user } = useAuth();
  const [status, setStatus] = useState("");
  if (!user) return null;
  const run = async () => {
    setStatus("শুরু হচ্ছে...");
    try {
      const r = await buildBackup(ownSource(user.id), sections, user.user_metadata?.full_name || user.email?.split("@")[0] || "PressForma", setStatus);
      saveBlob(r.blob, r.name);
      toast.success(r.missing.length ? `ডাউনলোড হয়েছে, ${r.missing.length}টা ছবি/ফাইল আনা যায়নি` : "ব্যাকআপ ডাউনলোড হয়েছে");
    } catch { toast.error("ব্যাকআপ বানানো যায়নি, আবার চেষ্টা করুন"); }
    finally { setStatus(""); }
  };
  return <Button data-ro-ok size={size} variant="outline" disabled={!!status} onClick={run}><Download className="h-4 w-4" />{status || label}</Button>;
}
