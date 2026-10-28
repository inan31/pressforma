import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { BadgeCheck, Clock, AlertTriangle, PauseCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { accessKind, dhakaTime } from "@/lib/accessMessage";
import ContactChooser from "@/components/account/ContactChooser";
import { planLabel } from "@/components/admin/MemberStatusCard";

/** Member's own plan: main app + market add-on, trial/subscription, end date and days left, plus cancel request. */
export default function MyPlanCard({ bn = true, showPlansLink = true }: { bn?: boolean; showPlansLink?: boolean }) {
  const { user, access, isAdmin } = useAuth();
  const [pending, setPending] = useState<boolean | null>(null);
  useEffect(() => { if (user) void supabase.from("subscription_cancel_requests").select("id").eq("user_id", user.id).eq("status", "pending").maybeSingle().then(({ data }) => setPending(!!data)); }, [user]);
  if (!user || !access || isAdmin) return null;
  const kind = accessKind(access);
  const plan = planLabel({ full: access.app_full !== false, market: !!access.addon_market });
  const end = kind === "trial" ? access.trial_ends_at : access.subscription_end;
  const left = end ? Math.ceil((Date.parse(end.length === 10 ? end + "T23:59:59+06:00" : end) - Date.now()) / 86400000) : null;
  const state = { trial: bn ? "ফ্রি ট্রায়াল চলছে" : "Free trial", ok: bn ? "সাবস্ক্রিপশন চালু" : "Subscription active", expired: bn ? "সাবস্ক্রিপশনের মেয়াদ শেষ" : "Subscription expired", trial_over: bn ? "ট্রায়াল শেষ" : "Trial ended", pending: bn ? "সাবস্ক্রিপশন বাকি" : "Subscription pending", hold: bn ? "সেবা স্থগিত" : "On hold" }[kind];
  const paid = kind === "ok" && !!access.subscription_end;
  async function cancel() {
    if (!window.confirm(bn ? "সাবস্ক্রিপশন বাতিলের অনুরোধ পাঠাবেন? চলতি মেয়াদ শেষ পর্যন্ত সেবা চলবে, এরপর নবায়ন হবে না।" : "Request subscription cancellation? Service continues until the current period ends and will not renew.")) return;
    const { error } = await supabase.from("subscription_cancel_requests").insert({ user_id: user!.id });
    if (error) return toast.error(bn ? "অনুরোধ পাঠানো যায়নি" : "Could not send request");
    setPending(true); toast.success(bn ? "বাতিলের অনুরোধ পাঠানো হয়েছে" : "Cancellation request sent");
  }
  const tone = kind === "ok" ? "border-success/50 bg-success/5" : kind === "trial" ? "border-primary/50 bg-primary/5" : kind === "pending" ? "border-warning/60 bg-warning/10" : "border-destructive/50 bg-destructive/5";
  const Icon = kind === "ok" ? BadgeCheck : kind === "trial" ? Clock : kind === "hold" ? PauseCircle : AlertTriangle;
  const hint = {
    ok: bn ? "সব কাজ চালু আছে।" : "Everything is available.",
    trial: bn ? "ট্রায়ালে সব কাজ খোলা। চালু রাখতে আগেই একটি প্ল্যান নিন।" : "All features are open during the trial. Pick a plan to keep going.",
    trial_over: bn ? "পুরোনো কাজ দেখা যাবে; নতুন কাজ করতে প্ল্যান নিন।" : "Saved work stays viewable; choose a plan to work again.",
    expired: bn ? "পুরোনো কাজ দেখা যাবে; নবায়ন করলে আবার সব চালু হবে।" : "Saved work stays viewable; renew to continue.",
    pending: bn ? "অ্যাকাউন্ট চালু হবে সাবস্ক্রিপশন সম্পন্ন হলে। আপনার তথ্য নিরাপদ আছে।" : "Your account opens once your subscription is complete. Your data is safe.",
    hold: bn ? "অ্যাকাউন্ট সাময়িক বন্ধ, তথ্য নিরাপদ আছে। জানতে যোগাযোগ করুন।" : "Your account is paused; your data is safe. Please contact us.",
  }[kind];
  const fmt = (d: string) => new Date(d).toLocaleDateString("en-GB");
  const endTxt = (e: string) => e.length === 10 ? `${fmt(e)}, 11:59 pm` : dhakaTime(e);
  const trialish = kind === "trial" || kind === "trial_over" || (kind === "pending" && !access.subscription_end);
  const renewed = (access as { subscription_start?: string | null }).subscription_start;
  const rows: [string, string][] = [
    [bn ? "প্ল্যানের ধরন" : "Plan type", trialish ? (bn ? "ট্রায়াল" : "Trial") : plan],
    [bn ? "সদস্য হয়েছিলেন" : "Member since", fmt(access.started_at)],
    [bn ? "সর্বশেষ নবায়ন" : "Last renewal", !trialish && renewed ? fmt(renewed) : "—"],
    [bn ? "মেয়াদ শেষ" : "Expires", end ? endTxt(end) : "—"],
    [bn ? "বাকি" : "Left", (() => { if (!end || left == null || left < 0) return "—"; const ms = Date.parse(end.length === 10 ? end + "T23:59:59+06:00" : end) - Date.now(); if (ms <= 0) return "—"; const d = Math.floor(ms / 86400000), h = Math.floor((ms % 86400000) / 3600000); if (d === 0) return bn ? `${Math.max(1, h)} ঘণ্টা` : `${Math.max(1, h)} hour(s)`; return bn ? `${d} দিন${h ? ` ${h} ঘণ্টা` : ""}` : `${d} day(s)${h ? ` ${h} h` : ""}`; })()],
  ];
  return (
    <section data-ro-ok className={`rounded-2xl border-2 p-4 text-sm ${tone}`}>
      <div className="flex items-start gap-3"><Icon className="mt-0.5 h-6 w-6 shrink-0 text-primary" /><div><p className="text-xs text-muted-foreground">{bn ? "আপনার অ্যাকাউন্ট" : "Your account"}</p><p className="text-lg font-bold">{state}</p><p className="text-muted-foreground">{hint}</p></div></div>
      <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">{rows.map(([k, v]) => <div key={k} className="rounded-lg bg-background/70 p-2"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-bold" data-no-tx>{v}</dd></div>)}</dl>
      <div className="mt-3 flex flex-wrap gap-2">
        {showPlansLink && kind !== "hold" && <Button asChild size="sm"><Link to="/plans">{bn ? "প্ল্যান ও দাম" : "Plans & pricing"}</Link></Button>}
        <ContactChooser bn={bn} />
        {paid && (pending ? <span className="rounded-lg bg-warning/15 px-3 py-1.5 font-semibold">{bn ? "বাতিলের অনুরোধ পাঠানো হয়েছে" : "Cancellation requested"}</span>
          : pending === false && <Button size="sm" variant="outline" onClick={cancel}>{bn ? "সাবস্ক্রিপশন বাতিলের অনুরোধ" : "Request cancellation"}</Button>)}
      </div>
    </section>
  );
}
