import { useI18n } from "@/lib/i18n";
import TodayPanel from "@/components/orders/TodayPanel";
import { useAuth } from "@/hooks/useAuth";
import { GuestStartCard } from "@/components/auth/GuestDialogs";

export default function Today() {
  const { lang } = useI18n();
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!loading && !user) {
    return <div className="container max-w-3xl py-8"><GuestStartCard titleBn="আজকের কাজ" titleEn="Today" descBn="আজকের ডেলিভারি ও কাজের সারাংশ দেখতে এক ক্লিকে গেস্ট পরিচয় শুরু করুন বা সাইন ইন করুন।" descEn="Start a 1-click guest account or sign in to see today's orders and tasks." /></div>;
  }
  return <TodayPanel bn={lang === "bn"} full />;
}
