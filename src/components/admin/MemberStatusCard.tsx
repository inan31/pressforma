import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, MailCheck, PauseCircle, PlayCircle, Timer, Trash2, Wallet } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminCall, type Customer } from "@/lib/admin";
import { memberState, STATE_LABEL_EN, STATE_TONE } from "@/lib/memberState";
import { cn } from "@/lib/utils";
import { addDays, daysBetween, todayLocal } from "@/lib/dateMath";

type Signup = { business: string; country: string; city: string; address: string; zip: string; phone: string; plan: string; region: string; created_at: string };
const toneCls = { ok: "border-success bg-success/10 text-success", warn: "border-warning bg-warning/10 text-warning", danger: "border-destructive bg-destructive/10 text-destructive", muted: "border-border bg-muted text-muted-foreground" };

/** One clear account state for a member plus the only actions that change it: trial, payment, hold, re-send verification. */
export default function MemberStatusCard({ mode = "auto", member, busy, onHold, onMoney, onChanged, onDeleted }: { mode?: "auto" | "controls"; member: Customer; busy: boolean; onHold: () => void; onMoney: () => void; onChanged: () => void; onDeleted?: () => void }) {
  const [ver, setVer] = useState<{ confirmed: boolean; trial_ends_at: string | null } | null>(null);
  const [signup, setSignup] = useState<Signup | null>(null);
  const [days, setDays] = useState("3");
  const [hours, setHours] = useState("0");
  const [work, setWork] = useState("");
  const [n, setN] = useState(0);
  const [plan, setPlanState] = useState<{ full: boolean; market: boolean }>({ full: true, market: false });
  const [afterManual, setAfterManual] = useState(false);
  const [dev, setDev] = useState<{ label: string; last_ip: string; last_place: string; first_seen: string } | null>(null);
  useEffect(() => {
    let live = true;
    void supabase.rpc("admin_email_status", { p_ids: [member.id] }).then(({ data }) => { if (live) setVer((data as { confirmed: boolean; trial_ends_at: string | null }[] | null)?.[0] ?? { confirmed: true, trial_ends_at: null }); });
    void supabase.from("intl_signups").select("business,country,city,address,zip,phone,plan,region,created_at").eq("user_id", member.id).maybeSingle().then(({ data }) => { if (live) setSignup(data as Signup | null); });
    void supabase.from("account_access").select("app_full,addon_market").eq("user_id", member.id).maybeSingle().then(({ data }) => { if (live && data) setPlanState({ full: !!data.app_full, market: !!data.addon_market }); });
    void supabase.from("user_devices").select("label,last_ip,last_place,first_seen").eq("user_id", member.id).order("first_seen", { ascending: true }).limit(1).maybeSingle().then(({ data }) => { if (live) setDev(data as typeof dev); });
    void supabase.from("site_pages").select("data").eq("slug", "trial-rules").maybeSingle().then(({ data }) => { if (live) setRules((data?.data as Record<string, string> | null) ?? {}); });
    return () => { live = false; };
  }, [member.id, n]);

  const [phoneAt, setPhoneAt] = useState<string | null | undefined>(undefined);
  useEffect(() => { let live = true; void supabase.from("profiles").select("phone_verified_at").eq("id", member.id).maybeSingle().then(({ data }) => { if (live) setPhoneAt((data as { phone_verified_at: string | null } | null)?.phone_verified_at ?? null); }); return () => { live = false; }; }, [member.id, n]);
  const [rules, setRules] = useState<Record<string, string>>({});
  useEffect(() => { setAfterManual(rules[`${signup?.region === "intl" ? "intl" : "bd"}_after`] === "manual"); }, [rules, signup]);
  const trialEnd = ver?.trial_ends_at ?? member.access.trial_ends_at ?? null;
  const st = memberState({ isAdmin: member.is_admin, emailOk: ver?.confirmed ?? true, status: member.access.status, holdReason: member.access.hold_reason, trialEnd, subEnd: member.access.subscription_end });
  const manualHold = st === "hold";
  const extra = st === "trial" && trialEnd ? ` · until ${new Date(trialEnd).toLocaleDateString("en-GB")}` : (st === "active" || st === "soon") && member.access.subscription_end ? ` · until ${member.access.subscription_end}` : "";
  const help: Record<string, string> = {
    unverified: "Email not verified yet — member cannot save changes. Resend the verification email if needed.",
    new: "Email verified, not paid yet. Click 'Activate Member (Paid)' once payment arrives, or grant a trial.",
    trial: "Full access during trial. Click 'Activate Member (Paid)' once payment arrives.",
    trial_over: afterManual ? "Trial ended, unpaid — per rules, access continues until you manually place on hold." : "Trial ended, unpaid — read-only access. Activate once payment arrives.",
    active: "Subscription active — full access enabled.", soon: "Subscription expiring soon — remind the member to renew.",
    expired: "Subscription expired — read-only access. Extend dates once payment arrives.",
    hold: "Manually placed on hold — read-only access.", admin: "Admin — always active.",
  };

  const [act, setAct] = useState<{ start: string; days: string; end: string; amount: string; note: string; plan: string } | null>(null);
  async function activate() {
    if (!act?.start || !act.end || act.end < act.start) return toast.error("Enter valid start and end dates");
    setWork("act");
    const { error } = await supabase.rpc("admin_activate_member" as never, { p_user: member.id, p_start: act.start, p_end: act.end, p_amount: Number(act.amount) || 0, p_note: act.note.trim(), p_plan: act.plan } as never);
    setWork("");
    if (error) return toast.error("Could not activate member");
    toast.success("Member activated — moved to Users list");
    setAct(null); onChanged(); onDeleted?.();
  }
  async function trial() {
    const d = Number(days || 0), h = Number(hours || 0);
    if (!Number.isFinite(d) || d < 0 || d > 365) return toast.error("Enter between 0 and 365 days");
    if (!Number.isFinite(h) || h < 0 || h > 23) return toast.error("Enter between 0 and 23 hours");
    setWork("trial");
    const { error } = await supabase.rpc("admin_grant_trial_hours", { p_user: member.id, p_days: d, p_hours: h });
    setWork("");
    if (error) return toast.error("Could not update trial");
    const label = [d ? `${d} day(s)` : "", h ? `${h} hour(s)` : ""].filter(Boolean).join(" ");
    toast.success(label ? `Trial granted: ${label}` : "Trial cleared");
    setN(x => x + 1); onChanged();
  }
  const applicant = !!signup && !member.is_admin && !member.access.subscription_end;
  async function setPlan(next: { full: boolean; market: boolean }) {
    if (!next.full && !next.market) return toast.error("Keep at least one plan enabled");
    setWork("scope");
    const { error } = await supabase.rpc("admin_set_plan", { p_user: member.id, p_full: next.full, p_market: next.market });
    setWork("");
    if (error) return toast.error("Could not update plan");
    setPlanState(next); toast.success("Plan updated");
  }
  async function removeApplicant() {
    if (!window.confirm(`Delete application and account for ${member.full_name || member.email}? This cannot be undone.`)) return;
    setWork("del");
    try { await adminCall("delete-applicant", { id: member.id }); toast.success("Application deleted"); onDeleted?.(); }
    catch (e) { toast.error((e as Error).message); } finally { setWork(""); }
  }
  async function resend() {
    setWork("mail");
    const { error } = await supabase.auth.resend({ type: "signup", email: member.email, options: { emailRedirectTo: `${window.location.origin}/verified` } });
    setWork("");
    if (error) toast.error(/rate|seconds/i.test(error.message) ? "Please wait a moment and try again" : "Could not send email"); else toast.success("Verification email resent");
  }

  const planText = planLabel(plan, true);
  const badges = (
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn("rounded-full border-2 px-3 py-1 text-sm font-bold", toneCls[STATE_TONE[st]])}>{STATE_LABEL_EN[st]}{extra}</span>
        {ver && st !== "unverified" && <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", ver.confirmed ? "bg-success/15 text-success" : "bg-warning/20 text-warning")}>{ver.confirmed ? "Email verified" : "Email unverified"}</span>}
        {!member.is_admin && phoneAt !== undefined && <span title={phoneAt ? new Date(phoneAt).toLocaleString("en-GB") : undefined} className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", phoneAt ? "bg-success/15 text-success" : "bg-warning/20 text-warning")}>{phoneAt ? "Phone verified" : "Phone unverified"}</span>}
        {!member.is_admin && <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">Plan: {planText}</span>}
        {signup && <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold">{applicant ? (signup.region === "intl" ? "International Application" : "Bangladesh Application") : (signup.region === "intl" ? "International Registration" : "Bangladesh Registration")}</span>}
      </div>);
  if (mode === "controls" && applicant) return null;
  if (mode === "auto" && !applicant) return <div className="rounded-xl border-2 border-border bg-card p-3">{badges}</div>;
  const showInfo = mode === "auto";
  const paid = !!member.access.subscription_end || st === "active" || st === "soon";

  return (
    <div className="space-y-3 rounded-xl border-2 border-border bg-card p-4">
      {badges}
      <p className="text-sm text-muted-foreground">{help[st]}</p>
      {!member.is_admin && <div className="flex flex-wrap items-center gap-2">
        {mode === "auto" && <Button type="button" size="sm" onClick={() => { const t = todayLocal(); setAct(act ? null : { start: t, days: "30", end: addDays(t, 30), amount: "", note: "", plan: (member.access as { addon_market?: boolean }).addon_market ? ((member.access as { app_full?: boolean }).app_full === false ? "market" : "both") : "app" }); }}><Wallet className="h-4 w-4" />Activate Member (Paid)</Button>}
        {!manualHold && !paid && <span className="flex items-center gap-1"><Input value={days} onChange={e => setDays(e.target.value.replace(/[^0-9]/g, ""))} inputMode="numeric" aria-label="Trial days" className="h-9 w-16" /><span className="text-sm">d</span><Input value={hours} onChange={e => { const v = e.target.value.replace(/[^0-9]/g, ""); setHours(v && Number(v) > 23 ? "23" : v); }} inputMode="numeric" aria-label="Trial hours" className="h-9 w-14" /><span className="text-sm">h</span><Button type="button" size="sm" variant="outline" disabled={work === "trial"} onClick={trial}>{work === "trial" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Timer className="h-4 w-4" />}Grant Trial</Button></span>}
        {ver && !ver.confirmed && <Button type="button" size="sm" variant="outline" disabled={work === "mail"} onClick={resend}>{work === "mail" ? <Loader2 className="h-4 w-4 animate-spin" /> : <MailCheck className="h-4 w-4" />}Resend Verification Email</Button>}
        {mode === "auto" && <Button type="button" size="sm" variant={manualHold ? "destructive" : "success"} disabled={busy} onClick={onHold}>{manualHold ? <><PlayCircle className="h-4 w-4" />Remove Hold</> : <><PauseCircle className="h-4 w-4" />Place on Hold</>}</Button>}
        {applicant && mode === "auto" && <Button type="button" size="sm" variant="destructive" disabled={work === "del"} onClick={removeApplicant}>{work === "del" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}Delete Application</Button>}
      </div>}
      {act && <div className="grid gap-2 rounded-xl border-2 border-success bg-success/5 p-3 sm:grid-cols-[1fr_6rem_1fr] lg:grid-cols-[1fr_6rem_1fr_1fr_2fr_auto] sm:items-end">
        <label className="text-sm font-semibold">Start Date<Input type="date" value={act.start} onChange={e => { const st = e.target.value; const d = Number(act.days); setAct({ ...act, start: st, end: st && d > 0 ? addDays(st, d) : act.end }); }} /></label>
        <label className="text-sm font-semibold">Days<Input inputMode="numeric" placeholder="Optional" value={act.days} onChange={e => { const v = e.target.value.replace(/[^0-9]/g, "").slice(0, 4); const d = Number(v); setAct({ ...act, days: v, end: act.start && d > 0 ? addDays(act.start, d) : act.end }); }} /></label>
        <label className="text-sm font-semibold">End Date<Input type="date" value={act.end} onChange={e => { const en = e.target.value; const d = daysBetween(act.start, en); setAct({ ...act, end: en, days: d != null && d > 0 ? String(d) : "" }); }} /></label>
        <label className="text-sm font-semibold">Plan<select className="flex h-10 w-full rounded-md border border-input bg-background px-2 text-sm" value={act.plan} onChange={e => setAct({ ...act, plan: e.target.value })}><option value="app">Full App</option><option value="market">Market Rates Only</option><option value="both">Both (App + Market Rates)</option></select></label>
        <label className="text-sm font-semibold">Payment Note<Input maxLength={2000} placeholder="e.g. Paid 500 via bKash" value={act.note} onChange={e => setAct({ ...act, note: e.target.value })} /></label>
        <Button type="button" disabled={work === "act"} onClick={() => void activate()}>{work === "act" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Confirm & Activate</Button>
      </div>}
      {showInfo && <p data-no-tx className="text-sm"><span className="text-muted-foreground">First Device / IP: </span>{dev ? <b>{[dev.label, dev.last_ip, dev.last_place, new Date(dev.first_seen).toLocaleString("en-GB")].filter(Boolean).join(" · ")}</b> : <span className="text-muted-foreground">Has not signed in yet</span>}</p>}
      {showInfo && signup && <dl data-no-tx className="grid gap-x-4 gap-y-1 rounded-lg border border-border bg-muted/40 p-3 text-sm sm:grid-cols-2"><dt className="col-span-full text-xs font-bold text-muted-foreground">Registration Form Details</dt>{([["Business", signup.business], ["Country", signup.country], ["City", signup.city], ["Address", [signup.address, signup.zip].filter(Boolean).join(", ")], ["Phone", signup.phone], ["Plan", signup.plan], ["Applied At", new Date(signup.created_at).toLocaleString("en-GB")]] as const).filter(([, v]) => v).map(([k, v]) => <div key={k}><span className="text-muted-foreground">{k}: </span><b className="break-words">{v}</b></div>)}</dl>}
    </div>
  );
}

export function planLabel(p: { full: boolean; market: boolean }, en = false) {
  if (en) return p.full && p.market ? "Full App + Market Rates" : p.full ? "Full App Only" : "Market Rates Only";
  return p.full && p.market ? "পুরো অ্যাপ + বাজারদর" : p.full ? "শুধু পুরো অ্যাপ" : "শুধু বাজারদর";
}

/** Plan switches (full app / market add-on) for the member's account-control section. */
export function PlanBox({ id }: { id: string }) {
  const [plan, setP] = useState<{ full: boolean; market: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { void supabase.from("account_access").select("app_full,addon_market").eq("user_id", id).maybeSingle().then(({ data }) => setP({ full: !!data?.app_full, market: !!data?.addon_market })); }, [id]);
  if (!plan) return null;
  async function set(next: { full: boolean; market: boolean }) {
    if (!next.full && !next.market) return toast.error("Keep at least one plan enabled");
    setBusy(true);
    const { error } = await supabase.rpc("admin_set_plan", { p_user: id, p_full: next.full, p_market: next.market });
    setBusy(false);
    if (error) return toast.error("Could not update plan");
    setP(next); toast.success("Plan updated");
  }
  const card = (k: "full" | "market") => { const on = plan[k]; return <button key={k} type="button" disabled={busy} aria-pressed={on} onClick={() => void set({ ...plan, [k]: !on })} className={cn("flex items-start justify-between gap-3 rounded-xl border-2 p-3 text-left transition", on ? "border-primary bg-card shadow-sm" : "border-border bg-card/60 opacity-80")}><span><b className="block">{k === "full" ? "Full App" : "Market Rates Add-on"}</b><span className="block text-xs text-muted-foreground">{k === "full" ? "All calculators, quotations, orders, notes, backup" : "Updated paper, plate, and lamination rates"}</span></span><span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold", on ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")}>{on ? "ON" : "OFF"}</span></button>; };
  return <div className="space-y-2 rounded-xl border-2 border-primary/30 bg-primary/5 p-3">
    <p className="text-sm font-bold">Plan — Current: <span className="text-primary">{planLabel(plan, true)}</span></p>
    <div className="grid gap-2 sm:grid-cols-2">{card("full")}{card("market")}</div>
    <p className="text-xs text-muted-foreground">Enable "Full App" for members who paid for the main app. Enable "Market Rates Add-on" as well if they paid for market rates.</p>
  </div>;
}
