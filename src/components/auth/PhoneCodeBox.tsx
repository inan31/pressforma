import { useEffect, useState } from "react";
import { Loader2, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { resendWait } from "@/lib/phone";

export const SMS_NOT_READY = "মোবাইলে কোড পাঠানো শীঘ্রই চালু হবে, এখন ইমেইল ব্যবহার করুন।";

/** "Send code" + 6-digit code box with a 60s resend timer. Shared by sign-up, reset and profile. */
export default function PhoneCodeBox({ phone, purpose, onVerified, onUnavailable }: { phone: string; purpose: "reset" | "verify" | "signup"; onVerified?: (code: string) => void; onUnavailable?: () => void }) {
  const [sentAt, setSentAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const wait = resendWait(sentAt, now);

  async function send() {
    if (phone.replace(/\D/g, "").length < 7) { setNote("আগে সঠিক মোবাইল নম্বর লিখুন"); return; }
    setBusy(true); setNote("");
    const { data } = await supabase.functions.invoke("phone-auth", { body: { action: "send_code", phone, purpose } });
    setBusy(false);
    if (data?.error === "sms_not_ready") { setNote(SMS_NOT_READY); onUnavailable?.(); return; }
    if (data?.error === "intl_limit") { setNote("আজ এই দেশে মোবাইল যাচাই বন্ধ আছে। রেজিস্ট্রেশন করুন, আমরা ইমেইলে যোগাযোগ করে অ্যাকাউন্ট চালু করব।"); onUnavailable?.(); return; }
    if (data?.error === "used") { setNote("এই নম্বর দিয়ে আগেই অ্যাকাউন্ট যাচাই হয়েছে"); return; }
    if (data?.error === "not_profile_phone") { setNote("আগে এই নম্বরটা প্রোফাইলে সংরক্ষণ করুন, তারপর যাচাই করুন"); return; }
    if (data?.error === "limit") { setNote("আজ অনেকবার কোড চাওয়া হয়েছে, কাল আবার চেষ্টা করুন"); return; }
    if (data?.error) { setNote("কোড পাঠানো যায়নি, একটু পরে চেষ্টা করুন"); return; }
    setSentAt(Date.now()); setNote("মোবাইলে কোড পাঠানো হয়েছে");
  }
  async function verify() {
    if (!/^\d{6}$/.test(code)) { setNote("পুরো কোডটা লিখুন"); return; }
    setBusy(true);
    const { data } = await supabase.functions.invoke("phone-auth", { body: { action: "verify_code", phone, purpose, code } });
    setBusy(false);
    if (data?.error === "sms_not_ready") { setNote(SMS_NOT_READY); return; }
    if (data?.error) { setNote("কোড মিলছে না"); return; }
    setNote("মোবাইল যাচাই হয়েছে"); onVerified?.(code);
  }

  return (
    <div className="rounded-xl border border-border bg-muted/30 p-4">
      <p className="flex items-center gap-2 text-sm font-semibold"><MessageSquare className="h-4 w-4 text-primary" />এই নম্বরে ৬ সংখ্যার কোড যাবে</p>
      <div className="mt-3 flex gap-2">
        <Input value={code} onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="কোড লিখুন" aria-label="কোড লিখুন" className="h-11 flex-1 rounded-xl bg-background text-center text-base font-bold tracking-[0.3em] placeholder:tracking-normal placeholder:font-normal" />
        <Button type="button" variant="outline" disabled={busy || wait > 0} onClick={send} className="h-11 shrink-0 rounded-xl px-4 font-semibold">
          {busy && !sentAt ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {wait > 0 ? `আবার পাঠান (${wait}s)` : sentAt ? "আবার কোড পাঠান" : "কোড পাঠান"}
        </Button>
      </div>
      {sentAt && <Button type="button" disabled={busy || code.length !== 6} onClick={verify} className="mt-2 h-11 w-full rounded-xl font-bold">কোড মিলান</Button>}
      {note && <p className="mt-2 text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}
