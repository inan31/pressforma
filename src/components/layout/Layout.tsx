import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Home, Info, Languages, Scissors,
  FileText, MoreHorizontal,
  Sun, Moon, Inbox, Receipt, LogIn, LogOut, NotebookPen, LayoutGrid, BookOpen } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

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

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button
      onClick={toggle}
      className="inline-flex items-center justify-center rounded-md border border-border bg-surface h-[30px] w-[30px] text-foreground hover:bg-muted transition"
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      title={theme === "dark" ? "Light mode" : "Dark mode"}
    >
      {theme === "dark"
        ? <Sun className="h-3.5 w-3.5" />
        : <Moon className="h-3.5 w-3.5" />}
    </button>
  );
}

function AuthControl() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    return (
      <Link
        to="/auth"
        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium hover:bg-muted transition"
      >
        <LogIn className="h-3.5 w-3.5" />
        {bn ? "লগইন" : "Sign in"}
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-1.5">
      <span className="hidden lg:inline max-w-[150px] truncate text-[11px] text-muted-foreground">
        {user.email}
      </span>
      <button
        onClick={async () => { await signOut(); navigate("/auth"); }}
        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium hover:bg-muted transition"
      >
        <LogOut className="h-3.5 w-3.5" />
        {bn ? "লগ-আউট" : "Sign out"}
      </button>
    </div>
  );
}


function Header() {
  const { t, lang } = useI18n();
  const bn = lang === "bn";
  const nav = [
    { to: "/", label: t("nav.home") },
    { to: "/job", label: bn ? "জব" : "Job", primary: true },
    { to: "/gang", label: bn ? "গ্যাং (অটো)" : "Gang (auto)" },
    { to: "/magazine", label: bn ? "ম্যাগাজিন" : "Magazine" },
    { to: "/cutting", label: bn ? "কাটিং" : "Cutting" },
    { to: "/spine", label: bn ? "স্পাইন" : "Spine" },
    { to: "/quotation", label: bn ? "কোটেশন" : "Quotation" },
    { to: "/quotes", label: bn ? "সেভড" : "Saved" },
    { to: "/notes", label: bn ? "নোট" : "Notes" },
    { to: "/settings", label: bn ? "সেটিং" : "Settings" },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-primary text-primary-foreground shadow-[0_0_24px_hsl(var(--primary)/0.35)] transition group-hover:scale-105">
            <Scissors className="h-4.5 w-4.5" strokeWidth={2.5} />
          </div>
          <div className="hidden min-[400px]:flex flex-col leading-none">
            <span className="font-display text-base font-bold tracking-tight">PressForma</span>
            <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">cutting · imposition</span>
          </div>
        </Link>
        <nav className="hidden md:flex items-center gap-0.5 flex-wrap justify-end">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === "/"}
              className={({ isActive }) =>
                cn(
                  "rounded-md px-2.5 py-1.5 text-sm font-medium transition",
                  n.primary && !isActive && "text-primary bg-primary/5 ring-1 ring-primary/30 hover:bg-primary/10",
                  isActive ? "text-primary bg-primary/10" : !n.primary && "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <AuthControl />
          <ThemeToggle />
          <LangToggle />
        </div>


      </div>
    </header>
  );
}

function MoreDrawer() {
  const { t, lang } = useI18n();
  const bn = lang === "bn";
  const [open, setOpen] = useState(false);
  const items = [
    { to: "/cutting", label: bn ? "কাটিং" : "Cutting", icon: Scissors },
    { to: "/magazine", label: bn ? "ম্যাগাজিন" : "Magazine", icon: BookOpen },
    { to: "/spine", label: bn ? "স্পাইন" : "Spine", icon: BookOpen },
    { to: "/settings", label: bn ? "সেটিং" : "Settings", icon: BookOpen },
    { to: "/quotes", label: bn ? "সেভড কোটস" : "Saved Quotes", icon: Receipt },
    { to: "/notes", label: bn ? "নোট" : "Notes", icon: NotebookPen },
    
    { to: "/about", label: t("nav.about"), icon: Info },
  ];
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          className="flex flex-col items-center justify-center gap-0.5 py-2 text-[9px] font-medium text-muted-foreground"
          aria-label="More"
        >
          <MoreHorizontal className="h-[18px] w-[18px]" />
          {t("nav.more")}
        </button>
      </SheetTrigger>
      <SheetContent side="bottom" className="rounded-t-2xl">
        <SheetHeader className="text-left">
          <SheetTitle>{t("nav.more")}</SheetTitle>
        </SheetHeader>
        <div className="grid grid-cols-3 gap-2 mt-4 pb-4">
          {items.map((it) => (
            <NavLink
              key={it.to}
              to={it.to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center gap-1.5 rounded-xl border p-4 transition",
                  isActive ? "border-primary/40 bg-primary/5 text-primary" : "border-border bg-surface/60 hover:bg-muted/50"
                )
              }
            >
              <it.icon className="h-5 w-5" />
              <span className="text-xs font-medium">{it.label}</span>
            </NavLink>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function MobileNav() {
  const { t, lang } = useI18n();
  const bn = lang === "bn";
  const items = [
    { to: "/", label: t("nav.home"), icon: Home },
    { to: "/job", label: bn ? "জব" : "Job", icon: Inbox, primary: true },
    { to: "/gang", label: bn ? "গ্যাং (অটো)" : "Gang (auto)", icon: LayoutGrid },
    { to: "/cutting", label: bn ? "কাটিং" : "Cutting", icon: Scissors },
    { to: "/quotation", label: t("nav.quote"), icon: FileText },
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
                it.primary && !isActive && "text-primary",
                isActive ? "text-primary" : !it.primary && "text-muted-foreground"
              )
            }
          >
            <it.icon className={cn("h-[18px] w-[18px]", it.primary && "drop-shadow-[0_0_6px_hsl(var(--primary)/0.6)]")} />
            {it.label}
          </NavLink>
        ))}
        <MoreDrawer />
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
