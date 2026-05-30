import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Home, Calculator as CalcIcon, Info, Languages, Scissors, BookOpen, Grid3x3, Layers, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function LangToggle() {
  const { lang, setLang } = useI18n();
  return (
    <button
      onClick={() => setLang(lang === "en" ? "bn" : "en")}
      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition"
      aria-label="Toggle language"
    >
      <Languages className="h-3.5 w-3.5" />
      {lang === "en" ? "বাংলা" : "EN"}
    </button>
  );
}

function Header() {
  const { t } = useI18n();
  const nav = [
    { to: "/", label: t("nav.home") },
    { to: "/calculator", label: t("nav.calculator") },
    { to: "/spine", label: t("nav.spine") },
    { to: "/forma", label: t("nav.forma") },
    { to: "/combo", label: t("nav.combo") },
    { to: "/wastage", label: t("nav.wastage") },
    { to: "/about", label: t("nav.about") },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-primary text-primary-foreground shadow-[0_0_24px_hsl(var(--primary)/0.35)] transition group-hover:scale-105">
            <Scissors className="h-4.5 w-4.5" strokeWidth={2.5} />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-display text-base font-bold tracking-tight">PressForma</span>
            <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">cutting · imposition</span>
          </div>
        </Link>
        <nav className="hidden md:flex items-center gap-1">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === "/"}
              className={({ isActive }) =>
                cn(
                  "rounded-md px-3 py-1.5 text-sm font-medium transition",
                  isActive ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <LangToggle />
      </div>
    </header>
  );
}

function MobileNav() {
  const { t } = useI18n();
  const items = [
    { to: "/", label: t("nav.home"), icon: Home },
    { to: "/calculator", label: t("nav.calculator"), icon: CalcIcon },
    { to: "/spine", label: t("nav.spine"), icon: BookOpen },
    { to: "/forma", label: t("nav.forma"), icon: Grid3x3 },
    { to: "/combo", label: t("nav.combo"), icon: Layers },
    { to: "/wastage", label: t("nav.wastage"), icon: Sparkles },
  ];
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-background/95 backdrop-blur-xl">
      <div className="grid grid-cols-6">
        {items.map((it) => (
          <NavLink
            key={it.to}
            to={it.to}
            end={it.to === "/"}
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center justify-center gap-0.5 py-2 text-[9px] font-medium transition",
                isActive ? "text-primary" : "text-muted-foreground"
              )
            }
          >
            <it.icon className="h-[18px] w-[18px]" />
            {it.label}
          </NavLink>
        ))}
      </div>
      <div style={{ height: "env(safe-area-inset-bottom)" }} />
    </nav>
  );
}

function Footer() {
  const { t } = useI18n();
  return (
    <footer className="border-t border-border/60 py-8 mt-16 mb-16 md:mb-0">
      <div className="container flex flex-col md:flex-row items-center justify-between gap-3 text-sm text-muted-foreground">
        <div className="flex flex-col md:flex-row items-center gap-2 md:gap-4">
          <p>{t("footer.tag")}</p>
          <a href="tel:+8801349241386" className="font-mono text-xs text-primary hover:underline">
            +8801349241386
          </a>
        </div>
        <p className="font-mono text-xs">© {new Date().getFullYear()} PressForma · {t("footer.built")}</p>
      </div>
    </footer>
  );
}

export default function Layout() {
  const loc = useLocation();
  // smooth scroll-to-top on route change
  if (typeof window !== "undefined") {
    // noop: read for side-effect via key
  }
  return (
    <div key={loc.pathname} className="min-h-dvh flex flex-col">
      <Header />
      <main className="flex-1 pb-16 md:pb-0">
        <Outlet />
      </main>
      <Footer />
      <MobileNav />
    </div>
  );
}
