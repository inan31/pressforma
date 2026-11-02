import { useEffect, useState } from "react";
import { CheckCircle2, Info, Loader2, MessageSquare, Phone, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { resendWait } from "@/lib/phone";
import { CODE_HELP_DEFAULT, normalizeCodeHelp, type CodeHelp } from "@/lib/codeHelp";
import { cn } from "@/lib/utils";

export const SMS_NOT_READY = "মোবাইলে কোড পাঠানো শীঘ্রই চালু হবে, এখন ইমেইল ব্যবহার করুন।";

type Method = "sms" | "call" | "whatsapp";

/** Mobile check: pick one way (SMS / call / WhatsApp), one send button, then type the code. Shared by sign-up, reset and profile. */
export default function PhoneCodeBox({ phone, purpose, onVerified, onUnavailable, lang = "bn" }: { phone: string; purpose: "reset" | "verify" | "signup" | "change_old" | "change_new"; onVerified?: (code: string) => void; onUnavailable?: () => void; lang?: "bn" | "en" }) {
  const en = lang === "en";
  const T = (bn: string, e: string) => (en ? e : bn);
  const [sentAt, setSentAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [ok, setOk] = useState(true);
  const [done, setDone] = useState(false);
  const [reason, setReason] = useState("");
  const [picking, setPicking] = useState(true);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const wait = resendWait(sentAt, now);
  const pd = phone.replace(/\D/g, ""), intl = !(pd.startsWith("880") || /^01\d{9}$/.test(pd));
  const [waOn, setWaOn] = useState(false);
  const [callOn, setCallOn] = useState(false);
  const [help, setHelp] = useState<CodeHelp>(CODE_HELP_DEFAULT);
  useEffect(() => { void supabase.functions.invoke("phone-auth", { body: { action: "channels" } }).then(({ data }) => { setWaOn(!!data?.whatsapp); setCallOn(!!data?.call); }); }, []);
  useEffect(() => { void supabase.from("site_pages").select("data").eq("slug", "code-help").maybeSingle().then(({ data }) => { if (data) setHelp(normalizeCodeHelp(data.data)); }); }, []);
  const methods: Method[] = intl ? (["sms", callOn && "call", waOn && "whatsapp"].filter(Boolean) as Method[]) : ["sms"];
  const [method, setMethod] = useState<Method>("sms");
  const fail = (m: string, r = "") => { setOk(false); setNote(m); setReason(r); };
  const label: Record<Method, string> = { sms: "SMS", call: T("ফোন কল", "Phone call"), whatsapp: "WhatsApp" };
  const Icon = { sms: MessageSquare, call: Phone, whatsapp: MessageSquare };

  async function send(channel: Method) {
    if (pd.length < 7) { fail(T("আগে সঠিক মোবাইল নম্বর লিখুন", "Enter a valid mobile number first")); return; }
    setBusy(true); setNote(""); setReason("");
    const { data } = await supabase.functions.invoke("phone-auth", { body: { action: "send_code", phone, purpose, channel } });
    setBusy(false);
    const r = data?.reason ? String(data.reason) : "";
    if (data?.error === "sms_not_ready") { fail(SMS_NOT_READY); onUnavailable?.(); return; }
    if (data?.error === "intl_limit") { fail(T("আজ এই দেশে মোবাইল যাচাই বন্ধ আছে। রেজিস্ট্রেশন করুন, আমরা ইমেইলে যোগাযোগ করে অ্যাকাউন্ট চালু করব।", "Mobile verification is paused today. Please complete registration and we will activate your account by email.")); onUnavailable?.(); return; }
    if (data?.error === "used") { fail(T("এই নম্বর দিয়ে আগেই অ্যাকাউন্ট যাচাই হয়েছে", "This number is already verified on another account")); return; }
    if (data?.error === "not_profile_phone") { fail(T("আগে এই নম্বরটা প্রোফাইলে সংরক্ষণ করুন, তারপর যাচাই করুন", "Save this number to your profile first, then verify it")); return; }
    if (data?.error === "same_phone") { fail(T("এটাই এখনকার নম্বর", "This is already your number")); return; }
    if (data?.error === "limit") { fail(T("আজ অনেকবার কোড চাওয়া হয়েছে, কাল আবার চেষ্টা করুন", "Too many code requests today. Please try again tomorrow.")); return; }
    if (data?.error === "wait") { fail(T("এক মিনিট পরে আবার চেষ্টা করুন", "Please wait a minute and try again")); return; }
    if (data?.error) { fail(T("কোড পাঠানো যায়নি। অন্য একটা উপায় বেছে নিন।", "We couldn't send the code. Please choose another method."), r); setPicking(true); return; }
    setSentAt(Date.now()); setOk(true); setPicking(false); setMethod(channel);
    setNote(channel === "call" ? T("আপনার ফোনে কল আসছে। ধরুন, কোডটা শুনে নিচে লিখুন।", "You'll receive a call shortly. Answer it and enter the code below.") : channel === "whatsapp" ? T("WhatsApp-এ কোড পাঠানো হয়েছে", "Code sent on WhatsApp") : T("SMS-এ কোড পাঠানো হয়েছে", "Code sent by SMS"));
  }
  async function verify() {
    if (!/^\d{6}$/.test(code)) { fail(T("পুরো ৬ সংখ্যার কোডটা লিখুন", "Enter the full 6-digit code")); return; }
    setBusy(true);
    const { data } = await supabase.functions.invoke("phone-auth", { body: { action: "verify_code", phone, purpose, code } });
    setBusy(false);
    if (data?.error === "sms_not_ready") { fail(SMS_NOT_READY); return; }
    if (data?.error === "old_not_verified") { fail(T("আগে পুরানো নম্বরের কোড মেলান", "Verify your old number first")); return; }
    if (data?.error === "used") { fail(T("এই নম্বরে অন্য একটি অ্যাকাউন্ট আছে", "Another account already uses this number")); return; }
    if (data?.error === "save_failed") { fail(T("নম্বর বদলানো যায়নি, আবার চেষ্টা করুন", "Could not change the number, try again")); return; }
    if (data?.error) { fail(T("কোডটা মিলছে না", "Incorrect code")); return; }
    setDone(true); onVerified?.(code);
  }

  if (done) return (
    <div data-no-tx={en ? "" : undefined} className="flex items-center gap-2 rounded-xl border-2 border-success bg-success/10 p-4 text-sm font-bold text-success">
      <CheckCircle2 className="h-5 w-5" />{T("মোবাইল যাচাই হয়েছে", "Mobile verified")}
    </div>
  );

  const helpText = en ? help.en : help.bn;

  return (
    <div data-no-tx={en ? "" : undefined} className="overflow-hidden rounded-2xl border-2 border-primary bg-background shadow-sm">
      <div className="flex items-center gap-3 border-b-2 border-primary/20 bg-primary/5 px-4 py-3">
        <ShieldCheck className="h-6 w-6 shrink-0 text-primary" />
        <div>
          <p className="text-base font-bold text-foreground">{T("মোবাইল নম্বর যাচাই", "Verify your mobile number")}</p>
          <p className="text-xs text-muted-foreground">{T("আপনার নম্বরে একটি ৬ সংখ্যার কোড পাঠানো হবে", "We'll send a 6-digit code to your number")}</p>
        </div>
      </div>

      <div className="space-y-4 p-4">
        {picking ? (
          <>
            {methods.length > 1 && (
              <div>
                <p className="mb-2 text-sm font-semibold text-foreground">{T("কোড কীভাবে পেতে চান?", "How would you like to receive the code?")}</p>
                <div role="radiogroup" className={cn("grid gap-2", methods.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
                  {methods.map(m => { const I = Icon[m]; const on = method === m; return (
                    <button key={m} type="button" role="radio" aria-checked={on} onClick={() => setMethod(m)}
                      className={cn("flex h-12 items-center justify-center gap-2 rounded-xl border-2 text-sm font-bold transition-colors", on ? "border-primary bg-primary/10 text-primary" : "border-border bg-background text-foreground hover:border-primary/50")}>
                      <I className="h-4 w-4" />{label[m]}
                    </button>); })}
                </div>
              </div>
            )}
            <Button type="button" disabled={busy} onClick={() => send(method)} className="h-11 w-full rounded-xl font-bold">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {methods.length > 1 ? T(`${label[method]}-এ কোড পাঠান`, `Send code via ${label[method]}`) : T("কোড পাঠান", "Send code")}
            </Button>
            {sentAt && <button type="button" onClick={() => setPicking(false)} className="w-full text-center text-xs font-semibold text-primary underline underline-offset-2">{T("কোড পেয়েছি, লিখব", "I have a code")}</button>}
          </>
        ) : null}

        {(!picking || !sentAt) && (
          <div>
            {!picking && note && ok && <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-success"><CheckCircle2 className="h-4 w-4" />{note}</p>}
            <p className="mb-2 text-sm font-semibold text-foreground">{T("কোড লিখুন", "Enter code")}</p>
            <div className="flex gap-2">
              <Input value={code} onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="••••••" aria-label={T("কোড লিখুন", "Enter code")} className="h-11 min-w-0 flex-1 rounded-xl border-2 border-input bg-background text-center text-lg font-bold tracking-[0.4em] focus-visible:border-primary" />
              <Button type="button" variant="outline" disabled={busy || code.length !== 6} onClick={verify} className="h-11 shrink-0 rounded-xl border-2 border-primary px-5 font-bold text-primary">
                {busy && code.length === 6 ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{T("যাচাই করুন", "Verify")}
              </Button>
            </div>
            {!sentAt && <p className="mt-1.5 text-xs text-muted-foreground">{T("কোড আগে থেকে হাতে থাকলে সরাসরি লিখুন", "Already have a code? Enter it directly.")}</p>}
            {sentAt && !picking && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <button type="button" disabled={busy || wait > 0} onClick={() => send(method)} className="font-semibold text-primary underline underline-offset-2 disabled:no-underline disabled:opacity-60">
                  {T("আবার পাঠান", "Resend code")}{wait > 0 ? <span data-no-tx> ({wait}s)</span> : null}
                </button>
                {methods.length > 1 && <button type="button" onClick={() => { setPicking(true); setNote(""); }} className="font-semibold text-foreground underline underline-offset-2">{T("অন্য উপায়ে চেষ্টা করুন", "Try another way")}</button>}
              </div>
            )}
          </div>
        )}

        {note && !ok && <p className="text-xs font-semibold text-destructive">{note}{reason ? <span data-no-tx className="ml-1 font-normal opacity-70">({reason})</span> : null}</p>}

        {intl && help.enabled && helpText && (
          <div className="flex gap-2 rounded-lg border border-warning/50 bg-warning/10 px-3 py-2 text-xs leading-relaxed text-foreground">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" /><span data-no-tx>{helpText}</span>
          </div>
        )}
      </div>
    </div>
  );
}
