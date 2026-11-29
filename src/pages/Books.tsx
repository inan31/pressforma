import { Link } from "react-router-dom";
import { Receipt, UserRound, FileText, CircleCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function Books() {
  const { lang } = useI18n();
  const bn = lang !== "en";
  const items = [
    { to: "/quick-tasks", icon: CircleCheck, l: "কুইক কাজ", d: "ছোট কাজ, সময় আর বিবরণ — চাপলে শেষ" },
    { to: "/orders", icon: Receipt, l: bn ? "অর্ডারের খাতা" : "Order book", d: bn ? "কাস্টমারের অর্ডার, ডেলিভারি ও কাজের ধাপ" : "Customer orders and delivery" },
    { to: "/parties", icon: UserRound, l: bn ? "কর্মচারী ও অন্যান্য খাতা" : "Staff & others book", d: bn ? "কর্মচারী ও অন্যদের দিনের হিসাব" : "Daily notes for staff and others" },
    { to: "/notes", icon: FileText, l: bn ? "নোট" : "Notes", d: bn ? "নিজের লেখা, ছবি ও ভয়েস নোট" : "Your notes, photos and voice" },
  ];
  return (
    <div className={`container py-8 ${bn ? "font-bn" : ""}`}>
      <h1 className="mb-1 font-display text-2xl font-bold">{bn ? "হিসাব ও নোট" : "Orders & Notes"}</h1>
      <p className="mb-6 text-sm text-muted-foreground">{bn ? "যেটায় কাজ করবেন সেটা বাছুন।" : "Pick one to open."}</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((t) => (
          <Link key={t.to} to={t.to} className="flex min-h-32 flex-col items-start gap-3 rounded-2xl border-[3px] border-foreground/30 bg-card p-5 transition-colors hover:border-primary hover:bg-primary/5">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground"><t.icon className="h-7 w-7" /></span>
            <span className="text-xl font-bold text-foreground">{t.l}</span>
            <span className="text-sm text-muted-foreground">{t.d}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
