import TutorialButton from "@/components/TutorialButton";
import PhoneCodeBox from "@/components/auth/PhoneCodeBox";
import { normalizeSignupSwitch, signupOpen } from "@/lib/sitePages/homeSignup";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import ResendEmailButton from "@/components/auth/ResendEmailButton";
import ContactDialog from "@/components/auth/ContactDialog";
import { Loader2, Eye, EyeOff, ArrowRight, ArrowLeft, MailCheck, MessageCircle, Plus, X, CheckCircle2, Check, Mail } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import AuthShell from "@/components/auth/AuthShell";
import { usePlans, planById, type PlanId, type Region } from "@/lib/plans";
import { COUNTRIES, countryByCode, matchCountry } from "@/lib/countries";
import CountrySearch from "@/components/profile/CountrySearch";
import { cn } from "@/lib/utils";
import { useBusinessInfo, waDigits } from "@/lib/businessInfo";

type Lang = "bn" | "en";
const T = {
  full_name: ["পূর্ণ নাম", "Full name"], business: ["ব্যবসার নাম", "Business name"], country: ["দেশ", "Country"], city: ["শহর", "City"],
  address: ["ঠিকানা", "Address"], zip: ["জিপ কোড", "ZIP / postal code"], email: ["ইমেইল", "Email"], phone: ["ফোন / WhatsApp", "Phone / WhatsApp"],
  password: ["পাসওয়ার্ড", "Password"], confirm: ["আবার পাসওয়ার্ড", "Confirm password"],
} as const;
const msg = {
  name: ["পূর্ণ নাম লিখুন", "Enter your full name"], biz: ["ব্যবসার নাম লিখুন", "Enter your business name"], country: ["দেশ বাছাই করুন", "Choose your country"],
  email: ["সঠিক ইমেইল দিন", "Enter a valid email"], other: ["দেশের নাম লিখুন", "Type your country"], dial: ["সঠিক কোড দিন, যেমন +880", "Enter a code like +880"], phone: ["সঠিক নম্বর দিন", "Enter a valid number"], pass: ["কমপক্ষে ৮ অক্ষর", "At least 8 characters"],
  match: ["দুই পাসওয়ার্ড মেলেনি", "Passwords do not match"], agree: ["শর্তে সম্মতি দিন", "Please accept the terms"],
} as const;
const makeSchema = (l: number) => z.object({
  full_name: z.string().trim().min(2, msg.name[l]).max(120),
  business: z.string().trim().min(2, msg.biz[l]).max(160),
  country: z.string().length(2, msg.country[l]),
  other: z.string().trim().max(80),
  dial: z.string().trim().regex(/^\+[0-9]{1,4}$/, msg.dial[l]),
  city: z.string().trim().max(80), address: z.string().trim().max(200), zip: z.string().trim().max(20),
  email: z.string().trim().email(msg.email[l]).max(255),
  phone: z.string().trim().regex(/^[0-9 ]{6,15}$/, msg.phone[l]),
  password: z.string().min(8, msg.pass[l]).max(72), confirm: z.string(),
  agree: z.literal(true, { error: () => msg.agree[l] }),
}).refine(v => v.password === v.confirm, { path: ["confirm"], message: msg.match[l] })
  .refine(v => v.country !== OTHER || v.other.length >= 2, { path: ["other"], message: msg.other[l] });
