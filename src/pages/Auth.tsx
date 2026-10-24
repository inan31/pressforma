import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogIn, Loader2, Mail, Eye, EyeOff, ArrowRight, Globe2, MapPin, CheckCircle2, Lock } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import { WhatsAppIcon } from "@/components/icons/SocialIcons";
import { loginDestination } from "@/lib/accessNavigation";
import AuthShell from "@/components/auth/AuthShell";
import { cn } from "@/lib/utils";

export default function Auth() {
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
  const [region, setRegion] = useState<"bd" | "intl">("bd");

  useEffect(() => { if (!loading && user) navigate(dest, { replace: true }); }, [user, loading, navigate, dest]);

  async function sendReset() {
    if (!email.trim()) { setError(bn ? "আগে ইমেইল লিখুন, তারপর লিংক নিন" : "Enter your email first"); return; }
    setBusy(true); setError("");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    if (error) setError(bn ? "লিংক পাঠানো যায়নি; কিছুক্ষণ পরে আবার চেষ্টা করুন" : "Could not send link; try later");
    else { setForgot(true); toast.success(bn ? "ইমেইলে পাসওয়ার্ড বদলের লিংক পাঠানো হয়েছে" : "Reset link sent to your email"); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) { setError(/confirm/i.test(error.message) ? (bn ? "ইমেইল এখনো নিশ্চিত হয়নি — ইমেইলের লিংকে চাপ দিন" : "Please confirm your email first") : (bn ? "ইমেইল বা পাসওয়ার্ড মিলছে না" : "Email or password is wrong")); return; }
    toast.success(bn ? "লগইন হয়েছে" : "Signed in");
    navigate(dest, { replace: true });
  }

  return (
    <AuthShell right={<div className="flex items-center gap-1.5"><Button type="button" variant="outline" size="sm" className="rounded-full font-bold" onClick={() => setLang(bn ? "en" : "bn")} aria-label="Change language">{bn ? "English" : "বাংলা"}</Button><Button asChild variant="ghost" size="sm" className="rounded-full"><Link to="/plans"><Globe2 className="h-4 w-4" />Plans</Link></Button></div>}>
      <div className={cn("grid items-start gap-8 lg:grid-cols-[1fr_440px] lg:gap-14", bn && "font-bn")}>
        <section className="order-2 lg:order-1 lg:pt-6">
          <p className="text-sm font-semibold text-primary">{bn ? "PressForma-তে স্বাগতম" : "Welcome to PressForma"}</p>
          <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight md:text-4xl">{bn ? "প্রেসের সব হিসাব, এক অ্যাকাউন্টে" : "Every print estimate, in one account"}</h1>
          <p className="mt-3 max-w-lg text-muted-foreground">{bn ? "আপনার জব, বিল, নোট ও অর্ডার নিরাপদে জমা থাকে — মোবাইল বা কম্পিউটার, যেখান থেকেই লগইন করুন।" : "Your jobs, bills, notes and orders stay safe — sign in from phone or computer."}</p>

          <div className="mt-8">
            <p className="text-sm font-bold">{bn ? "নতুন অ্যাকাউন্ট চান? আপনি কোথা থেকে?" : "New here? Where are you from?"}</p>
            <div role="tablist" className="mt-3 grid grid-cols-2 gap-2 rounded-2xl border border-border bg-surface p-1.5">
              {([["bd", bn ? "বাংলাদেশ" : "Bangladesh"], ["intl", "Outside Bangladesh"]] as const).map(([k, l]) => (
                <button key={k} role="tab" aria-selected={region === k} onClick={() => setRegion(k)} className={cn("flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition", region === k ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:bg-muted")}>
                  {k === "bd" ? <MapPin className="h-4 w-4" /> : <Globe2 className="h-4 w-4" />}{l}
                </button>
              ))}
            </div>
            {region === "bd" ? (
              <div className="mt-3 rounded-2xl border border-border bg-surface p-5">
                <h2 className="font-bold">{bn ? "বাংলাদেশের গ্রাহকদের জন্য" : "For customers in Bangladesh"}</h2>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{bn ? "সাবস্ক্রিপশন নিতে বা পাসওয়ার্ডে সমস্যা হলে WhatsApp অথবা ইমেইলে যোগাযোগ করুন। সাবস্ক্রিপশন সম্পন্ন হলে আপনার অ্যাকাউন্ট চালু হবে।" : "For a subscription or password help, contact us on WhatsApp or email. Your account is activated once your subscription is complete."}</p>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <Button asChild className="h-auto justify-start gap-3 rounded-xl bg-whatsapp py-3 text-social-foreground hover:bg-whatsapp/90"><a href="https://wa.me/8801850880083?text=PressForma%20subscription%20or%20password%20help" target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={22} className="shrink-0" /><span className="text-left"><span className="block text-xs opacity-90">WhatsApp</span><span className="block text-sm font-semibold">+8801850880083</span></span></a></Button>
                  <Button asChild variant="outline" className="h-auto justify-start gap-3 rounded-xl py-3"><a href="mailto:pressforma.online@gmail.com"><Mail className="h-5 w-5 shrink-0 text-primary" /><span className="min-w-0 text-left"><span className="block text-xs text-muted-foreground">{bn ? "ইমেইল" : "Email"}</span><span className="block truncate text-sm font-semibold">pressforma.online@gmail.com</span></span></a></Button>
                </div>
              </div>
            ) : (
              <div className="mt-3 rounded-2xl border border-primary/30 bg-surface p-5" lang="en">
                <h2 className="font-bold">For customers outside Bangladesh</h2>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">Choose a plan, create your account and complete payment online. Your account is activated as soon as payment is confirmed.</p>
                <ol className="mt-4 grid gap-2 text-sm sm:grid-cols-3">{["Choose a plan", "Register", "Pay & start"].map((s, i) => <li key={s} className="flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2"><span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{i + 1}</span>{s}</li>)}</ol>
                <Button asChild className="mt-4 w-full rounded-xl sm:w-auto"><Link to="/plans">See plans & pricing<ArrowRight className="h-4 w-4" /></Link></Button>
              </div>
            )}
          </div>
          <ul className="mt-8 hidden gap-2 text-sm text-muted-foreground sm:grid">{(bn ? ["সব হিসাব আপনার অ্যাকাউন্টে নিরাপদ", "যেকোনো ডিভাইস থেকে লগইন", "PDF বিল ও কোটেশন এক চাপে"] : ["Your work stays private in your account", "Sign in from any device", "PDF bills and quotations in one tap"]).map(t => <li key={t} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" />{t}</li>)}</ul>
        </section>

        <section className="order-1 rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8 lg:order-2">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary"><Lock className="h-6 w-6" /></span>
          <h2 className="mt-4 text-2xl font-extrabold tracking-tight">{bn ? "লগইন করুন" : "Sign in"}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{bn ? "আপনার ইমেইল ও পাসওয়ার্ড দিন" : "Use your email and password"}</p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">{bn ? "ইমেইল" : "Email"}</span>
              <Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="h-12 rounded-xl text-base" />
            </label>
            <label className="block"><span className="mb-1.5 flex items-center justify-between text-sm font-semibold">{bn ? "পাসওয়ার্ড" : "Password"}<button type="button" disabled={busy} onClick={sendReset} className="text-xs font-semibold text-primary hover:underline">{bn ? "ভুলে গেছেন?" : "Forgot?"}</button></span>
              <span className="relative block">
                <Input type={show ? "text" : "password"} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 rounded-xl pr-12 text-base" />
                <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted-foreground hover:text-foreground">{show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
              </span>
            </label>
            {error && <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">{error}</p>}
            {forgot && <p className="rounded-xl bg-primary/10 px-3 py-2 text-sm text-primary">{bn ? "ইমেইল (Spam ফোল্ডারও) দেখুন, লিংকে চাপ দিয়ে নতুন পাসওয়ার্ড দিন।" : "Check your email (and Spam), open the link and set a new password."}</p>}
            <Button type="submit" disabled={busy} className="h-12 w-full rounded-xl text-base font-bold">
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <LogIn className="h-5 w-5" />}{bn ? "লগইন" : "Sign in"}
            </Button>
          </form>
          <p className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">Outside Bangladesh? <Link to="/register" className="font-semibold text-primary hover:underline">Create an account</Link></p>
          <p className="mt-2 text-center text-xs text-muted-foreground"><Link to="/" className="hover:underline">{bn ? "← হোমে ফিরুন" : "← Back to home"}</Link></p>
        </section>
      </div>
    </AuthShell>
  );
}
