import { Link } from "react-router-dom";
import { ArrowRight, Layers, Ruler, FileText, Sparkles, Boxes, Wallet, ReceiptText, Brain as BrainIcon, TrendingDown, Inbox } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function Home() {
  const { t, lang } = useI18n();
  return (
    <div className={lang === "bn" ? "font-bn" : ""}>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid opacity-30 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
        <div className="container relative pt-16 pb-20 md:pt-28 md:pb-32">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-3 py-1 text-xs font-mono uppercase tracking-wider text-primary mb-6">
              <Sparkles className="h-3 w-3" />
              {t("home.eyebrow")}
            </div>
            <h1 className="font-display text-4xl md:text-6xl lg:text-7xl font-bold tracking-tighter leading-[1.05] mb-6">
              <span className="text-gradient-primary">{t("home.title")}</span>
            </h1>
            <p className="text-base md:text-lg text-muted-foreground leading-relaxed max-w-2xl mb-9">
              {t("home.subtitle")}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/advisor"
                className="group inline-flex items-center gap-2 rounded-lg bg-gradient-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-[0_8px_30px_-8px_hsl(var(--primary)/0.6)] hover:shadow-[0_12px_40px_-8px_hsl(var(--primary)/0.8)] transition"
              >
                <Sparkles className="h-4 w-4" />
                {lang === "bn" ? "স্মার্ট অ্যাডভাইজার চালু করুন" : "Launch Smart Advisor"}
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/calculator"
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-5 py-3 text-sm font-medium hover:bg-muted transition"
              >
                {lang === "bn" ? "অ্যাডভান্স টুল" : "Advanced tools"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Smart Planner — primary entry */}
      <section className="container pt-8 pb-2">
        <Link
          to="/plan"
          className="group relative block overflow-hidden rounded-2xl border-2 border-primary/50 bg-gradient-to-br from-primary/15 via-accent/10 to-warning/10 p-6 md:p-8 transition hover:border-primary/80 hover:shadow-[0_20px_60px_-20px_hsl(var(--primary)/0.6)]"
        >
          <div className="flex flex-col md:flex-row items-start md:items-center gap-5">
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-primary text-primary-foreground shadow-[0_0_40px_hsl(var(--primary)/0.5)]">
              <Sparkles className="h-8 w-8" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="rounded-full bg-warning/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-warning">NEW</span>
                <span className="rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">All-in-one</span>
                <span className="text-[11px] font-mono uppercase tracking-wider text-primary">Brain + Combo + Tray + Calculator</span>
              </div>
              <h2 className="font-display text-xl md:text-2xl font-bold tracking-tight mb-1.5">
                {lang === "bn" ? "স্মার্ট জব প্ল্যানার — সব একসাথে" : "Smart Job Planner — everything in one place"}
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {lang === "bn"
                  ? "১২টা প্রিসেট থেকে বেছে নিন, কোয়ান্টিটি দিন — সিস্টেম সবচেয়ে সস্তা প্ল্যান, ভিজ্যুয়াল কাটিং ডায়াগ্রাম, ফিনিশিং খরচ ও সেলিং প্রাইস বের করে দেবে। Inbox-এ অন্য job থাকলে একসাথে ছাপালে কত সাশ্রয়ও দেখাবে।"
                  : "Pick from 12 presets, enter quantity — get the cheapest plan, visual cutting diagram, finishing cost, and selling price. Inbox jobs auto-suggest batch savings."}
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-medium">
                <span className="rounded-full bg-success/10 px-2 py-1 text-success">{lang === "bn" ? "এক ক্লিক প্ল্যান" : "1-click plan"}</span>
                <span className="rounded-full bg-primary/10 px-2 py-1 text-primary">{lang === "bn" ? "ব্যাচ সাশ্রয়" : "Batch savings"}</span>
                <span className="rounded-full bg-accent/10 px-2 py-1 text-accent">{lang === "bn" ? "ফিনিশিং কস্ট" : "Finishing cost"}</span>
                <span className="rounded-full bg-warning/10 px-2 py-1 text-warning">{lang === "bn" ? "WhatsApp শেয়ার" : "WhatsApp share"}</span>
              </div>
            </div>
            <ArrowRight className="hidden md:block h-6 w-6 text-primary transition group-hover:translate-x-1" />
          </div>
        </Link>
      </section>

      {/* Legacy quick-entry cards (kept for advanced users) */}
      <section className="container pt-4 pb-2">
        <p className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground mb-2">
          {lang === "bn" ? "অ্যাডভান্সড টুল" : "Advanced tools"}
        </p>
        <Link
          to="/tray"
          className="group flex items-center gap-4 rounded-xl border border-accent/30 bg-accent/5 p-4 transition hover:border-accent/60 hover:bg-accent/10"
        >
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent">
            <Inbox className="h-6 w-6" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-display text-base font-bold mb-0.5">
              {lang === "bn" ? "সান প্রেস ট্রে — সহজ মোড" : "Sun Press Tray — Easy Mode"}
            </h3>
            <p className="text-xs text-muted-foreground">
              {lang === "bn"
                ? "প্রোডাক্ট টেনে কাগজে বসান, সাথে সাথে শিট সংখ্যা ও খরচ দেখুন।"
                : "Drag products onto a sheet, see sheet count & cost instantly."}
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-accent transition group-hover:translate-x-1" />
        </Link>
      </section>

      {/* Press Brain — flagship feature */}
      <section className="container pb-12">
        <Link
          to="/brain"
          className="group relative block overflow-hidden rounded-2xl border-2 border-primary/40 bg-gradient-to-br from-primary/10 via-accent/8 to-warning/8 p-6 md:p-8 transition hover:border-primary/70 hover:shadow-[0_20px_60px_-20px_hsl(var(--primary)/0.5)]"
        >
          <div className="flex flex-col md:flex-row items-start md:items-center gap-5">
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-primary text-primary-foreground shadow-[0_0_40px_hsl(var(--primary)/0.5)]">
              <BrainIcon className="h-8 w-8" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="rounded-full bg-warning/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-warning">NEW</span>
                <span className="text-[11px] font-mono uppercase tracking-wider text-primary">Real-life decision engine</span>
              </div>
              <h2 className="font-display text-xl md:text-2xl font-bold tracking-tight mb-1.5">
                {lang === "bn" ? "প্রেস ব্রেইন — একজন pressman যেভাবে চিন্তা করে" : "Press Brain — thinks like a senior pressman"}
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {lang === "bn"
                  ? "একই জব ৮ ভাবে layout করে cheapest টা বের করে দেয় — full sheet, pre-cut, work-and-turn, ছোট প্রেস। সাথে অন্য pending job এর সাথে batch suggestion।"
                  : "Generates 8 alternative layouts for the same job and finds the cheapest — full sheet, pre-cut, work-and-turn, small press. Plus batch suggestions with your pending jobs."}
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-medium">
                <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-1 text-success">
                  <TrendingDown className="h-3 w-3" /> {lang === "bn" ? "কস্ট ৪০% কমাও" : "Cut cost up to 40%"}
                </span>
                <span className="rounded-full bg-primary/10 px-2 py-1 text-primary">8 scenarios</span>
                <span className="rounded-full bg-accent/10 px-2 py-1 text-accent">Batch finder</span>
                <span className="rounded-full bg-warning/10 px-2 py-1 text-warning">Custom rates</span>
              </div>
            </div>
            <ArrowRight className="hidden md:block h-6 w-6 text-primary transition group-hover:translate-x-1" />
          </div>
        </Link>
      </section>

      {/* Features */}
      <section className="container pb-20">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { icon: Layers, t: "home.feat1.title", b: "home.feat1.body", to: "/calculator" },
            { icon: Ruler, t: "home.feat2.title", b: "home.feat2.body", to: "/spine" },
            { icon: FileText, t: "home.feat3.title", b: "home.feat3.body", to: "/forma" },
            { icon: Boxes, t: "home.feat4.title", b: "home.feat4.body", to: "/combo" },
            { icon: Sparkles, t: "home.feat5.title", b: "home.feat5.body", to: "/wastage" },
            { icon: Wallet, t: "home.feat6.title", b: "home.feat6.body", to: "/cost" },
            { icon: ReceiptText, t: "home.feat7.title", b: "home.feat7.body", to: "/quotation" },
          ].map((f) => (
            <Link
              to={f.to}
              key={f.t}
              className="group relative rounded-xl border border-border bg-surface/60 p-6 transition hover:border-primary/40 hover:bg-surface"
            >
              <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary mb-4">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold mb-1.5 flex items-center gap-2">
                {t(f.t)}
                <span className="text-[10px] font-mono uppercase tracking-wider rounded bg-primary/15 px-1.5 py-0.5 text-primary">Live</span>
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{t(f.b)}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="container pb-24 scroll-mt-20">
        <h2 className="font-display text-2xl md:text-3xl font-bold mb-8 tracking-tight">{t("home.cta2")}</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            { t: "home.how1.title", b: "home.how1.body" },
            { t: "home.how2.title", b: "home.how2.body" },
            { t: "home.how3.title", b: "home.how3.body" },
          ].map((s, i) => (
            <div key={s.t} className="rounded-xl border border-border bg-surface/60 p-6">
              <div className="font-mono text-xs uppercase tracking-widest text-primary mb-3">Step {i + 1}</div>
              <h3 className="font-display text-lg font-semibold mb-1.5">{t(s.t)}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{t(s.b)}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
