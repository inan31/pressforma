import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogIn, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/lib/i18n";

export default function Auth() {
  const { lang } = useI18n();
  const bn = lang !== "en";
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate("/job", { replace: true });
  }, [user, loading, navigate]);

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
    navigate("/job", { replace: true });
  }

  return (
    <div className={`container max-w-sm py-14 ${bn ? "font-bn" : ""}`}>
      <div className="rounded-2xl border border-border bg-surface/60 p-6">
        <div className="mb-5 flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary">
            <LogIn className="h-4 w-4" />
          </span>
          <div>
            <h1 className="font-display text-lg font-bold leading-none">
              {bn ? "লগইন" : "Sign in"}
            </h1>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {bn ? "আপনার হিসাবগুলো আপনার একাউন্টে জমা থাকবে" : "Your quotes stay in your account"}
            </p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-muted-foreground">
              {bn ? "ইমেইল" : "Email"}
            </span>
            <input
              type="email" required autoComplete="email" value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-muted-foreground">
              {bn ? "পাসওয়ার্ড" : "Password"}
            </span>
            <input
              type="password" required autoComplete="current-password" value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <button
            type="submit" disabled={busy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
            {bn ? "লগইন করুন" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
