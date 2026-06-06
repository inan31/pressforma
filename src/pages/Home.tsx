import { Link } from "react-router-dom";
import { ArrowRight, Layers, Ruler, FileText, Scissors, ReceiptText, Inbox } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function Home() {
  const { t, lang } = useI18n();
  const bn = lang === "bn";
  return (
    <div className={bn ? "font-bn" : ""}>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid opacity-30 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
        <div className="container relative pt-16 pb-12 md:pt-24 md:pb-16">
          <div className="max-w-3xl">
            <h1 className="font-display text-4xl md:text-6xl lg:text-7xl font-bold tracking-tighter leading-[1.05] mb-6">
              <span className="text-gradient-primary">{t("home.title")}</span>
            </h1>
            <p className="text-base md:text-lg text-muted-foreground leading-relaxed max-w-2xl mb-9">
              {t("home.subtitle")}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/job"
                className="group inline-flex items-center gap-2 rounded-lg bg-gradient-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-[0_8px_30px_-8px_hsl(var(--primary)/0.6)] hover:shadow-[0_12px_40px_-8px_hsl(var(--primary)/0.8)] transition"
              >
                <Inbox className="h-4 w-4" />
                {bn ? "নতুন জব শুরু করো" : "Start a new job"}
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/cutting"
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-5 py-3 text-sm font-medium hover:bg-muted transition"
              >
                {bn ? "কাটিং ক্যালকুলেটর" : "Cutting calculator"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Four primary tools */}
      <section className="container pb-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: Inbox, to: "/job", title: bn ? "জব ওয়ার্কস্পেস" : "Job Workspace", body: bn ? "অর্ডার → কাগজ → লেআউট → মেশিন → কস্ট।" : "Order → paper → layout → machine → cost." },
            { icon: Scissors, to: "/cutting", title: bn ? "পেপার কাটিং" : "Paper Cutting", body: bn ? "সেরা কাটিং প্ল্যান, পিস সংখ্যা ও ওয়েস্টেজ।" : "Best cut plan, piece count & wastage." },
            { icon: Ruler, to: "/spine", title: bn ? "স্পেইন" : "Spine", body: bn ? "বইয়ের spine width ও cover dieline।" : "Book spine width & cover dieline." },
            { icon: Layers, to: "/forma", title: bn ? "ফর্মা" : "Forma", body: bn ? "৪/৮/১৬ পেজ imposition, page pairing।" : "4/8/16 page imposition & pairing." },
          ].map((f) => (
            <Link
              key={f.to}
              to={f.to}
              className="group relative rounded-xl border border-border bg-surface/60 p-6 transition hover:border-primary/40 hover:bg-surface"
            >
              <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary mb-4">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold mb-1.5">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.body}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Quotation + Saved */}
      <section className="container pb-20">
        <div className="grid md:grid-cols-2 gap-4">
          <Link
            to="/quotation"
            className="group flex items-center gap-4 rounded-xl border border-accent/30 bg-accent/5 p-5 transition hover:border-accent/60"
          >
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent">
              <ReceiptText className="h-6 w-6" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-display text-base font-bold mb-0.5">{bn ? "কোটেশন বানাও" : "Build a Quotation"}</h3>
              <p className="text-xs text-muted-foreground">{bn ? "ব্র্যান্ডেড PDF, WhatsApp শেয়ার।" : "Branded PDF, WhatsApp share."}</p>
            </div>
            <ArrowRight className="h-5 w-5 text-accent transition group-hover:translate-x-1" />
          </Link>
          <Link
            to="/quotes"
            className="group flex items-center gap-4 rounded-xl border border-border bg-surface/60 p-5 transition hover:border-primary/40"
          >
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <FileText className="h-6 w-6" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-display text-base font-bold mb-0.5">{bn ? "সেভড কোটস" : "Saved Quotes"}</h3>
              <p className="text-xs text-muted-foreground">{bn ? "আগের সব কোট এক জায়গায়।" : "All your saved quotes in one place."}</p>
            </div>
            <ArrowRight className="h-5 w-5 text-primary transition group-hover:translate-x-1" />
          </Link>
        </div>
      </section>
    </div>
  );
}
