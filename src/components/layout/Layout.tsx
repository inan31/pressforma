import TutorialButton from "@/components/TutorialButton";
import { placeFor } from "@/lib/tutorials";
import { AskAiPageButton, GlobalAskAiHost } from "@/components/ai/AiEstimatorDialog";
import { toast } from "sonner";
import { exceeds, limitForLabel } from "@/lib/inputLimits";
import { InstallHelp, installApp, isInstalled } from "@/components/InstallAppBar";
import { Download } from "lucide-react";
import { useBusinessInfo, waDigits, withContact } from '@/lib/businessInfo';
import { BadgeDollarSign } from "lucide-react";
import { SHOW_CUSTOMERS } from "@/lib/features";
import { refreshCentral } from "@/lib/central";
import { Suspense, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Home, Info, Languages, CircleDollarSign, BookOpen,
  FileText, Menu,
  Sun, Moon, Inbox, Receipt, LogIn, LogOut,
  UserRound, MessageCircleQuestion, ShieldCheck, FileLock2, Settings, ChevronRight,
  Globe2, Mail, ArrowLeft, MapPin, Phone, Trash2, HardDrive, ChevronDown, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { NoticeBell, NoticeBanners, DeviceHeartbeat } from "@/components/NoticeCenter";
import { FacebookIcon, YouTubeIcon } from "@/components/icons/SocialIcons";
import { DeletePinHost } from "@/lib/deletePin";
import { accountLang, hasManualLang, markManualLang } from "@/lib/accountLang";
import { supabase } from "@/integrations/supabase/client";
import { FACEBOOK_URL, YOUTUBE_URL } from "@/lib/social";



function UserBell() { const { user } = useAuth(); return user ? <NoticeBell /> : null; }

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { readyLangs } from "@/lib/languages";
import pressformaLogo from "@/assets/brand-logo.png";


function LangToggle() {
  const { uiLang, setLang } = useI18n();
  const langs = readyLangs();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition"
          aria-label="Choose language"
          data-no-tx
        >
          <Languages className="h-3.5 w-3.5" />
          {uiLang === "bn" ? "বাংলা" : uiLang.toUpperCase()}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" data-no-tx>
        {langs.map(l => (
          <DropdownMenuItem key={l.code} onClick={() => { markManualLang(); setLang(l.code); }} className={l.code === uiLang ? "font-bold" : ""}>
            {l.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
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

function CentralSync() {
  const { user } = useAuth();
  const { lang, setLang } = useI18n();
  useEffect(() => { if (user) void refreshCentral(); }, [user]);
  // Signed-in members see their region's language (intl → English) unless they pressed the language button.
  useEffect(() => {
    if (!user || hasManualLang()) return;
    let off = false;
    const meta = (user.user_metadata as { signup?: string } | undefined)?.signup;
    void (async () => {
      // The saved region wins (it follows the profile country); sign-up metadata is only a fallback.
      const { data } = await supabase.from("intl_signups").select("region").eq("user_id", user.id).maybeSingle();
      const region: string | null = data?.region ?? (meta === "intl" ? "intl" : null);
      const next = accountLang(region, hasManualLang());
      if (!off && next && next !== lang) setLang(next);
    })();
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);
  return null;
}

function AuthControl() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const { user, signOut, isAdmin } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    return (
      <Link
        to="/signin"
        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium hover:bg-muted transition"
      >
        <LogIn className="h-3.5 w-3.5" />
        {bn ? "লগইন" : "Sign in"}
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-1.5">
      <span className="hidden 2xl:inline max-w-[110px] xl:max-w-[150px] truncate text-[11px] text-muted-foreground">
        {user.email}
      </span>
      <button
        onClick={async () => { await signOut(); navigate("/signin"); }}
        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium hover:bg-muted transition"
      >
        <LogOut className="h-3.5 w-3.5" />
        {bn ? "লগ-আউট" : "Sign out"}
      </button>
    </div>
  );
}


function Header() {
  const { isAdmin } = useAuth();
  const { t, lang } = useI18n();
  const bn = lang === "bn";
  const nav = [
    { to: "/", label: t("nav.home") },
    { to: "/job", label: bn ? "জব" : "Job", primary: true },
    { to: "/quotation", label: bn ? "বিল / ক্যাশ মেমো" : "Bill / cash memo" },
    { to: "/books", label: bn ? "হিসাবের খাতা ও নোট" : "Orders & Notes" },
    { to: "/about", label: bn ? "আমাদের সম্পর্কে" : "About us" },
    { to: "/manual", label: bn ? "ম্যানুয়াল" : "Manual" },
    { to: "/contact", label: bn ? "যোগাযোগ" : "Contact" },
    { to: "/terms-privacy", label: bn ? "শর্ত ও রিফান্ড" : "Terms & refund" },
    { to: "/quotes", label: bn ? "সেভ করা কাজ" : "Saved work" },
    { to: "/settings", label: bn ? "সেটিং" : "Settings" },
  ];
  return (
    <div className="sticky top-0 z-40">
    <header className="bg-navbar text-navbar-foreground shadow-lg">
      <div className="mx-auto flex h-[52px] max-w-[1600px] items-center justify-between gap-1 px-2 sm:gap-3 sm:px-4">
        <Link to="/" className="flex items-center gap-2 group shrink-0">
          <img src={pressformaLogo} alt="PressForma" width={36} height={36} className="h-9 w-9 shrink-0 rounded-full object-contain" />
          <span className="flex flex-col leading-none">
            <span className="text-base font-bold">PressForma</span>
          </span>
        </Link>
        <nav className="hidden lg:flex items-center gap-0.5 ml-auto">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === "/"}
              className={({ isActive }) => cn("whitespace-nowrap rounded-md px-1.5 xl:px-2 py-1.5 text-xs font-medium transition",
                isActive ? "bg-navbar-active text-navbar-foreground shadow-md" : "text-navbar-foreground font-semibold hover:bg-navbar-foreground/10 hover:text-navbar-foreground")}>
              {n.label}
            </NavLink>
          ))}
          <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" className="text-navbar-foreground hover:bg-navbar-foreground/10 hover:text-navbar-foreground">{bn ? "আরও" : "More"}<ChevronDown className="h-4 w-4" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem asChild><Link to="/ai-estimator"><Sparkles className="mr-2 h-4 w-4 text-accent" />PressForma AI Assistant</Link></DropdownMenuItem>{isAdmin && <DropdownMenuItem asChild><Link to="/badmin"><ShieldCheck className="mr-2 h-4 w-4" />PressForma Admin</Link></DropdownMenuItem>}<DropdownMenuItem asChild><Link to="/account"><UserRound className="mr-2 h-4 w-4" />My Account</Link></DropdownMenuItem><DropdownMenuItem asChild><Link to="/plans"><BadgeDollarSign className="mr-2 h-4 w-4" />{bn ? "প্ল্যান ও দাম" : "Plans & Pricing"}</Link></DropdownMenuItem><DropdownMenuItem asChild><Link to="/recycle-bin"><Trash2 className="mr-2 h-4 w-4" />{bn ? "রিসাইকেল বিন" : "Recycle bin"}</Link></DropdownMenuItem><DropdownMenuItem asChild><Link to="/memory-usage"><HardDrive className="mr-2 h-4 w-4" />{bn ? "মেমোরি ব্যবহার" : "Storage usage"}</Link></DropdownMenuItem></DropdownMenuContent></DropdownMenu>
        </nav>
        <div className="flex items-center gap-1 sm:gap-2 [&_a]:border-navbar-foreground/20 [&_a]:bg-navbar-foreground/10 [&_a]:text-navbar-foreground [&_button]:border-navbar-foreground/20 [&_button]:bg-navbar-foreground/10 [&_button]:text-navbar-foreground [&_span]:text-navbar-foreground/70">
          <CentralSync /><DeviceHeartbeat /><UserBell /><AuthControl />
          <ThemeToggle />
          <LangToggle />
        </div>
      </div>
    </header>
    </div>
  );
}

function MoreDrawer() {
  const { t, lang } = useI18n();
  const bn = lang === "bn";
  const [open, setOpenRaw] = useState(false);
  // Phone Back closes the menu instead of leaving the site: opening adds one history step.
  const setOpen = (v: boolean) => {
    if (v && !open) { window.history.pushState({ ...(window.history.state || {}), pfMenu: 1 }, ""); setOpenRaw(true); }
    else if (!v && open) { setOpenRaw(false); if (window.history.state?.pfMenu) window.history.back(); }
  };
  useEffect(() => {
    const onPop = () => setOpenRaw(false);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const [installHelp, setInstallHelp] = useState<"ios" | "none" | null>(null);
  const { user, signOut, isAdmin } = useAuth();
  const biz = useBusinessInfo();
  const navigate = useNavigate();
  const accountItems = [
    ...(isAdmin ? [{ to: "/badmin", label: "PressForma Admin", sub: bn ? "ব্যবহারকারী ও হোমপেজ নিয়ন্ত্রণ" : "Users and home content", icon: ShieldCheck }] : []),
    { to: user ? "/account" : "/signin", label: user ? (bn ? "My Account" : "My Account") : (bn ? "লগইন" : "Sign in"), sub: user?.email ?? (bn ? "আপনার অ্যাকাউন্ট খুলুন" : "Open your account"), icon: user ? UserRound : LogIn },
    ...(user ? [{ to: "/plans", label: bn ? "প্ল্যান ও দাম" : "Plans & Pricing", sub: bn ? "আপনার প্ল্যান ও সাবস্ক্রিপশন" : "Your plan and subscription", icon: BadgeDollarSign }] : []),
    { to: "/settings", label: bn ? "সেটিং" : "Settings", sub: bn ? "মেশিন, কাগজ ও দাম" : "Machines, paper and prices", icon: Settings },
    { to: "/ai-estimator", label: "PressForma AI Assistant", sub: bn ? "যেকোনো প্রশ্ন, গাইড ও লেআউট অ্যাসিস্ট্যান্ট" : "Hybrid AI printing assistant & layout guide", icon: Sparkles },
    { to: "/manual", label: bn ? "লেআউট ম্যানুয়াল ও হেল্প" : "Layout Manual & Help", sub: bn ? "Sheetwise, Work-and-Turn, 2-Gripper, ব্লিড ও গ্যাপ" : "Sheetwise, Work-and-Turn, 2-Gripper, bleed & gaps", icon: BookOpen },
    { to: "/recycle-bin", label: bn ? "রিসাইকেল বিন" : "Recycle bin", sub: bn ? "মুছে ফেলা কোটেশন" : "Deleted quotations", icon: Trash2 },
    { to: "/memory-usage", label: bn ? "মেমোরি ব্যবহার" : "Storage usage", sub: bn ? "কত MB / GB ব্যবহার হচ্ছে" : "MB / GB used", icon: HardDrive },
  ];
  const infoItems = [
    { to: "/about", label: bn ? "আমাদের সম্পর্কে" : "About us", sub: "PressForma", icon: Info },
    ...(SHOW_CUSTOMERS ? [{ to: "/our-customers", label: bn ? "আমাদের কাস্টমার" : "Our customers", sub: "Our customers", icon: Info }] : []),
    { to: "/contact", label: bn ? "যোগাযোগ ও সহায়তা" : "Contact & help", sub: biz.phone, icon: MessageCircleQuestion },
    { to: "/terms-privacy", label: bn ? "শর্ত, গোপনীয়তা ও রিফান্ড নীতি" : "Terms, privacy & refund", sub: "Terms & Privacy", icon: FileLock2 },
  ];
  const menuRow = (it: typeof infoItems[number]) => (
    <NavLink key={it.to} to={it.to} replace onClick={() => setOpenRaw(false)} className={({ isActive }) => cn("flex min-w-0 items-center gap-3 border-b border-border px-4 py-3.5 last:border-b-0", isActive && "bg-primary/10 text-primary")}>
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
        {user && <Button variant="outline" className="mt-4 w-full" onClick={async () => { await signOut(); setOpenRaw(false); navigate("/signin", { replace: true }); }}><LogOut />{bn ? "লগ-আউট" : "Sign out"}</Button>}
        {!isInstalled() && <Button variant="outline" data-ro-ok className="mt-2 w-full" onClick={async () => { const r = await installApp(); if (r !== "ok") setInstallHelp(r); }}><Download />{bn ? "অ্যাপ ইনস্টল করুন" : "Install app"}</Button>}
        {installHelp && <InstallHelp kind={installHelp} onClose={() => setInstallHelp(null)} />}
        <div className="mt-5 text-center"><p className="text-base font-bold"><span className="text-primary">Press</span><span className="text-accent">Forma</span></p><p className="mt-1 text-xs text-muted-foreground">Version 1.0</p></div>
      </SheetContent>
    </Sheet>
  );
}

// Hard stop: digits past a field's ceiling never enter the box (protects every calculator).
function fieldText(el: HTMLInputElement): string {
  const lab = el.closest("label")?.textContent || (el.id ? document.querySelector(`label[for="${el.id}"]`)?.textContent : "") || "";
  return [el.dataset.limitLabel, el.getAttribute("aria-label"), el.placeholder, el.name, lab].filter(Boolean).join(" ");
}
function NumberLimitWatch() {
  useEffect(() => {
    let last = 0;
    const on = (e: Event) => {
      const ev = e as InputEvent;
      const el = ev.target as HTMLInputElement;
      if (!(el instanceof HTMLInputElement) || el.type === "tel" || el.type === "email" || el.type === "password" || el.dataset.noLimit != null) return;
      const im = el.getAttribute("inputmode");
      const numeric = el.type === "number" || im === "decimal" || im === "numeric";
      if (!numeric && el.type !== "text" && el.type !== "") return;
      if (!ev.inputType?.startsWith("insert")) return;
      const data = ev.data ?? ev.dataTransfer?.getData("text") ?? "";
      let next: string;
      try { const st = el.selectionStart ?? el.value.length, en = el.selectionEnd ?? el.value.length; next = el.value.slice(0, st) + data + el.value.slice(en); }
      catch { next = el.value + data; }
      const max = el.dataset.max ? Number(el.dataset.max) : limitForLabel(fieldText(el));
      if (!numeric && (!/^[\d.,\s-]+$/.test(next) || (!el.dataset.max && max === 10_000_000 && !/কপি|copies|qty|পরিমাণ|quantity/i.test(fieldText(el))))) return;
      if (!exceeds(next, max)) return;
      e.preventDefault();
      if (Date.now() - last < 2000) return; last = Date.now();
      toast.error(`এই ঘরে সর্বোচ্চ ${max.toLocaleString("en-IN")} পর্যন্ত লেখা যাবে`);
    };
    document.addEventListener("beforeinput", on, true);
    return () => document.removeEventListener("beforeinput", on, true);
  }, []);
  return null;
}

function MobileNav() {
  const { t, lang } = useI18n();
  const { pathname } = useLocation();
  const bn = lang === "bn";
  const items = [
    { to: "/", label: t("nav.home"), icon: Home },
    { to: "/job", label: bn ? "জব" : "Job", icon: Inbox, primary: true },
    { to: "/quotation", label: t("nav.quote"), icon: FileText },
    { to: "/quotes", label: bn ? "সেভড" : "Saved", icon: Receipt },
  ];
  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-background/95 backdrop-blur-xl">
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
        <NavLink to="/books" className={() => cn("flex flex-col items-center justify-center gap-0.5 py-2 text-[9px] font-medium transition", ["/books", "/orders", "/parties", "/notes"].some((p) => pathname.startsWith(p)) ? "text-primary" : "text-muted-foreground")}>
          <CircleDollarSign className="h-[18px] w-[18px]" />
          {bn ? "হিসাব ও নোট" : "Orders & Notes"}
        </NavLink>
        <MoreDrawer />
      </div>
      <div style={{ height: "env(safe-area-inset-bottom)" }} />
    </nav>
  );
}

function Footer() {
  const { t, lang } = useI18n();
  const biz = useBusinessInfo();
  const bn = lang === "bn";
  const links = [
    { to: "/job", label: bn ? "নতুন জব" : "New job" },
    { to: "/quotation", label: bn ? "বিল / ক্যাশ মেমো" : "Bill / cash memo" },
    { to: "/quotes", label: bn ? "সেভ করা কাজ" : "Saved work" },
    { to: "/about", label: bn ? "আমাদের সম্পর্কে" : "About us" },
    { to: "/manual", label: bn ? "লেআউট ম্যানুয়াল ও হেল্প" : "Layout Manual & Help" },
    ...(SHOW_CUSTOMERS ? [{ to: "/our-customers", label: bn ? "আমাদের কাস্টমার" : "Our customers" }] : []),
    { to: "/contact", label: bn ? "যোগাযোগ ও সহায়তা" : "Contact & help" },
    { to: "/terms-privacy", label: bn ? "শর্ত, গোপনীয়তা ও রিফান্ড নীতি" : "Terms, privacy & refund" },
  ];
  return (
    <footer className="relative mb-16 overflow-hidden border-t-4 border-accent bg-footer text-footer-foreground lg:mb-0">
      <div className="container py-12 lg:py-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border-[3px] border-footer-foreground/60 bg-background p-6 shadow-sm md:flex-row md:items-center">
          <Link to="/" className="flex items-center gap-3"><img src={pressformaLogo} alt="PressForma" className="h-14 w-14 rounded-full bg-background object-contain shadow" /><span><span className="block text-2xl font-extrabold"><span className="text-primary">Press</span><span className="text-accent">Forma</span></span><span className="block max-w-md text-sm leading-6 text-footer-foreground/80">{bn ? "প্রেসের বাস্তব অভিজ্ঞতা থেকে তৈরি—বাংলাদেশের প্রেসের হিসাব, কাটিং, কোটেশন ও কাজ গুছিয়ে রাখার সফটওয়্যার।" : "Built from real print-shop experience — software for print costing, cutting, quotations and organised work."}</span></span></Link>
          <div><p className="mb-2 text-xs font-bold uppercase tracking-widest text-footer-foreground/70">Follow us on</p><div className="flex flex-wrap items-center gap-3"><a href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="inline-flex h-11 items-center gap-2 rounded-full bg-social-facebook px-5 font-bold text-social-foreground shadow transition hover:scale-105"><FacebookIcon size={20} />Facebook</a><a href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="inline-flex h-11 items-center gap-2 rounded-full bg-social-youtube px-5 font-bold text-social-foreground shadow transition hover:scale-105"><YouTubeIcon size={20} />YouTube</a></div></div>
        </div>
        <div className="mt-10 grid gap-10 md:grid-cols-3">
          <div><h2 className="flex items-center gap-2 font-extrabold"><span className="h-5 w-1.5 rounded-full bg-accent" />{bn ? "দরকারি লিংক" : "Useful links"}</h2><nav className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-1">{links.map((link) => <Link key={link.to} to={link.to} className="flex items-center gap-2 text-sm font-medium text-footer-foreground/90 transition hover:translate-x-1 hover:text-accent"><ChevronRight className="h-4 w-4 text-accent" />{link.label}</Link>)}</nav></div>
          <div><h2 className="flex items-center gap-2 font-extrabold"><span className="h-5 w-1.5 rounded-full bg-accent" />{bn ? "যোগাযোগের তথ্য" : "Contact details"}</h2><div className="mt-4 space-y-3 text-sm font-medium leading-6 text-footer-foreground/90">{(biz.addresses ?? [biz.address]).map(a => <p key={a} className="flex items-start gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent/15"><MapPin className="h-4 w-4 text-accent" /></span><span data-no-tx>{a}</span></p>)}{(biz.emails ?? [biz.email]).map(m => <a key={m} className="flex items-center gap-3 break-all hover:text-accent" href={`mailto:${m}`}><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent/15"><Mail className="h-4 w-4 text-accent" /></span><span data-no-tx>{m}</span></a>)}{(biz.phones ?? [biz.phone]).map(ph => <a key={ph} className="flex items-center gap-3 hover:text-accent" href={`tel:${ph}`}><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent/15"><Phone className="h-4 w-4 text-accent" /></span><span data-no-tx>{ph}</span></a>)}</div></div>
          <div><h2 className="flex items-center gap-2 font-extrabold"><span className="h-5 w-1.5 rounded-full bg-accent" />{bn ? "অ্যাপ" : "App"}</h2><a href="/" className="mt-4 inline-flex items-center gap-3 rounded-xl bg-navbar px-5 py-3 text-navbar-foreground transition hover:scale-105"><Globe2 className="h-8 w-8" /><span><span className="block text-[10px] uppercase">Available on the</span><strong className="block leading-none">Browser</strong></span></a></div>
        </div>
      </div>
      <div className="bg-navbar text-navbar-foreground">
        <div className="container flex flex-col items-center justify-between gap-2 py-4 text-center text-xs md:flex-row"><p>© {new Date().getFullYear()} PressForma. {bn ? "সর্বস্বত্ব সংরক্ষিত।" : "All rights reserved."}</p><p>{t("footer.built")}</p></div>
      </div>
    </footer>
  );
}

export default function Layout() {
  const loc = useLocation();
  const tutorialPlace = placeFor(loc.pathname, loc.search);
  const p = loc.pathname.replace(/\/+$/, "");
  const info = ["/about", "/terms-privacy", "/contact"].includes(p);
  const isHome = p === "";
  const isChatPage = p === "/ai-estimator";
  const roomy = p === "/quotes" || p === "/books" || p === "/quick-tasks" || /^\/(orders|parties|notes)(\/|$)/.test(p);
  const jobModeParam = p === "/job" ? new URLSearchParams(loc.search).get("mode") : null;
  const hasInlineJobAi = p === "/job" && (jobModeParam === "single" || jobModeParam === "box");
  const askAiPlace = isChatPage
    ? null
    : p === "/manual"
    ? "manual"
    : p === "/job" && !jobModeParam
    ? "job-landing"
    : tutorialPlace && tutorialPlace !== "register" && !hasInlineJobAi
    ? tutorialPlace
    : null;
  return (
    <div className={cn(isChatPage ? "h-dvh overflow-hidden flex flex-col" : "min-h-dvh flex flex-col")}>
      <Header />
      <main
        className={cn(
          isChatPage
            ? "min-h-0 flex-1 flex flex-col overflow-hidden"
            : cn(isHome ? "flex-1 pb-0" : "min-h-[100dvh] flex-1", info && "info-dark-page", !isHome && (roomy ? "pb-[60vh] lg:pb-[70vh]" : "pb-48 lg:pb-80")),
        )}
      >
        {["/orders", "/parties", "/notes"].includes(loc.pathname.replace(/\/+$/, "")) && (
          <div className="container pt-3">
            <Link to="/books" className="inline-flex items-center gap-1.5 rounded-md border-2 border-foreground/30 bg-card px-4 py-2 text-sm font-bold"><ArrowLeft className="h-4 w-4" />ফিরে যান</Link>
          </div>
        )}
        <NoticeBanners />
        {(tutorialPlace || askAiPlace) && (
          <div className="container flex flex-wrap items-center justify-end gap-2 pt-3">
            {askAiPlace && <AskAiPageButton place={askAiPlace} />}
            {tutorialPlace && <TutorialButton key={tutorialPlace} place={tutorialPlace} />}
          </div>
        )}
        {/* Only the page restarts on a new address; header, notices and sync stay put (no repeat server calls). */}
        <Suspense key={loc.pathname} fallback={<div className="min-h-[50vh]" aria-busy="true" />}><Outlet /></Suspense>
      </main>
      <DeletePinHost />
      <GlobalAskAiHost />
      {!isChatPage && <div className={cn(loc.pathname === "/" ? "block" : "hidden lg:block")}><Footer /></div>}
      {!isChatPage && <MobileNav />}
      <NumberLimitWatch />
    </div>
  );
}
