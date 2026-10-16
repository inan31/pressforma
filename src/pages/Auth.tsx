import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogIn, Loader2, Mail, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import pressformaLogo from "@/assets/brand-logo.png";
import { WhatsAppIcon } from "@/components/icons/SocialIcons";
import { loginDestination } from "@/lib/accessNavigation";

export default function Auth() {
  const { lang } = useI18n();
  const bn = lang !== "en";
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const fromState = (useLocation().state as { from?: string } | null)?.from;
  const dest = loginDestination(fromState);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  async function sendReset() {
    if (!email.trim()) { toast.error(bn ? "আগে উপরে ইমেইল লিখুন" : "Enter your email first"); return; }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    if (error) toast.error(bn ? "লিংক পাঠানো যায়নি; কিছুক্ষণ পরে আবার চেষ্টা করুন" : "Could not send link; try later");
    else { setForgot(true); toast.success(bn ? "ইমেইলে পাসওয়ার্ড বদলের লিংক পাঠানো হয়েছে" : "Reset link sent to your email"); }
  }

  useEffect(() => {
    if (!loading && user) navigate(dest, { replace: true });
  }, [user, loading, navigate, dest]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (error) {
      toast.error(bn ? "ইমেইল বা পাসওয়ার্ড মিলছে না" : "Email or password is wrong");
      return;
    }
    toast.success(bn ? "লগইন হয়েছে" : "Signed in");
    navigate(dest, { replace: true });
  }

  return (
    <div className={`container max-w-md py-8 sm:py-12 ${bn ? "font-bn" : ""}`}>
      <div className="rounded-lg border-2 border-border bg-surface p-5 shadow-[var(--shadow-card)] sm:p-7">
        <div className="mb-5 flex items-center gap-2.5">
          <img src={pressformaLogo} alt="PressForma" className="h-12 w-12 shrink-0 rounded-full object-contain" />
          <div>
            <h1 className="font-display text-lg font-bold leading-none">
              {bn ? "লগইন" : "Sign in"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {bn ? "আপনার হিসাবগুলো আপনার একাউন্টে জমা থাকবে" : "Your quotes stay in your account"}
            </p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-muted-foreground">
              {bn ? "ইমেইল" : "Email"}
            </span>
            <input
              type="email" required autoComplete="email" value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-border bg-background h-12 px-3 py-2 text-base outline-none focus:border-primary"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-muted-foreground">
              {bn ? "পাসওয়ার্ড" : "Password"}
            </span>
            <input
              type="password" required autoComplete="current-password" value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border border-border bg-background h-12 px-3 py-2 text-base outline-none focus:border-primary"
            />
          </label>
          <Button
            type="submit" disabled={busy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
            {bn ? "লগইন করুন" : "Sign in"}
          </Button>
          <button type="button" disabled={busy} onClick={sendReset} className="w-full text-center text-sm font-semibold text-primary underline-offset-4 hover:underline">
            {bn ? "পাসওয়ার্ড ভুলে গেছেন? ইমেইলে লিংক নিন" : "Forgot password? Get a link by email"}
          </button>
          {forgot && <p className="text-center text-sm text-muted-foreground">{bn ? "ইমেইল (Spam ফোল্ডারও) দেখুন, লিংকে চাপ দিয়ে নতুন পাসওয়ার্ড দিন।" : "Check your email (and Spam), open the link and set a new password."}</p>}
        </form>
        <div className="mt-6 space-y-3 border-t-2 border-border pt-5">
          <h2 className="text-base font-bold">{bn ? "সাবস্ক্রিপশন ও সহায়তা" : "Subscription & support"}</h2>
          <p className="text-sm leading-7 text-muted-foreground">{bn ? "পাসওয়ার্ড ভুলে গেলে বা সাবস্ক্রিপশন নিতে WhatsApp অথবা ইমেইলে যোগাযোগ করুন।" : "Forgot your password or need a subscription? Contact us on WhatsApp or by email."}</p>
          <Button asChild className="h-auto min-h-14 w-full justify-start gap-3 whitespace-normal bg-whatsapp px-3 py-3 text-social-foreground hover:bg-whatsapp/90"><a href="https://wa.me/8801850880083?text=PressForma%20subscription%20or%20password%20help" target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={26} className="shrink-0" /><span className="min-w-0 text-left"><span className="block text-sm font-semibold">WhatsApp</span><span className="block text-base">+8801850880083</span></span></a></Button>
          <Button asChild variant="outline" className="h-auto min-h-14 w-full justify-start gap-3 whitespace-normal border-2 px-3 py-3"><a href="mailto:pressforma.online@gmail.com"><Mail className="h-6 w-6 shrink-0 text-primary" /><span className="min-w-0 text-left"><span className="block text-sm text-muted-foreground">{bn ? "ইমেইল" : "Email"}</span><span className="block break-all text-sm font-semibold">pressforma.online@gmail.com</span></span></a></Button>
        </div>
      </div>
      <Button asChild variant="link" className="mt-4"><Link to="/"><ArrowLeft className="h-4 w-4" />{bn ? 'হোমে ফিরুন' : 'Back to home'}</Link></Button>
    </div>
  );
}
