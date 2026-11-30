import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, HardDrive, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/hooks/useAuth";
import { GuestStartCard } from "@/components/auth/GuestDialogs";
import { formatBytes, getUsage, groupUsage, type Usage } from "@/lib/usage";

/** Shows the signed-in user's own storage use, split into shop-friendly parts. */
export function UsageView({ userId, bn }: { userId?: string; bn: boolean }) {
  const [u, setU] = useState<Usage | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => { getUsage(userId).then(setU).catch(() => setErr(true)); }, [userId]);
  if (err) return <p className="text-destructive">{bn ? "হিসাব আনা যায়নি" : "Could not load usage"}</p>;
  if (!u) return <Loader2 className="mx-auto my-10 h-6 w-6 animate-spin" />;
  const { groups, total } = groupUsage(u);
  const max = Math.max(1, ...groups.map((g) => g.bytes));
  return <div className="space-y-5">
    <div className="rounded-xl border-2 border-primary/40 bg-primary/5 p-5 text-center">
      <p className="text-sm text-muted-foreground">{bn ? "মোট ব্যবহার" : "Total used"}</p>
      <p className="mt-1 text-4xl font-bold text-primary tabular-nums">{formatBytes(total)}</p>
    </div>
    <div className="space-y-3">{groups.map((g) => <div key={g.key} className="rounded-lg border-2 border-border bg-card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2"><b>{bn ? g.bn : g.en}</b><span className="tabular-nums font-semibold">{formatBytes(g.bytes)} <span className="text-xs font-normal text-muted-foreground">· {g.count} {bn ? "টা" : "items"}</span></span></div>{bn && g.hint && <p className="mt-0.5 text-xs text-muted-foreground">{g.hint}</p>}
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(g.bytes / max) * 100}%` }} /></div>
    </div>)}</div>
    <p className="flex items-center gap-2 text-sm text-muted-foreground"><Trash2 className="h-4 w-4" />{bn ? "রিসাইকেল বিনে আছে" : "In recycle bin"}: <b className="text-foreground">{formatBytes(u.trash_bytes)}</b></p>
  </div>;
}

export default function MemoryUsage() {
  const { lang } = useI18n(); const bn = lang !== "en";
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!loading && !user) {
    return <div className="container max-w-3xl py-8"><GuestStartCard titleBn="মেমোরি ব্যবহার" titleEn="Storage Usage" descBn="আপনার অ্যাকাউন্টের ক্লাউড স্টোরেজ দেখতে এক ক্লিকে গেস্ট হিসেবে শুরু করুন বা সাইন ইন করুন।" descEn="Start a 1-click guest account or sign in to view your cloud storage usage." /></div>;
  }
  return <div className="container max-w-3xl py-8">
    <Button asChild variant="outline"><Link to="/"><ArrowLeft />{bn ? "ফিরে যান" : "Back"}</Link></Button>
    <h1 className="my-6 flex items-center gap-3 text-2xl font-bold"><HardDrive className="h-7 w-7 text-primary" />{bn ? "মেমোরি ব্যবহার" : "Storage usage"}</h1>
    <p className="mb-5 text-sm text-muted-foreground">{bn ? "আপনার অ্যাকাউন্টে কত জায়গা ব্যবহার হচ্ছে — শুধু আপনি নিজেরটা দেখতে পারেন।" : "How much space your account uses — only you can see yours."}</p>
    <UsageView bn={bn} />
  </div>;
}
