import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { BadgeCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { accessKind, dhakaTime } from "@/lib/accessMessage";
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
  return (
    <section data-ro-ok className="rounded-2xl border-2 border-primary/40 bg-primary/5 p-4 text-sm">
      <p className="flex items-center gap-2 text-base font-bold"><BadgeCheck className="h-5 w-5 text-primary" />{bn ? "আপনার বর্তমান প্ল্যান" : "Your current plan"}: <span className="text-primary">{plan}</span></p>
      <p className="mt-1"><b>{state}</b>{end && <> · {bn ? "শেষ" : "ends"}: <b data-no-tx>{kind === "trial" ? dhakaTime(end) : new Date(end).toLocaleDateString("en-GB")}</b></>}{left != null && left >= 0 && <> · {bn ? `আর ${left} দিন বাকি` : `${left} day(s) left`}</>}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {showPlansLink && <Button asChild size="sm"><Link to="/plans">{bn ? "প্ল্যান ও দাম" : "Plans & pricing"}</Link></Button>}
        {paid && (pending ? <span className="rounded-lg bg-warning/15 px-3 py-1.5 font-semibold">{bn ? "বাতিলের অনুরোধ পাঠানো হয়েছে" : "Cancellation requested"}</span>
          : pending === false && <Button size="sm" variant="outline" onClick={cancel}>{bn ? "সাবস্ক্রিপশন বাতিলের অনুরোধ" : "Request cancellation"}</Button>)}
      </div>
    </section>
  );
}
