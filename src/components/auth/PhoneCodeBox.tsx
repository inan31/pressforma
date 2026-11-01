import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, MessageSquare, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { resendWait } from "@/lib/phone";

export const SMS_NOT_READY = "মোবাইলে কোড পাঠানো শীঘ্রই চালু হবে, এখন ইমেইল ব্যবহার করুন।";

/** Bold, clearly separated mobile check: step 1 send, step 2 type + check, resend below. Shared by sign-up, reset and profile. */
export default function PhoneCodeBox({ phone, purpose, onVerified, onUnavailable }: { phone: string; purpose: "reset" | "verify" | "signup"; onVerified?: (code: string) => void; onUnavailable?: () => void }) {
  const [sentAt, setSentAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [ok, setOk] = useState(true);
  const [done, setDone] = useState(false);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const wait = resendWait(sentAt, now);
  const [reason, setReason] = useState("");
  const pd = phone.replace(/\D/g, ""), intl = !(pd.startsWith("880") || /^01\d{9}$/.test(pd));
  const [waOn, setWaOn] = useState(false);
  const [callOn, setCallOn] = useState(false);
  useEffect(() => { void supabase.functions.invoke("phone-auth", { body: { action: "channels" } }).then(({ data }) => { setWaOn(!!data?.whatsapp); setCallOn(!!data?.call); }); }, []);
  const showWa = intl && waOn;
  const showCall = intl && callOn;
  const [last, setLast] = useState<"sms" | "whatsapp" | "call">("sms");
  const fail = (m: string, r = "") => { setOk(false); setNote(m); setReason(r); };

  async function send(channel: "sms" | "whatsapp" | "call" = "sms") {
    if (phone.replace(/\D/g, "").length < 7) { fail("আগে সঠিক মোবাইল নম্বর লিখুন"); return; }
    setBusy(true); setNote(""); setReason(""); setLast(channel);
    const { data } = await supabase.functions.invoke("phone-auth", { body: { action: "send_code", phone, purpose, channel } });
    setBusy(false);
    if (data?.error === "sms_not_ready") { fail(SMS_NOT_READY); onUnavailable?.(); return; }
    if (data?.error === "intl_limit") { fail("আজ এই দেশে মোবাইল যাচাই বন্ধ আছে। রেজিস্ট্রেশন করুন, আমরা ইমেইলে যোগাযোগ করে অ্যাকাউন্ট চালু করব।"); onUnavailable?.(); return; }
    if (data?.error === "used") { fail("এই নম্বর দিয়ে আগেই অ্যাকাউন্ট যাচাই হয়েছে"); return; }
    if (data?.error === "not_profile_phone") { fail("আগে এই নম্বরটা প্রোফাইলে সংরক্ষণ করুন, তারপর যাচাই করুন"); return; }
    if (data?.error === "limit") { fail("আজ অনেকবার কোড চাওয়া হয়েছে, কাল আবার চেষ্টা করুন"); return; }
    if (data?.error === "send_failed_intl") { fail("এই দেশের নম্বরে এখন SMS যাচ্ছে না। আমাদের WhatsApp-এ যোগাযোগ করুন, আমরা কোড দেব; সেটা নিচের ঘরে লিখে মিলান।", data?.reason ? String(data.reason) : ""); return; }
    if (data?.error === "wa_failed" || data?.error === "wa_not_ready") { fail("WhatsApp-এ কোড পাঠানো যায়নি, SMS-এ চেষ্টা করুন", data?.reason ? String(data.reason) : ""); return; }
    if (data?.error === "call_failed") { fail("ফোন কল করা যায়নি, SMS-এ চেষ্টা করুন", data?.reason ? String(data.reason) : ""); return; }
    if (data?.error === "wait") { fail("এক মিনিট পরে আবার চেষ্টা করুন"); return; }
    if (data?.error) { fail("কোড পাঠানো যায়নি, একটু পরে চেষ্টা করুন"); return; }
    setSentAt(Date.now()); setOk(true); setNote(channel === "whatsapp" ? "WhatsApp-এ কোড পাঠানো হয়েছে" : channel === "call" ? "আপনার ফোনে কল আসছে, ধরুন, কোডটা শুনে লিখুন" : "মোবাইলে কোড পাঠানো হয়েছে");
  }
  async function verify() {
    if (!/^\d{6}$/.test(code)) { fail("পুরো কোডটা লিখুন"); return; }
    setBusy(true);
    const { data } = await supabase.functions.invoke("phone-auth", { body: { action: "verify_code", phone, purpose, code } });
    setBusy(false);
    if (data?.error === "sms_not_ready") { fail(SMS_NOT_READY); return; }
    if (data?.error) { fail("কোড মিলছে না"); return; }
    setDone(true); onVerified?.(code);
  }

  if (done) return (
    <div className="flex items-center gap-2 rounded-xl border-2 border-success bg-success/10 p-4 text-sm font-bold text-success">
      <CheckCircle2 className="h-5 w-5" />মোবাইল যাচাই হয়েছে
    </div>
  );

  const step = (n: string) => <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-background text-xs font-bold text-primary">{n}</span>;

  return (
    <div className="rounded-2xl border-2 border-primary bg-primary/5 p-4 shadow-sm">
      <p className="flex items-center gap-2 text-base font-bold"><MessageSquare className="h-5 w-5 text-primary" />মোবাইল যাচাই</p>
      <p className="mt-0.5 text-xs text-muted-foreground">এই নম্বরে ৬ সংখ্যার কোড যাবে</p>

      <div className="mt-4 flex items-center gap-3">
        {step("1")}
        <div className="flex flex-1 flex-col gap-2">
        {showWa && <Button type="button" disabled={busy || !!sentAt} onClick={() => send("whatsapp")} className="h-11 w-full rounded-xl border-2 border-primary font-bold">WhatsApp-এ কোড পাঠান</Button>}
        <Button type="button" variant={sentAt || showWa ? "outline" : "default"} disabled={busy || !!sentAt} onClick={() => send("sms")} className="h-11 w-full rounded-xl border-2 border-primary font-bold">
          {busy && !sentAt ? <Loader2 className="h-4 w-4 animate-spin" /> : sentAt ? <CheckCircle2 className="h-4 w-4" /> : null}
          {sentAt ? "কোড পাঠানো হয়েছে" : showWa || showCall ? "SMS-এ কোড পাঠান" : "কোড পাঠান"}
        </Button>
        {showCall && <Button type="button" variant="outline" disabled={busy || wait > 0} onClick={() => send("call")} className="h-11 w-full rounded-xl border-2 border-primary font-bold"><Phone className="h-4 w-4" />ফোনে কল করে কোড শুনুন{wait > 0 ? <span data-no-tx> ({wait}s)</span> : null}</Button>}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        {step("2")}
        <div className="flex flex-1 gap-2">
          <Input value={code} onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="কোড লিখুন" aria-label="কোড লিখুন" className="h-11 min-w-0 flex-1 rounded-xl border-2 border-input bg-background text-center text-base font-bold tracking-[0.3em] placeholder:font-normal placeholder:tracking-normal focus-visible:border-primary" />
          <Button type="button" disabled={busy || code.length !== 6} onClick={verify} className="h-11 shrink-0 rounded-xl border-2 border-primary px-4 font-bold">
            {busy && code.length === 6 ? <Loader2 className="h-4 w-4 animate-spin" /> : null}কোড মিলান
          </Button>
        </div>
      </div>

      {!sentAt && <p className="mt-2 pl-10 text-xs text-muted-foreground">কোড আগে থেকে হাতে থাকলে সরাসরি লিখে মিলান</p>}
      {sentAt && (
        <p className="mt-3 pl-10 text-xs text-muted-foreground">
          <span>কোড পাননি?</span>{" "}
          <button type="button" disabled={busy || wait > 0} onClick={() => send(last)} className="font-semibold text-primary underline underline-offset-2 disabled:no-underline disabled:opacity-60">
            <span>আবার পাঠান</span>{wait > 0 ? <span data-no-tx> ({wait}s)</span> : null}
          </button>
          {intl && <span className="mt-1 block">তবুও না এলে আমাদের WhatsApp-এ জানান, আমরা কোড দেব</span>}
        </p>
      )}
      {note && <p className={`mt-2 pl-10 text-xs font-semibold ${ok ? "text-success" : "text-destructive"}`}>{note}{reason ? <span data-no-tx className="ml-1 font-normal opacity-70">({reason})</span> : null}</p>}
    </div>
  );
}
