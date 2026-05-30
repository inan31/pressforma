import { Link } from "react-router-dom";
import { ArrowRight, Layers, Ruler, FileText, Sparkles, Boxes, Wallet, ReceiptText } from "lucide-react";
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
                to="/calculator"
                className="group inline-flex items-center gap-2 rounded-lg bg-gradient-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-[0_8px_30px_-8px_hsl(var(--primary)/0.6)] hover:shadow-[0_12px_40px_-8px_hsl(var(--primary)/0.8)] transition"
              >
                {t("home.cta")}
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Link>
              <a href="#how" className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-5 py-3 text-sm font-medium hover:bg-muted transition">
                {t("home.cta2")}
              </a>
            </div>
          </div>
        </div>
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
