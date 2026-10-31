import { usePlansGuide, trialLabel } from "@/lib/plansGuide";
import { markManualLang } from "@/lib/accountLang";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogIn, Loader2, Mail, Eye, EyeOff, ArrowRight, ArrowLeft, Globe2, MapPin, CheckCircle2, Lock, Smartphone , X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import { loginDestination } from "@/lib/accessNavigation";
import pressformaLogo from "@/assets/brand-logo.png";
import { cn } from "@/lib/utils";
import ContactDialog from "@/components/auth/ContactDialog";
import ResendEmailButton from "@/components/auth/ResendEmailButton";
import PhoneCodeBox, { SMS_NOT_READY } from "@/components/auth/PhoneCodeBox";
import { COUNTRIES } from "@/lib/countries";
import { lockLeft, recordFail, clearFails, fmtWait } from "@/lib/attemptGuard";

const DIALS = [...new Set(COUNTRIES.map(c => c.dial))].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));

export default function Auth() {
  const { rules: trialRules } = usePlansGuide();
  const { lang, setLang } = useI18n();
  const bn = lang !== "en";
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const fromState = (useLocation().state as { from?: string } | null)?.from;
  const dest = loginDestination(fromState);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"email" | "phone">("email");
  const [dial, setDial] = useState("+880");
  const [phone, setPhone] = useState("");
  const [phoneForgot, setPhoneForgot] = useState(false);
  const [resetBy, setResetBy] = useState<"email" | "phone">("email");
  const [phoneCode, setPhoneCode] = useState("");
  const [newPass, setNewPass] = useState("");
  const [bdOpen, setBdOpen] = useState(() => new URLSearchParams(window.location.search).get("contact") === "1");

  useEffect(() => { if (!loading && user) navigate(dest, { replace: true }); }, [user, loading, navigate, dest]);

  const [unconfirmed, setUnconfirmed] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick(n => n + 1), 1000); return () => clearInterval(t); }, []);
  const loginLock = lockLeft("login");
  const resetLock = lockLeft("reset");
  const waitMsg = (ms: number) => bn ? `অনেকবার চেষ্টা হয়েছে। ${fmtWait(ms)} মিনিট পরে আবার চেষ্টা করুন।` : `Too many attempts. Try again in ${fmtWait(ms)}.`;

  async function sendReset() {
    if (!email.trim()) { setError(bn ? "আগে ইমেইল লিখুন, তারপর লিংক নিন" : "Enter your email first"); return; }
    if (resetLock) { setError(waitMsg(resetLock)); return; }
    recordFail("reset");
    setBusy(true); setError("");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    if (error) setError(bn ? "লিংক পাঠানো যায়নি; কিছুক্ষণ পরে আবার চেষ্টা করুন" : "Could not send link; try later");
    else { setForgot(true); toast.success(bn ? "ইমেইলে পাসওয়ার্ড বদলের লিংক পাঠানো হয়েছে" : "Reset link sent to your email"); }
  }

  async function phoneLogin() {
    const { data, error: fe } = await supabase.functions.invoke("phone-auth", { body: { action: "login", phone: `${dial}${phone}`, password } });
    setBusy(false);
    if (fe || data?.error === "server") { setError(bn ? "এখন লগইন করা যাচ্ছে না, একটু পরে চেষ্টা করুন" : "Cannot sign in right now, try later"); return; }
    if (data?.error === "unconfirmed") { setError(bn ? "ইমেইল এখনো নিশ্চিত হয়নি — ইমেইলের লিংকে চাপ দিন" : "Please confirm your email first"); return; }
    if (!data?.session) { const locked = recordFail("login"); setError(locked ? waitMsg(locked) : (bn ? "মোবাইল নম্বর বা পাসওয়ার্ড মিলছে না" : "Mobile number or password is wrong")); return; }
    const { error } = await supabase.auth.setSession(data.session);
    if (error) { setError(bn ? "লগইন হয়নি, আবার চেষ্টা করুন" : "Sign-in failed, try again"); return; }
    clearFails("login"); toast.success(bn ? "লগইন হয়েছে" : "Signed in"); navigate(dest, { replace: true });
  }

  async function phoneReset() {
    if (newPass.length < 8) { setError(bn ? "নতুন পাসওয়ার্ড আরও লম্বা দিন" : "New password must be at least 8 characters"); return; }
    setBusy(true); setError("");
    const { data } = await supabase.functions.invoke("phone-auth", { body: { action: "reset_password", phone: `${dial}${phone}`, code: phoneCode, password: newPass } });
    setBusy(false);
    if (data?.error === "sms_not_ready") { setError(SMS_NOT_READY); return; }
    if (data?.error) { setError(bn ? "পাসওয়ার্ড বদলানো যায়নি" : "Could not change the password"); return; }
    toast.success(bn ? "পাসওয়ার্ড বদলানো হয়েছে, এখন লগইন করুন" : "Password changed, sign in now"); setPhoneForgot(false); setPhoneCode("");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loginLock) { setError(waitMsg(loginLock)); return; }
    setBusy(true); setError(""); setUnconfirmed(false);
    if (mode === "phone") { await phoneLogin(); return; }
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) {
      if (/confirm/i.test(error.message)) { setUnconfirmed(true); setError(bn ? "ইমেইল এখনো নিশ্চিত হয়নি — ইমেইলের লিংকে চাপ দিন" : "Please confirm your email first"); return; }
      const locked = recordFail("login");
      setError(locked ? waitMsg(locked) : (bn ? "ইমেইল বা পাসওয়ার্ড মিলছে না" : "Email or password is wrong")); return;
    }
    clearFails("login");
    toast.success(bn ? "লগইন হয়েছে" : "Signed in");
    // Let the browser offer to save this login so the email is suggested next time.
    try { const PC = (window as unknown as { PasswordCredential?: new (d: { id: string; password: string; name?: string }) => Credential }).PasswordCredential;
      if (PC && navigator.credentials?.store) await navigator.credentials.store(new PC({ id: email.trim(), password, name: email.trim() })); } catch { /* not supported */ }
    navigate(dest, { replace: true });
  }

  return (
    <div className={cn("grid min-h-dvh bg-surface text-foreground lg:grid-cols-[1fr_1fr]", bn && "font-bn")}>
      <div className="flex flex-col px-5 py-6 sm:px-10 lg:px-16">
        <header className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-border bg-background px-3 py-2 shadow-sm">
          <button type="button" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))} className="inline-flex items-center gap-1.5 rounded-full border-2 border-border px-3 py-1.5 text-sm font-bold hover:border-navbar hover:text-navbar"><ArrowLeft className="h-4 w-4" />{bn ? "ফিরে যান" : "Back"}</button>
          <Link to="/" className="flex min-w-0 shrink-0 items-center gap-2"><img src={pressformaLogo} alt="PressForma" className="h-9 w-9 shrink-0 rounded-xl object-contain" /><span className="whitespace-nowrap text-lg font-extrabold tracking-tight sm:text-xl">Press<span className="text-navbar">Forma</span></span></Link>
          <Button type="button" variant="outline" size="sm" className="shrink-0 rounded-full border-2 font-bold" onClick={() => { markManualLang(); setLang(bn ? "en" : "bn"); }} aria-label="Change language"><Globe2 className="h-4 w-4" />{bn ? "English" : "বাংলা"}</Button>
        </header>
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">{bn ? "আবার স্বাগতম!" : "Welcome back!"}</h1>
          <p className="mt-2 text-base text-muted-foreground">{bn ? "আপনার জব, বিল, নোট ও অর্ডার দেখতে লগইন করুন।" : "Sign in to open your jobs, bills, notes and orders."}</p>
          <div role="tablist" className="mt-8 grid grid-cols-2 gap-1 rounded-xl border-2 border-border bg-background p-1">
            {(["email", "phone"] as const).map(m => <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(""); setForgot(false); setPhoneForgot(false); }} className={cn("flex h-10 items-center justify-center gap-2 rounded-lg text-sm font-bold", mode === m ? "bg-navbar text-navbar-foreground" : "text-muted-foreground hover:text-foreground")}>{m === "email" ? <Mail className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}{m === "email" ? (bn ? "ইমেইল" : "Email") : (bn ? "মোবাইল নম্বর" : "Mobile number")}</button>)}
          </div>
          <form onSubmit={submit} method="post" action="/signin" className="mt-5 space-y-5">
            {mode === "email" ? <label className="block"><span className="mb-1.5 block text-sm font-bold">{bn ? "ইমেইল" : "Email"}</span>
              <span className="relative block"><Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" /><Input id="email" name="email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={bn ? "আপনার ইমেইল লিখুন" : "Enter your email"} className="h-12 rounded-xl border-2 pl-12 text-base focus-visible:border-navbar focus-visible:ring-navbar/30" /></span>
            </label> : <label className="block"><span className="mb-1.5 block text-sm font-bold">{bn ? "মোবাইল নম্বর" : "Mobile number"}</span>
              <span className="flex gap-2">
                <select value={dial} onChange={e => setDial(e.target.value)} aria-label={bn ? "দেশের কোড" : "Country code"} className="h-12 w-28 shrink-0 rounded-xl border-2 border-input bg-muted px-2 text-sm font-bold" data-no-tx>{DIALS.map(d => <option key={d} value={d}>{d}</option>)}</select>
                <Input type="tel" inputMode="numeric" required autoComplete="tel-national" value={phone} onChange={e => setPhone(e.target.value.replace(/[^0-9 ]/g, "").slice(0, 20))} placeholder={bn ? "যেমন 01850 880083" : "e.g. 01850 880083"} className="h-12 rounded-xl border-2 text-base focus-visible:border-navbar focus-visible:ring-navbar/30" />
              </span>
            </label>}
            <label className="block"><span className="mb-1.5 block text-sm font-bold">{bn ? "পাসওয়ার্ড" : "Password"}</span>
              <span className="relative block">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <Input type={show ? "text" : "password"} id="password" name="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={bn ? "পাসওয়ার্ড লিখুন" : "Enter your password"} className="h-12 rounded-xl border-2 pl-12 pr-12 text-base focus-visible:border-navbar focus-visible:ring-navbar/30" />
                <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted-foreground hover:text-foreground">{show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
              </span>
              <span className="mt-2 flex justify-end"><button type="button" disabled={busy} onClick={() => { setPhoneForgot(!phoneForgot); setResetBy("email"); setError(""); }} className="text-sm font-bold text-navbar hover:underline">{bn ? "পাসওয়ার্ড ভুলে গেছেন?" : "Forgot password?"}</button></span>
            </label>
            {phoneForgot && <div className="space-y-4 rounded-2xl border-2 border-navbar/30 bg-background p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="text-base font-extrabold">{bn ? "পাসওয়ার্ড ফিরে পান" : "Recover your password"}</p>
                <button type="button" onClick={() => setPhoneForgot(false)} aria-label={bn ? "বন্ধ" : "Close"} className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"><X className="h-4 w-4" /></button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(["email", "phone"] as const).map(m => <button key={m} type="button" aria-pressed={resetBy === m} onClick={() => { setResetBy(m); setError(""); }} className={cn("flex flex-col items-center gap-1 rounded-xl border-2 px-2 py-3 text-sm font-bold", resetBy === m ? "border-navbar bg-navbar/10 text-navbar" : "border-border text-muted-foreground hover:text-foreground")}>{m === "email" ? <Mail className="h-5 w-5" /> : <Smartphone className="h-5 w-5" />}{m === "email" ? (bn ? "ইমেইলে লিংক নিন" : "Get a link by email") : (bn ? "মোবাইলে কোড নিন" : "Get a code on mobile")}</button>)}
              </div>
              {resetBy === "email" ? <div className="space-y-3">
                <Input type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} placeholder={bn ? "আপনার ইমেইল লিখুন" : "Enter your email"} className="h-12 rounded-xl border-2 text-base" />
                <Button type="button" disabled={busy} onClick={sendReset} className="h-12 w-full rounded-xl text-base font-bold">{busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Mail className="h-5 w-5" />}{bn ? "রিসেট লিংক পাঠান" : "Send reset link"}</Button>
                {forgot && <p className="rounded-xl bg-navbar/10 px-3 py-2 text-sm text-navbar">{bn ? "ইমেইল (Spam ফোল্ডারও) দেখুন, লিংকে চাপ দিয়ে নতুন পাসওয়ার্ড দিন।" : "Check your email (and Spam), open the link and set a new password."}</p>}
                {forgot && <ResendEmailButton email={email} kind="recovery" en={!bn} />}
              </div> : <div className="space-y-3">
                <span className="flex gap-2">
                  <select value={dial} onChange={e => setDial(e.target.value)} aria-label={bn ? "দেশের কোড" : "Country code"} className="h-12 w-28 shrink-0 rounded-xl border-2 border-input bg-muted px-2 text-sm font-bold" data-no-tx>{DIALS.map(d => <option key={d} value={d}>{d}</option>)}</select>
                  <Input type="tel" inputMode="numeric" value={phone} onChange={e => setPhone(e.target.value.replace(/[^0-9 ]/g, "").slice(0, 20))} placeholder={bn ? "যেমন 01850 880083" : "e.g. 01850 880083"} className="h-12 rounded-xl border-2 text-base" />
                </span>
                <PhoneCodeBox phone={`${dial}${phone}`} purpose="reset" onVerified={setPhoneCode} />
                {phoneCode && <div className="space-y-2"><Input type="password" autoComplete="new-password" value={newPass} onChange={e => setNewPass(e.target.value)} placeholder={bn ? "নতুন পাসওয়ার্ড" : "New password"} className="h-12 rounded-xl border-2" /><Button type="button" disabled={busy} onClick={phoneReset} className="h-12 w-full rounded-xl font-bold">{bn ? "সংরক্ষণ" : "Save"}</Button></div>}
              </div>}
              {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive">{error}</p>}
            </div>}
            {error && !phoneForgot && <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">{error}</p>}
            {unconfirmed && <ResendEmailButton email={email} kind="signup" en={!bn} />}
            <Button type="submit" disabled={busy || loginLock > 0} className="h-12 w-full rounded-xl bg-none bg-navbar text-base font-bold text-navbar-foreground hover:bg-navbar/90">
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <LogIn className="h-5 w-5" />}{bn ? "লগইন করুন" : "Sign in"}
            </Button>
          </form>

          <div className="my-7 flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-muted-foreground"><span className="h-px flex-1 bg-border" />{bn ? "নতুন অ্যাকাউন্ট খুলতে চান?" : "New to PressForma?"}<span className="h-px flex-1 bg-border" /></div>

          <div className="grid gap-3 sm:grid-cols-2">
            {([["bd", MapPin, "navbar"], ["intl", Globe2, "accent"]] as const).map(([r, Icon, c]) => { const isBd = r === "bd"; return (
              <div key={r} lang={isBd ? undefined : "en"} className={cn("rounded-2xl border-2 p-4", isBd ? "border-navbar/40" : "border-accent/40")}>
                <span className="flex items-center gap-2"><Icon className={cn("h-6 w-6", isBd ? "text-navbar" : "text-accent")} /><span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", isBd ? "bg-navbar/10 text-navbar" : "bg-accent/10 text-accent")}>{isBd ? (bn ? "বাংলাদেশ" : "Bangladesh") : "International"}</span></span>
                <strong className="mt-2 block text-base">{isBd ? (bn ? "বাংলাদেশ থেকে" : "From Bangladesh") : "Outside Bangladesh"}</strong>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">{isBd ? (bn ? "বাংলাদেশে থাকলে এখানে অ্যাকাউন্ট খুলুন। সাবস্ক্রিপশন সম্পন্ন হলে অ্যাকাউন্ট চালু হবে।" : "In Bangladesh? Open your account here. It activates once your subscription is complete.") : "Outside Bangladesh? Create your account here. It activates once your subscription is complete."}</p>
                <Button asChild className={cn("mt-3 h-10 w-full rounded-xl bg-none font-bold", isBd ? "bg-navbar text-navbar-foreground hover:bg-navbar/90" : "bg-accent text-accent-foreground hover:bg-accent/90")}><Link to={`/register?region=${r}`}>{isBd ? (bn ? "রেজিস্ট্রেশন করুন" : "Register") : "Register"}<ArrowRight className="h-4 w-4" /></Link></Button>
                <button type="button" onClick={() => setBdOpen(true)} className={cn("mt-2 w-full rounded-xl border-2 border-border py-2 text-sm font-bold", c === "navbar" ? "hover:border-navbar" : "hover:border-accent")}>{isBd ? (bn ? "যোগাযোগের তথ্য দেখুন" : "Contact details") : "Contact us"}</button>
              </div>); })}
          </div>
          <Link to={bn ? "/plans?region=bd" : "/plans"} className="mt-4 flex items-center justify-center gap-2 rounded-xl border-2 border-accent bg-accent/10 py-3 text-base font-extrabold text-accent hover:bg-accent/20"><span className="text-center leading-tight">{bn ? "প্ল্যান, দাম ও রেজিস্ট্রেশনের নিয়ম" : "Plans, pricing & how to register"}<span className="block text-xs font-bold text-foreground/80" data-no-tx>{bn ? `প্রথম ${trialLabel(trialRules, "bd", true)} দিন বিনামূল্যে ট্রায়াল` : `First ${trialLabel(trialRules, "intl", false)} days free trial`}</span></span><ArrowRight className="h-4 w-4 shrink-0" /></Link>
          <ContactDialog open={bdOpen} onOpenChange={setBdOpen} bn={bn} />
        </main>
      </div>

      <aside className="auth-art relative hidden overflow-hidden text-info-foreground lg:flex lg:flex-col lg:justify-between lg:p-14">
        <div className="flex items-center gap-2 text-sm font-bold text-info-muted"><MapPin className="h-4 w-4 text-accent" />{bn ? "বাংলাদেশের প্রেসের জন্য তৈরি" : "Built for print shops"}</div>
        <div>
          <h2 className="max-w-md text-4xl font-extrabold leading-tight xl:text-5xl">{bn ? "প্রেসের সব হিসাব, এক জায়গায়" : "Every print estimate, in one place"}</h2>
          <p className="mt-5 max-w-md text-lg leading-8 text-info-muted">{bn ? "কাগজ, প্লেট, ছাপা, কাটিং থেকে কোটেশন PDF — মিনিটে নির্ভুল হিসাব।" : "Paper, plates, printing, cutting and quotation PDFs — accurate in minutes."}</p>
          <ul className="mt-8 space-y-4">{(bn ? ["আপনার সব কাজ নিজের অ্যাকাউন্টে নিরাপদ", "মোবাইল বা কম্পিউটার — যেকোনো জায়গা থেকে", "এক চাপে বিল ও কোটেশন PDF"] : ["Your work stays private in your account", "Phone or computer — work from anywhere", "Bills and quotation PDFs in one tap"]).map(t => <li key={t} className="flex items-center gap-3 text-base font-semibold"><span className="grid h-8 w-8 place-items-center rounded-full bg-accent text-accent-foreground"><CheckCircle2 className="h-5 w-5" /></span>{t}</li>)}</ul>
        </div>
        <div className="grid grid-cols-3 gap-3 border-t-2 border-info-foreground/20 pt-6 text-center">{[["11+", bn ? "কাজের ধরন" : "Work types"], ["PDF", bn ? "কোটেশন" : "Quotations"], ["24/7", bn ? "যেকোনো সময়" : "Anytime"]].map(([a, b]) => <div key={b}><p className="text-2xl font-extrabold text-accent">{a}</p><p className="text-sm text-info-muted">{b}</p></div>)}</div>
      </aside>
    </div>
  );
}
