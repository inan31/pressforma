import { useEffect, useState } from "react";
import { Loader2, RotateCw } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

const WAIT = 60;

/** "Didn't get the email? Resend" with a 60-second cooldown between presses. */
export default function ResendEmailButton({ email, kind, en, strong }: { email: string; kind: "signup" | "recovery"; en: boolean; strong?: boolean }) {
  const [left, setLeft] = useState(WAIT);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);

  async function send() {
    if (!email.trim()) { toast.error(en ? "Enter your email first" : "আগে ইমেইল লিখুন"); return; }
    setBusy(true);
    const origin = window.location.origin;
    const { error } = kind === "signup"
      ? await supabase.auth.resend({ type: "signup", email: email.trim(), options: { emailRedirectTo: `${origin}/verified` } })
      : await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${origin}/reset-password` });
    setBusy(false); setLeft(WAIT);
    if (error) toast.error(/rate|seconds|429/i.test(error.message) ? (en ? "Too many requests — please wait a little and try again" : "অনেকবার চাওয়া হয়েছে — একটু পরে আবার চেষ্টা করুন") : (en ? "Could not send the email; try again later" : "মেইল পাঠানো যায়নি; পরে আবার চেষ্টা করুন"));
    else toast.success(en ? "Email sent again. Check Inbox and Spam." : "মেইল আবার পাঠানো হয়েছে। Inbox আর Spam দেখুন।");
  }

  return (
    <div className={strong ? "mt-2" : "mt-4 text-center"}>
      <p className={strong ? "text-sm text-foreground" : "text-sm text-muted-foreground"}>{en ? "Didn't get the email? Check Spam / Promotions too." : "মেইল পাননি? Spam / Promotions ফোল্ডারও দেখুন।"}</p>
      <Button type="button" variant="outline" disabled={busy || left > 0} onClick={send} className={strong ? "mt-3 h-11 rounded-xl border-2 border-primary px-6 font-bold text-primary disabled:opacity-80" : "mt-2 h-11 rounded-xl border-2 font-bold"}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCw className="h-4 w-4" />}
        {left > 0 ? (en ? `Resend email (${left}s)` : `আবার পাঠান (${left} সেকেন্ড)`) : (en ? "Resend email" : "মেইল আবার পাঠান")}
      </Button>
    </div>
  );
}