const OTHER = "XX";
/** Explain exactly why the server refused the account, in the visitor's language. */
function signupError(e: { message: string; code?: string }, l: number): string {
  const c = e.code || "", m = e.message || "";
  const t = (bn: string, en: string) => (l ? en : bn);
  if (/registered|exists/i.test(m) || c === "user_already_exists") return t("এই ইমেইলে আগেই অ্যাকাউন্ট আছে। সাইন ইন করুন।", "This email already has an account. Please sign in.");
  if (c === "weak_password" || /pwned|weak/i.test(m)) return t("এই পাসওয়ার্ডটা আগে কোথাও ফাঁস হয়েছে বা খুব সহজ, তাই নিরাপত্তার জন্য নেওয়া হয়নি। অন্য একটা কঠিন পাসওয়ার্ড দিন (অক্ষর, সংখ্যা ও চিহ্ন মিলিয়ে)।", "This password has appeared in a data leak or is too easy, so it was refused for safety. Choose a different, stronger password.");
  if (c === "email_address_invalid" || /invalid.*email|email.*invalid/i.test(m)) return t("এই ইমেইল ঠিকানাটা গ্রহণ করা যায়নি। বানান দেখে নিন বা অন্য ইমেইল দিন।", "This email address was not accepted. Check the spelling or use another email.");
  if (c === "over_email_send_rate_limit" || c === "over_request_rate_limit" || /rate limit|too many/i.test(m)) return t("অল্প সময়ে অনেকবার চেষ্টা হয়েছে। এক ঘণ্টা পরে আবার চেষ্টা করুন, অথবা WhatsApp-এ যোগাযোগ করুন।", "Too many attempts in a short time. Please try again in an hour or contact us on WhatsApp.");
  if (c === "signup_disabled") return t("এখন নতুন অ্যাকাউন্ট খোলা বন্ধ আছে। WhatsApp-এ যোগাযোগ করুন।", "New sign-ups are closed right now. Please contact us on WhatsApp.");
  if (/fetch|network/i.test(m)) return t("ইন্টারনেট সংযোগ পাওয়া যায়নি। নেট চালু করে আবার চেষ্টা করুন।", "No internet connection. Please reconnect and try again.");
  return t(`অ্যাকাউন্ট খোলা যায়নি (${m})। আবার চেষ্টা করুন বা WhatsApp-এ জানান।`, `Could not create the account (${m}). Try again or tell us on WhatsApp.`);
}
const DIALS = [...new Set(COUNTRIES.map(c => c.dial).filter(Boolean))].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
type Form = { full_name: string; business: string; country: string; other: string; dial: string; city: string; address: string; zip: string; email: string; phone: string; password: string; confirm: string; agree: boolean };

