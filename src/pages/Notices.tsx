import { useItems, useMarkPageSeen } from "@/components/NoticeCenter";
import Linkify from "@/components/Linkify";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/hooks/useAuth";
import { GuestStartCard } from "@/components/auth/GuestDialogs";

/** Every notice for the signed-in member; the bell shows only the latest five. */
export default function Notices() {
  const { user, loading } = useAuth();
  const items = useItems(); useMarkPageSeen(items); const { lang } = useI18n(); const bn = lang === "bn";
  if (loading) return null;
  if (!loading && !user) {
    return <div className="container max-w-3xl py-8"><GuestStartCard titleBn="সব নোটিশ" titleEn="All Notices" descBn="আপনার অ্যাকাউন্টের নোটিশ দেখতে এক ক্লিকে গেস্ট পরিচয় শুরু করুন বা সাইন ইন করুন।" descEn="Start a 1-click guest account or sign in to view your account notices." /></div>;
  }
  return <div className="container max-w-3xl space-y-3 py-6">
    <h1 className="text-2xl font-bold">{bn ? "সব নোটিশ" : "All notices"}</h1>
    {items.length === 0 ? <p className="py-10 text-center text-muted-foreground">{bn ? "কোনো নোটিশ নেই" : "No notices"}</p>
      : items.map(i => <article key={i.id} className={`rounded-xl border-2 p-3 ${i.level === "info" || i.level === "urgent" ? "border-primary/40 bg-primary/10" : i.level === "warn" ? "border-warning/60 bg-warning/15" : "border-destructive/60 bg-destructive/10"}`}>
        <p data-no-tx className="font-bold">{i.title}</p>{i.body && <p data-no-tx className="mt-1 whitespace-pre-line break-words text-sm"><Linkify text={i.body} /></p>}
      </article>)}
  </div>;
}
