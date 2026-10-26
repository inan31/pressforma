import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, MailCheck, PauseCircle, PlayCircle, Timer, Trash2, Wallet } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminCall, type Customer } from "@/lib/admin";
import { memberState, STATE_LABEL, STATE_TONE } from "@/lib/memberState";
import { cn } from "@/lib/utils";

type Signup = { business: string; country: string; city: string; address: string; zip: string; phone: string; plan: string; region: string; created_at: string };
const toneCls = { ok: "border-success bg-success/10 text-success", warn: "border-warning bg-warning/10 text-warning", danger: "border-destructive bg-destructive/10 text-destructive", muted: "border-border bg-muted text-muted-foreground" };

/** One clear account state for a member plus the only actions that change it: trial, payment, hold, re-send verification. */
export default function MemberStatusCard({ mode = "auto", member, busy, onHold, onMoney, onChanged, onDeleted }: { mode?: "auto" | "controls"; member: Customer; busy: boolean; onHold: () => void; onMoney: () => void; onChanged: () => void; onDeleted?: () => void }) {
  const [ver, setVer] = useState<{ confirmed: boolean; trial_ends_at: string | null } | null>(null);
  const [signup, setSignup] = useState<Signup | null>(null);
  const [days, setDays] = useState("3");
  const [work, setWork] = useState("");
  const [n, setN] = useState(0);
  const [plan, setPlanState] = useState<{ full: boolean; market: boolean }>({ full: true, market: false });
  const [dev, setDev] = useState<{ label: string; last_ip: string; last_place: string; first_seen: string } | null>(null);
  useEffect(() => {
    let live = true;
    void supabase.rpc("admin_email_status", { p_ids: [member.id] }).then(({ data }) => { if (live) setVer((data as { confirmed: boolean; trial_ends_at: string | null }[] | null)?.[0] ?? { confirmed: true, trial_ends_at: null }); });
    void supabase.from("intl_signups").select("business,country,city,address,zip,phone,plan,region,created_at").eq("user_id", member.id).maybeSingle().then(({ data }) => { if (live) setSignup(data as Signup | null); });
    void supabase.from("account_access").select("app_full,addon_market").eq("user_id", member.id).maybeSingle().then(({ data }) => { if (live && data) setPlanState({ full: !!data.app_full, market: !!data.addon_market }); });
    void supabase.from("user_devices").select("label,last_ip,last_place,first_seen").eq("user_id", member.id).order("first_seen", { ascending: true }).limit(1).maybeSingle().then(({ data }) => { if (live) setDev(data as typeof dev); });
    return () => { live = false; };
  }, [member.id, n]);

  const trialEnd = ver?.trial_ends_at ?? member.access.trial_ends_at ?? null;
  const st = memberState({ isAdmin: member.is_admin, emailOk: ver?.confirmed ?? true, status: member.access.status, holdReason: member.access.hold_reason, trialEnd, subEnd: member.access.subscription_end });
  const manualHold = st === "hold";
  const extra = st === "trial" && trialEnd ? ` · ${new Date(trialEnd).toLocaleDateString("en-GB")} পর্যন্ত` : (st === "active" || st === "soon") && member.access.subscription_end ? ` · ${member.access.subscription_end} পর্যন্ত` : "";
  const help: Record<string, string> = {
    unverified: "ইমেইলের লিংকে চাপ দেননি — কিছু সেভ করতে পারবেন না। দরকার হলে যাচাইয়ের ইমেইল আবার পাঠান।",
    new: "ইমেইল যাচাই হয়েছে, এখনো টাকা দেননি। টাকা পেলে 'মেয়াদ দিন' চাপুন, বা চাইলে ট্রায়াল দিন।",
    trial: "ট্রায়ালে সব কাজ করতে পারছেন। টাকা পেলে 'মেয়াদ দিন' চাপুন।",
    trial_over: "ট্রায়াল শেষ, টাকা দেননি — শুধু দেখতে পারছেন। টাকা পেলে 'মেয়াদ দিন' চাপুন।",
    active: "মেয়াদ চালু — সব কাজ করতে পারছেন।", soon: "মেয়াদ শীঘ্রই শেষ — নবায়নের কথা মনে করিয়ে দিন।",
    expired: "মেয়াদ শেষ — শুধু দেখতে পারছেন। টাকা পেলে 'মেয়াদ দিন' চাপুন।",
    hold: "আপনি নিজে হোল্ড করেছেন — শুধু দেখতে পারছেন।", admin: "প্রশাসক — সব সময় চালু।",
  };

  async function shift(d: number) {
    setWork("shift");
    const { error } = await supabase.rpc("admin_shift_trial", { p_user: member.id, p_days: d });
    setWork("");
    if (error) return toast.error("ট্রায়াল বদলানো যায়নি");
    toast.success(d > 0 ? "ট্রায়াল ১ দিন বাড়ানো হয়েছে" : "ট্রায়াল ১ দিন কমানো হয়েছে");
    setN(x => x + 1); onChanged();
  }
  async function trial() {
    const d = Number(days);
    if (!Number.isFinite(d) || d < 0 || d > 365) return toast.error("০ থেকে ৩৬৫ দিনের মধ্যে লিখুন");
    setWork("trial");
    const { error } = await supabase.rpc("admin_grant_trial", { p_user: member.id, p_days: d });
    setWork("");
    if (error) return toast.error("ট্রায়াল দেওয়া যায়নি");
    toast.success(d ? `${d} দিনের ট্রায়াল দেওয়া হয়েছে` : "ট্রায়াল বন্ধ করা হয়েছে");
    setN(x => x + 1); onChanged();
  }
  const applicant = !!signup && !member.is_admin && !member.access.subscription_end;
  async function setPlan(next: { full: boolean; market: boolean }) {
    if (!next.full && !next.market) return toast.error("অন্তত একটি প্ল্যান চালু রাখুন");
    setWork("scope");
    const { error } = await supabase.rpc("admin_set_plan", { p_user: member.id, p_full: next.full, p_market: next.market });
    setWork("");
    if (error) return toast.error("প্ল্যান বদলানো যায়নি");
    setPlanState(next); toast.success("প্ল্যান বদলানো হয়েছে");
  }
  async function removeApplicant() {
    if (!window.confirm(`${member.full_name || member.email} — এই আবেদন ও অ্যাকাউন্ট মুছে দেবেন? আর ফেরত আনা যাবে না।`)) return;
    setWork("del");
    try { await adminCall("delete-applicant", { id: member.id }); toast.success("আবেদন মুছে ফেলা হয়েছে"); onDeleted?.(); }
    catch (e) { toast.error((e as Error).message); } finally { setWork(""); }
  }
  async function resend() {
    setWork("mail");
    const { error } = await supabase.auth.resend({ type: "signup", email: member.email, options: { emailRedirectTo: `${window.location.origin}/account` } });
    setWork("");
    if (error) toast.error(/rate|seconds/i.test(error.message) ? "একটু পরে আবার চেষ্টা করুন" : "ইমেইল পাঠানো যায়নি"); else toast.success("যাচাইয়ের ইমেইল আবার পাঠানো হয়েছে");
  }

  const planText = planLabel(plan);
  const badges = (
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn("rounded-full border-2 px-3 py-1 text-sm font-bold", toneCls[STATE_TONE[st]])}>{STATE_LABEL[st]}{extra}</span>
        {ver && st !== "unverified" && <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", ver.confirmed ? "bg-success/15 text-success" : "bg-warning/20 text-warning")}>{ver.confirmed ? "ইমেইল যাচাই হয়েছে" : "ইমেইল যাচাই হয়নি"}</span>}
        {!member.is_admin && <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">প্ল্যান: {planText}</span>}
        {signup && <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold">{applicant ? (signup.region === "intl" ? "বিদেশি আবেদন" : "দেশীয় আবেদন") : (signup.region === "intl" ? "বিদেশ থেকে রেজিস্ট্রেশন" : "বাংলাদেশ থেকে রেজিস্ট্রেশন")}</span>}
      </div>);
  if (mode === "controls" && applicant) return null;
  if (mode === "auto" && !applicant) return <div className="rounded-xl border-2 border-border bg-card p-3">{badges}</div>;
  const showInfo = mode === "auto";
  const paid = !!member.access.subscription_end || st === "active" || st === "soon";
  const planCard = (k: "full" | "market") => { const on = plan[k]; return <button type="button" disabled={work === "scope"} aria-pressed={on} onClick={() => void setPlan({ ...plan, [k]: !on })} className={cn("flex items-start justify-between gap-3 rounded-xl border-2 p-3 text-left transition", on ? "border-primary bg-card shadow-sm" : "border-border bg-card/60 opacity-80")}><span><b className="block">{k === "full" ? "পুরো অ্যাপ" : "বাজারদর অ্যাড-অন"}</b><span className="block text-xs text-muted-foreground">{k === "full" ? "সব হিসাব, কোটেশন, অর্ডার, নোট, ব্যাকআপ" : "কাগজ, প্লেট, লেমিনেশনের হালনাগাদ দাম"}</span></span><span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold", on ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")}>{on ? "চালু" : "বন্ধ"}</span></button>; };

  return (
    <div className="space-y-3 rounded-xl border-2 border-border bg-card p-4">
      {badges}
      <p className="text-sm text-muted-foreground">{help[st]}</p>
      {!member.is_admin && <div className="flex flex-wrap items-center gap-2">
        {mode === "auto" && <Button type="button" size="sm" onClick={onMoney}><Wallet className="h-4 w-4" />সদস্য করুন (টাকা পেয়েছি)</Button>}
        {!manualHold && !paid && <span className="flex items-center gap-1"><Input value={days} onChange={e => setDays(e.target.value.replace(/[^0-9]/g, ""))} inputMode="numeric" aria-label="ট্রায়ালের দিন" className="h-9 w-16" /><Button type="button" size="sm" variant="outline" disabled={work === "trial"} onClick={trial}>{work === "trial" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Timer className="h-4 w-4" />}দিনের ট্রায়াল দিন</Button></span>}
        {!manualHold && !paid && trialEnd && <span className="flex items-center gap-1 text-sm">ট্রায়াল:<Button type="button" size="sm" variant="outline" disabled={work === "shift"} onClick={() => void shift(-1)}>− ১ দিন</Button><Button type="button" size="sm" variant="outline" disabled={work === "shift"} onClick={() => void shift(1)}>+ ১ দিন</Button></span>}
        {ver && !ver.confirmed && <Button type="button" size="sm" variant="outline" disabled={work === "mail"} onClick={resend}>{work === "mail" ? <Loader2 className="h-4 w-4 animate-spin" /> : <MailCheck className="h-4 w-4" />}যাচাইয়ের ইমেইল আবার পাঠান</Button>}
        {applicant && mode === "auto" && <Button type="button" size="sm" variant="destructive" disabled={work === "del"} onClick={removeApplicant}>{work === "del" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}আবেদন বাতিল / মুছুন</Button>}
      </div>}
      {!member.is_admin && <div className="space-y-2 rounded-xl border-2 border-primary/30 bg-primary/5 p-3">
        <p className="text-sm font-bold">প্ল্যান — এখন আছে: <span className="text-primary">{planText}</span></p>
        <div className="grid gap-2 sm:grid-cols-2">{planCard("full")}{planCard("market")}</div>
        <p className="text-xs text-muted-foreground">যিনি পুরো অ্যাপের টাকা দিয়েছেন তাকে "পুরো অ্যাপ" চালু করুন। যিনি বাজারদরের টাকাও দিয়েছেন, তার জন্য "বাজারদর"ও চালু করুন। দুটো আলাদা — যেকোনো সময় চালু/বন্ধ করা যায়।</p>
      </div>}
      {!member.is_admin && <div className="border-t border-border pt-3"><Button type="button" size="sm" variant={manualHold ? "default" : "destructive"} disabled={busy} onClick={onHold}>{manualHold ? <><PlayCircle className="h-4 w-4" />হোল্ড তুলুন</> : <><PauseCircle className="h-4 w-4" />হোল্ড করুন (কাজ বন্ধ)</>}</Button></div>}
      {showInfo && <p data-no-tx className="text-sm"><span className="text-muted-foreground">প্রথম ডিভাইস / IP: </span>{dev ? <b>{[dev.label, dev.last_ip, dev.last_place, new Date(dev.first_seen).toLocaleString("en-GB")].filter(Boolean).join(" · ")}</b> : <span className="text-muted-foreground">এখনো লগইন করেননি</span>}</p>}
      {showInfo && signup && <dl data-no-tx className="grid gap-x-4 gap-y-1 rounded-lg border border-border bg-muted/40 p-3 text-sm sm:grid-cols-2"><dt className="col-span-full text-xs font-bold text-muted-foreground">আবেদনের ফর্মে যা দিয়েছেন</dt>{([["ব্যবসা", signup.business], ["দেশ", signup.country], ["শহর", signup.city], ["ঠিকানা", [signup.address, signup.zip].filter(Boolean).join(", ")], ["ফোন", signup.phone], ["প্ল্যান", signup.plan], ["আবেদনের সময়", new Date(signup.created_at).toLocaleString("en-GB")]] as const).filter(([, v]) => v).map(([k, v]) => <div key={k}><span className="text-muted-foreground">{k}: </span><b className="break-words">{v}</b></div>)}</dl>}
    </div>
  );
}

export function planLabel(p: { full: boolean; market: boolean }) {
  return p.full && p.market ? "পুরো অ্যাপ + বাজারদর" : p.full ? "শুধু পুরো অ্যাপ" : "শুধু বাজারদর";
}