export default function Register() {
  const [params] = useSearchParams();
  const region: Region = params.get("region") === "bd" ? "bd" : "intl";
  const PLANS = usePlans(region);
  const navigate = useNavigate();
  const [lang, setLang] = useState<Lang>(region === "bd" ? "bn" : "en");
  const l = lang === "bn" ? 0 : 1;
  const biz = useBusinessInfo();
  const [noPhone, setNoPhone] = useState(false);
  const [phoneDone, setPhoneDone] = useState("");
  // SMS could not be sent (limit / country off): sign-up may continue, but no automatic trial (server requires a verified phone).
  const [smsOff, setSmsOff] = useState("");
  const plan: PlanId = params.get("plan") || "";
  const navBack = () => (window.history.length > 1 ? navigate(-1) : navigate("/signin"));
  const [contact, setContact] = useState(false);
  const [customDial, setCustomDial] = useState(false);
  const [cq, setCq] = useState("");
  const [f, setF] = useState<Form>({ full_name: "", business: "", country: region === "bd" ? "BD" : "", other: "", dial: region === "bd" ? (countryByCode("BD")?.dial ?? "+880") : "", city: "", address: "", zip: "", email: "", phone: "", password: "", confirm: "", agree: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [fail, setFail] = useState("");
  const [done, setDone] = useState("");
  const [extras, setExtras] = useState<string[]>([]);
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value });
  const pickCountry = (e: React.ChangeEvent<HTMLSelectElement>) => { const c = e.target.value; const d = countryByCode(c)?.dial; setF({ ...f, country: c, dial: d || f.dial }); if (d) setCustomDial(false); };

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setFail("");
    const r = makeSchema(l).safeParse(f);
    if (!r.success) { const m: Record<string, string> = {}; r.error.issues.forEach(i => { m[String(i.path[0])] ??= i.message; }); setErrors(m); return; }
    setErrors({});
    const { data: swRow } = await supabase.from("site_pages").select("data").eq("slug", "signup-switch").maybeSingle();
    if (!signupOpen(normalizeSignupSwitch(swRow?.data), r.data.country)) { setFail(l ? "New sign-ups are closed right now. Please try again later." : "এখন নতুন আবেদন বন্ধ আছে, পরে চেষ্টা করুন।"); return; }
    const fullPhone = `${r.data.dial}${r.data.phone}`;
    const needCode = !noPhone && smsOff !== fullPhone;
    if (needCode && phoneDone !== fullPhone) { setFail(l ? "Please verify the code sent to your mobile first." : "আগে মোবাইলে আসা কোড মিলান"); return; }
    setBusy(true);
    const { password, confirm: _c, agree: _agree, email, country, phone, other, dial, ...meta } = r.data;
    const extra_phones = extras.map(x => x.trim()).filter(Boolean).slice(0, 4).map(x => `${dial} ${x}`);
    const cname = country === OTHER ? other : (countryByCode(country)?.name ?? country);
    const chosenPlan = plan && PLANS.length ? (planById(plan, PLANS)?.id ?? "") : "";
    const { data: su, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/verified`, data: { ...meta, country: cname, phone: `${dial} ${phone.trim()}`, plan: chosenPlan, signup: region, extra_phones } } });
    if (!error && needCode && su?.user?.id) await supabase.functions.invoke("phone-auth", { body: { action: "claim_signup", phone: fullPhone, user_id: su.user.id } });
    setBusy(false);
    if (error) { setFail(signupError(error, l)); return; }
    if (su?.user && (su.user.identities?.length ?? 0) === 0) { setFail(l ? "This email already has an account. Please sign in, or use 'Forgot password'." : "এই ইমেইলে আগেই অ্যাকাউন্ট আছে। সাইন ইন করুন, পাসওয়ার্ড মনে না থাকলে 'পাসওয়ার্ড ভুলে গেছেন?' চাপুন।"); return; }
    if (region === "intl" && chosenPlan) { navigate(`/checkout?plan=${chosenPlan}&email=${encodeURIComponent(email)}`); return; }
    setDone(email);
  }

  const field = (k: keyof Form, props: React.InputHTMLAttributes<HTMLInputElement> = {}, optional = false) => (
    <label className="block"><span className="mb-1.5 block text-sm font-semibold">{T[k as keyof typeof T][l]}{optional && <span className="font-normal text-muted-foreground">{l ? " (optional)" : " (ঐচ্ছিক)"}</span>}</span>
      <Input value={f[k] as string} onChange={set(k)} aria-invalid={!!errors[k]} className={cn("h-11 rounded-xl", errors[k] && "border-destructive")} {...props} />
      {errors[k] && <span className="mt-1 block text-xs font-medium text-destructive">{errors[k]}</span>}
    </label>
  );

  if (done) return (
    <AuthShell right={<Button asChild variant="ghost" size="sm" className="rounded-full"><Link to="/signin">{l ? "Sign in" : "সাইন ইন"}</Link></Button>}>
      <div className="mx-auto max-w-lg rounded-3xl border-2 border-border bg-surface p-6 text-center shadow-[var(--shadow-card)] sm:p-8">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-success/15 shadow-[0_0_40px_hsl(var(--success)/0.35)]">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-success"><Check className="h-11 w-11 text-primary-foreground" strokeWidth={3.5} /></div>
        </div>
        <h1 className="mt-6 text-4xl font-extrabold text-foreground">{l ? "Congratulations!" : "অভিনন্দন!"}</h1>
        <p className="mt-1 text-2xl font-bold text-foreground">{l ? "Your account is ready" : "আপনার অ্যাকাউন্ট তৈরি হয়েছে"}</p>
        <p className="mt-4 text-base text-foreground">{l ? "Log in with your email or mobile number and password." : "ইমেইল বা মোবাইল নম্বর আর পাসওয়ার্ড দিয়ে লগইন করুন"}</p>
        <Button asChild className="mt-6 h-14 w-full rounded-xl text-lg font-bold"><Link to="/signin">{l ? "Go to sign in" : "সাইন ইন পাতায় যান"}<ArrowRight className="h-5 w-5" /></Link></Button>
        <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border-2 border-primary bg-primary/5 p-5 text-center sm:flex-row sm:items-start sm:text-left">
          <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-xl bg-primary"><Mail className="h-8 w-8 text-primary-foreground" /></div>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-bold text-foreground">{l ? "Email check (optional)" : "ইমেইল যাচাই (ইচ্ছা হলে)"}</p>
            <p className="mt-1 break-all font-bold text-foreground" data-no-tx>{done}</p>
            <p className="mt-1 text-foreground">{l ? "A confirmation link has been sent" : "যাচাইয়ের লিংক পাঠানো হয়েছে"}</p>
            <ResendEmailButton email={done} kind="signup" en={!!l} strong />
          </div>
        </div>
      </div>
    </AuthShell>
  );


  return (
    <AuthShell right={<div className="flex gap-2"><Button type="button" variant="outline" size="sm" className="rounded-full border-2 font-bold" onClick={navBack}><ArrowLeft className="h-4 w-4" />{l ? "Back" : "ফিরে যান"}</Button><Button asChild variant="ghost" size="sm" className="rounded-full"><Link to="/signin">{l ? "Sign in" : "সাইন ইন"}</Link></Button></div>}>
      <div lang={lang} className="grid items-start gap-8 lg:grid-cols-[1fr_340px]">
        <form onSubmit={submit} noValidate className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
<div className="mb-2 flex justify-end"><TutorialButton place="register" /></div>
            <div><h1 className="text-2xl font-extrabold tracking-tight">{l ? "Create your account" : "নতুন অ্যাকাউন্ট খুলুন"}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{l ? "Takes about a minute." : "এক মিনিটেই হয়ে যাবে।"}</p></div>
            <div className="inline-flex rounded-full border-2 border-border p-0.5 text-xs font-bold">{(["bn", "en"] as const).map(k => <button key={k} type="button" onClick={() => setLang(k)} className={cn("rounded-full px-3 py-1", lang === k ? "bg-navbar text-navbar-foreground" : "text-muted-foreground")}>{k === "bn" ? "বাংলা" : "English"}</button>)}</div>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {field("full_name", { autoComplete: "name" })}
            {field("business", { autoComplete: "organization" })}
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">{T.country[l]}</span>
              <CountrySearch value={cq} onChange={v => { setCq(v); const hit = COUNTRIES.filter(c => matchCountry(c, v)); if (v.trim() && hit.length === 1 && hit[0].code !== f.country) setF({ ...f, country: hit[0].code, dial: hit[0].dial }); }} placeholder={l ? "Search: name or code, e.g. Malaysia, 82" : "খুঁজুন: দেশের নাম বা কোড, যেমন Malaysia, 82"} />
              <select value={f.country} onChange={pickCountry} className={cn("h-11 w-full rounded-xl border border-input bg-background px-3 text-sm", errors.country && "border-destructive")} data-no-tx>
                <option value="">{l ? "Choose…" : "বাছাই করুন…"}</option>{COUNTRIES.filter(c => c.code === f.country || matchCountry(c, cq)).map(c => <option key={c.code} value={c.code}>{c.name} ({c.dial})</option>)}<option value={OTHER}>{l ? "Not in the list / Other" : "তালিকায় নেই / অন্য দেশ"}</option>
              </select>{errors.country && <span className="mt-1 block text-xs font-medium text-destructive">{errors.country}</span>}
              {f.country === OTHER && <><Input value={f.other} onChange={e => setF({ ...f, other: e.target.value })} placeholder={l ? "Type your country" : "নিজের দেশের নাম লিখুন"} className={cn("mt-2 h-11 rounded-xl", errors.other && "border-destructive")} data-no-tx />{errors.other && <span className="mt-1 block text-xs font-medium text-destructive">{errors.other}</span>}</>}</label>
            {field("city", { autoComplete: "address-level2" }, true)}
            <div className="sm:col-span-2">{field("address", { autoComplete: "street-address" }, true)}</div>
            {field("zip", { autoComplete: "postal-code" }, true)}
            {field("email", { type: "email", name: "email", autoComplete: "username", placeholder: "you@company.com" })}
            <label className="block sm:col-span-2"><span className="mb-1.5 block text-sm font-semibold">{T.phone[l]}</span>
              <span className="flex gap-2">{customDial
                ? <Input value={f.dial} onChange={e => setF({ ...f, dial: "+" + e.target.value.replace(/[^0-9]/g, "").slice(0, 4) })} inputMode="numeric" aria-label={l ? "Country code" : "দেশের কোড"} className={cn("h-11 w-24 shrink-0 rounded-xl font-bold", errors.dial && "border-destructive")} data-no-tx />
                : <select value={f.dial} onChange={e => e.target.value === "custom" ? (setCustomDial(true), setF({ ...f, dial: "+" })) : setF({ ...f, dial: e.target.value })} aria-label={l ? "Country code" : "দেশের কোড"} className={cn("h-11 w-28 shrink-0 rounded-xl border border-input bg-muted px-2 text-sm font-bold", errors.dial && "border-destructive")} data-no-tx>
                    <option value="">{l ? "Code" : "কোড"}</option>{DIALS.map(d => <option key={d} value={d}>{d}</option>)}<option value="custom">{l ? "Type code…" : "নিজে লিখুন…"}</option>
                  </select>}
              <Input type="tel" inputMode="numeric" autoComplete="tel-national" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value.replace(/[^0-9 ]/g, "") })} className={cn("h-11 rounded-xl", errors.phone && "border-destructive")} /></span>
              {(errors.dial || errors.phone) && <span className="mt-1 block text-xs font-medium text-destructive">{errors.dial || errors.phone}</span>}</label>
            {!noPhone && <div className="sm:col-span-2">{phoneDone === `${f.dial}${f.phone}` ? <p className="flex items-center gap-2 rounded-xl border-2 border-success bg-success/10 p-4 text-sm font-bold text-success"><CheckCircle2 className="h-5 w-5" />{l ? "Mobile verified" : "মোবাইল যাচাই হয়েছে"}</p> : <PhoneCodeBox lang={lang === "bn" ? "bn" : "en"} phone={`${f.dial}${f.phone}`} purpose="signup" onVerified={() => setPhoneDone(`${f.dial}${f.phone}`)} onUnavailable={() => setSmsOff(`${f.dial}${f.phone}`)} />}</div>}
            <div className="sm:col-span-2 text-sm">
              {!noPhone && <button type="button" onClick={() => setNoPhone(true)} className="font-semibold text-primary underline">{l ? "I don't have a mobile number" : "আমার মোবাইল নম্বর নেই"}</button>}
              {noPhone && (() => { const msg = `${l ? "I don't have a mobile number. I want to open a PressForma account." : "আমার মোবাইল নম্বর নেই, PressForma অ্যাকাউন্ট খুলতে চাই।"}\n${f.full_name}\n${f.email}`; return (
                <div className="relative rounded-xl border-2 border-border bg-muted/40 p-3 pr-11">
                  <button type="button" onClick={() => setNoPhone(false)} aria-label={l ? "Close" : "বন্ধ করুন"} className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-muted"><X className="h-4 w-4" /></button>
                  <p className="font-semibold">{l ? "Please contact us — we will open your account." : "আমাদের সাথে যোগাযোগ করুন — আমরা অ্যাকাউন্ট খুলে দেব।"}</p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <a href={`https://wa.me/${waDigits(biz.whatsapp || biz.phone)}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer" className="grid h-11 place-items-center rounded-xl bg-primary font-bold text-primary-foreground">{l ? "Message on WhatsApp" : "WhatsApp-এ মেসেজ দিন"}</a>
                    <a href={`mailto:${biz.email}?subject=${encodeURIComponent("PressForma account")}&body=${encodeURIComponent(msg)}`} className="grid h-11 place-items-center rounded-xl border-2 border-primary font-bold text-primary">{l ? "Send an email" : "ইমেইল করুন"}</a>
                  </div>
                </div>); })()}
            </div>
            {(["password", "confirm"] as const).map(k => <label key={k} className="block"><span className="mb-1.5 block text-sm font-semibold">{T[k][l]}</span>
              <span className="relative block"><Input type={show ? "text" : "password"} name={k} autoComplete="new-password" value={f[k]} onChange={set(k)} className={cn("h-11 rounded-xl pr-12", errors[k] && "border-destructive")} />
                <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted-foreground">{show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button></span>
              <span className={cn("mt-1 block text-xs", errors[k] ? "font-medium text-destructive" : "text-muted-foreground")}>{errors[k] || (k === "password" ? msg.pass[l] : "")}</span></label>)}
          </div>
          <label className="mt-6 flex items-start gap-3 text-sm"><input type="checkbox" checked={f.agree} onChange={set("agree")} className="mt-1 h-4 w-4 accent-[hsl(var(--primary))]" /><span>{l ? <>I agree to the <Link to="/terms-privacy" className="font-semibold text-primary hover:underline">Terms, Privacy and Refund policy</Link>.</> : <><Link to="/terms-privacy" className="font-semibold text-primary hover:underline">শর্ত, গোপনীয়তা ও রিফান্ড নীতি</Link>-তে আমি সম্মত।</>}{errors.agree && <span className="block text-xs font-medium text-destructive">{errors.agree}</span>}</span></label>
          {fail && <p role="alert" className="mt-4 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">{fail}{/আগেই|already/.test(fail) && <span className="mt-2 flex flex-wrap gap-3"><Link to="/signin" className="font-bold underline">{l ? "Sign in" : "সাইন ইন করুন"}</Link><Link to="/signin?forgot=1" className="font-bold underline">{l ? "Forgot password" : "পাসওয়ার্ড ভুলে গেছেন?"}</Link></span>}</p>}
          <Button type="submit" disabled={busy} className="mt-6 h-12 w-full rounded-xl text-base font-bold">{busy ? <Loader2 className="h-5 w-5 animate-spin" /> : null}{l ? "Create account" : "অ্যাকাউন্ট খুলুন"}<ArrowRight className="h-4 w-4" /></Button>
          <p className="mt-4 text-center text-sm text-muted-foreground">{l ? "Already have an account? " : "আগেই অ্যাকাউন্ট আছে? "}<Link to="/signin" className="font-semibold text-primary hover:underline">{l ? "Sign in" : "সাইন ইন"}</Link></p>
        </form>

        <aside className="grid gap-4 lg:sticky lg:top-6">
          <div className="rounded-3xl border-2 border-dashed border-navbar/40 bg-surface p-6">
            <MessageCircle className="h-6 w-6 text-navbar" />
            <h2 className="mt-2 font-bold">{l ? "Or open an account by talking to us" : "অথবা কথা বলে অ্যাকাউন্ট খুলুন"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{l ? "Message us on WhatsApp or email and we will set it up for you." : "WhatsApp বা ইমেইলে লিখুন, আমরা অ্যাকাউন্ট খুলে দেব।"}</p>
            <Button type="button" variant="outline" className="mt-4 w-full rounded-xl font-bold" onClick={() => setContact(true)}>{l ? "Contact details" : "যোগাযোগের তথ্য"}</Button>
            <ContactDialog open={contact} onOpenChange={setContact} bn={!l} intl={region === "intl"} />
          </div>
        </aside>
      </div>
    </AuthShell>
  );
}
