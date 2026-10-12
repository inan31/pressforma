import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Home, Info, Languages, CircleDollarSign,
  FileText, Menu,
  Sun, Moon, Inbox, Receipt, LogIn, LogOut,
  UserRound, MessageCircleQuestion, ShieldCheck, FileLock2, Settings, ChevronRight,
  Facebook, Instagram, Linkedin, Youtube } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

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
    { to: "/cutting", label: bn ? "কাটিং" : "Cutting" },
    { to: "/quotation", label: bn ? "কোটেশন" : "Quotation" },
    { to: "/quotes", label: bn ? "সেভড" : "Saved" },
    { to: "/orders", label: bn ? "টাকার খাতা" : "Ledgers" },
    { to: "/parties", label: bn ? "কর্মচারী ও অন্যান্য" : "Staff & others" },
    { to: "/notes", label: bn ? "নোট" : "Notes" },
    { to: "/settings", label: bn ? "সেটিং" : "Settings" },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <img src="/favicon.png" alt="PressForma" className="h-10 w-10 object-contain transition group-hover:scale-105" />
          <div className="hidden min-[400px]:flex flex-col leading-none">
            <span className="font-display text-lg font-bold tracking-tight"><span className="text-primary">Press</span><span className="text-accent">Forma</span></span>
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
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const accountItems = [
    { to: user ? "/account" : "/auth", label: user ? (bn ? "My Account" : "My Account") : (bn ? "লগইন" : "Sign in"), sub: user?.email ?? (bn ? "আপনার অ্যাকাউন্ট খুলুন" : "Open your account"), icon: user ? UserRound : LogIn },
    { to: "/quotes", label: bn ? "সেভ করা কাজ" : "Saved work", sub: bn ? "আগের হিসাব ও কোটেশন" : "Calculations and quotations", icon: Receipt },
  ];
  const infoItems = [
    { to: "/about", label: bn ? "আমাদের সম্পর্কে" : "About us", sub: "Sun Printing & Packaging", icon: Info },
    { to: "/contact", label: bn ? "যোগাযোগ ও সহায়তা" : "Contact & help", sub: "+8801349241386", icon: MessageCircleQuestion },
    { to: "/terms-privacy", label: bn ? "শর্তাবলী ও গোপনীয়তা" : "Terms & privacy", sub: "Terms & Privacy", icon: FileLock2 },
    { to: "/refund-policy", label: bn ? "রিফান্ড নীতি" : "Refund policy", sub: "Refund Policy", icon: ShieldCheck },
    { to: "/settings", label: bn ? "সেটিং" : "Settings", sub: bn ? "মেশিন, কাগজ ও দাম" : "Machines, paper and prices", icon: Settings },
  ];
  const menuRow = (it: typeof infoItems[number]) => (
    <NavLink key={it.to} to={it.to} onClick={() => setOpen(false)} className={({ isActive }) => cn("flex min-w-0 items-center gap-3 border-b border-border px-4 py-3.5 last:border-b-0", isActive && "bg-primary/10 text-primary")}>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-primary/10 text-primary"><it.icon className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1"><span className="block font-semibold">{it.label}</span><span className="block truncate text-xs text-muted-foreground">{it.sub}</span></span>
      <ChevronRight className="h-4 w-4 text-muted-foreground" />
    </NavLink>
  );
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
          <Button variant="ghost"
          className="flex flex-col items-center justify-center gap-0.5 py-2 text-[9px] font-medium text-muted-foreground"
          aria-label="More"
        >
            <Menu className="h-[18px] w-[18px]" />
          {t("nav.more")}
          </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[86dvh] overflow-y-auto rounded-t-xl px-4 pb-8">
        <SheetHeader className="text-left">
          <SheetTitle>{t("nav.more")}</SheetTitle>
        </SheetHeader>
        <div className="mt-4 overflow-hidden rounded-lg border-2 border-border bg-surface">{accountItems.map(menuRow)}</div>
        <div className="mt-4 overflow-hidden rounded-lg border-2 border-border bg-surface">{infoItems.map(menuRow)}</div>
        {user && <Button variant="outline" className="mt-4 w-full" onClick={async () => { await signOut(); setOpen(false); navigate("/auth"); }}><LogOut />{bn ? "লগ-আউট" : "Sign out"}</Button>}
        <div className="mt-6 flex items-center justify-center gap-3" aria-label="Social media — coming soon">
          {[Facebook, Instagram, Linkedin, Youtube].map((Icon, index) => <span key={index} title={bn ? "শিগগির আসছে" : "Coming soon"} className="grid h-10 w-10 place-items-center rounded-full border border-border bg-muted text-muted-foreground"><Icon className="h-5 w-5" /></span>)}
          <span title={bn ? "শিগগির আসছে" : "Coming soon"} className="grid h-10 w-10 place-items-center rounded-full border border-border bg-muted text-sm font-bold text-muted-foreground">P</span>
        </div>
        <p className="mt-5 text-center text-xs text-muted-foreground">PressForma · Sun Printing & Packaging</p>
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
    { to: "/quotation", label: t("nav.quote"), icon: FileText },
    { to: "/quotes", label: bn ? "সেভড" : "Saved", icon: Receipt },
    { to: "/orders", label: bn ? "হিসাব" : "Ledger", icon: CircleDollarSign },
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
  const { t, lang } = useI18n();
  const bn = lang === "bn";
  const links = [
    { to: "/job", label: bn ? "নতুন জব" : "New job" },
    { to: "/quotation", label: bn ? "কোটেশন" : "Quotation" },
    { to: "/quotes", label: bn ? "সেভ করা কাজ" : "Saved work" },
    { to: "/about", label: bn ? "আমাদের সম্পর্কে" : "About us" },
    { to: "/contact", label: bn ? "যোগাযোগ ও সহায়তা" : "Contact & help" },
    { to: "/terms-privacy", label: bn ? "শর্ত ও গোপনীয়তা" : "Terms & privacy" },
    { to: "/refund-policy", label: bn ? "রিফান্ড নীতি" : "Refund policy" },
  ];
  return (
    <footer className="border-t border-border bg-footer text-footer-foreground mb-16 md:mb-0">
      <div className="container grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-4 lg:py-16">
        <div>
          <Link to="/" className="flex items-center gap-3"><img src="/favicon.png" alt="PressForma" className="h-12 w-12 object-contain" /><span className="text-xl font-bold"><span className="text-primary">Press</span><span className="text-accent">Forma</span></span></Link>
          <p className="mt-4 text-sm leading-7 text-footer-foreground/70">{bn ? "Sun Printing & Packaging-এর বাস্তব অভিজ্ঞতা থেকে তৈরি—বাংলাদেশের প্রেসের হিসাব, কাটিং, কোটেশন ও কাজ গুছিয়ে রাখার সফটওয়্যার।" : "Built from Sun Printing & Packaging's real experience — software for print costing, cutting, quotations and organised work."}</p>
        </div>
        <div><h2 className="font-bold">{bn ? "দরকারি লিংক" : "Useful links"}</h2><nav className="mt-4 grid gap-2">{links.map((link) => <Link key={link.to} to={link.to} className="text-sm text-footer-foreground/70 transition hover:text-primary">• {link.label}</Link>)}</nav></div>
        <div><h2 className="font-bold">{bn ? "যোগাযোগের তথ্য" : "Contact details"}</h2><div className="mt-4 space-y-3 text-sm leading-6 text-footer-foreground/70"><p>Mohammadia Super Market, Sobhanbagh,<br />Dhanmondi 27, Dhaka 1209</p><a className="block hover:text-primary" href="mailto:info@printingsun.com">info@printingsun.com</a><a className="block hover:text-primary" href="tel:+8801349241386">+8801349241386</a></div></div>
        <div><h2 className="font-bold">{bn ? "ফলো করুন" : "Follow us"}</h2><div className="mt-4 flex flex-wrap gap-2" aria-label={bn ? "সোশ্যাল মিডিয়া শিগগির আসছে" : "Social media coming soon"}>{[Facebook, Instagram, Linkedin, Youtube].map((Icon, index) => <span key={index} title={bn ? "শিগগির আসছে" : "Coming soon"} className="grid h-10 w-10 place-items-center rounded-full border border-footer-foreground/20 bg-footer-foreground/10 text-footer-foreground/70"><Icon className="h-5 w-5" /></span>)}<span title={bn ? "শিগগির আসছে" : "Coming soon"} className="grid h-10 w-10 place-items-center rounded-full border border-footer-foreground/20 bg-footer-foreground/10 text-sm font-bold text-footer-foreground/70">P</span></div><p className="mt-4 text-xs text-footer-foreground/50">{bn ? "সোশ্যাল লিংক শিগগির যোগ হবে" : "Social links are coming soon"}</p></div>
      </div>
      <div className="border-t border-footer-foreground/10">
        <div className="container flex flex-col items-center justify-between gap-2 py-5 text-center text-xs text-footer-foreground/50 md:flex-row"><p>© {new Date().getFullYear()} Sun Printing & Packaging. {bn ? "সর্বস্বত্ব সংরক্ষিত।" : "All rights reserved."}</p><p>PressForma · {t("footer.built")}</p></div>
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
