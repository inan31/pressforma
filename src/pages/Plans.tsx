import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Check, ArrowRight, ArrowLeft, ShieldCheck, Globe2, Headphones, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import AuthShell from "@/components/auth/AuthShell";
import { usePlans, curSign, type Plan, type Region } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import MyPlanCard from "@/components/account/MyPlanCard";

const cycle = (p: Plan) => /year|annual/i.test(p.per) ? "year" : /month/i.test(p.per) ? "month" : "any";

export default function Plans() {
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const [mine, setMine] = useState<Region | null>(null);
  // Signed-in members only see their own country's plans (Bangladesh = ৳, everyone else = $).
  useEffect(() => { if (!user) { setMine(null); return; } void supabase.from("profiles").select("country").eq("id", user.id).maybeSingle().then(async ({ data }) => {
    let c = data?.country || "";
    if (!c) { const { data: s } = await supabase.from("intl_signups").select("region").eq("user_id", user.id).maybeSingle(); if (s) { setMine(s.region === "intl" ? "intl" : "bd"); return; } }
    setMine(!c || /^bangladesh$/i.test(c.trim()) ? "bd" : "intl"); }); }, [user]);
  const region: Region = mine ?? (params.get("region") === "bd" ? "bd" : "intl");
  const bd = region === "bd";
  const all = usePlans(region);
  const navigate = useNavigate();
  const hasBoth = all.some(p => cycle(p) === "year") && all.some(p => cycle(p) === "month");
  const [bill, setBill] = useState<"month" | "year">("year");
  const shown = hasBoth && all.filter(p => cycle(p) === bill || cycle(p) === "any").length > 1 ? all.filter(p => cycle(p) === bill || cycle(p) === "any") : all;
  const featured = shown.findIndex(p => p.badge) >= 0 ? shown.findIndex(p => p.badge) : Math.floor(shown.length / 2);

  return (
    <AuthShell right={user ? undefined : <Button asChild variant="outline" size="sm" className="rounded-full border-2 font-bold"><Link to="/auth">Sign in</Link></Button>}>
      <div lang={bd ? "bn" : "en"} className="plans-bg relative left-1/2 -my-8 w-screen -translate-x-1/2 px-[max(1rem,calc((100vw-72rem)/2+1rem))] py-12 sm:-my-12 sm:py-16">
        <button type="button" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))} className="mb-6 inline-flex items-center gap-1.5 rounded-full border-2 border-border bg-surface px-3 py-1.5 text-sm font-bold hover:border-navbar hover:text-navbar"><ArrowLeft className="h-4 w-4" />Back</button>
        <div className="mx-auto max-w-2xl text-center">
          {user && <div className="mx-auto mb-6 max-w-xl text-left"><MyPlanCard bn={bd} showPlansLink={false} /></div>}
          {!user && <div role="tablist" className="mx-auto inline-flex rounded-full border-2 border-navbar/30 bg-surface p-1">
            {(["bd", "intl"] as const).map(k => <button key={k} role="tab" aria-selected={region === k} onClick={() => setParams({ region: k }, { replace: true })} className={cn("rounded-full px-5 py-2 text-sm font-bold", region === k ? "bg-navbar text-navbar-foreground" : "text-muted-foreground")}>{k === "bd" ? "বাংলাদেশ" : "International"}</button>)}
          </div>}
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">{bd ? "আপনার প্ল্যান বেছে নিন" : "Choose your plan"}</h1>
          <p className="mt-3 text-lg text-muted-foreground">{bd ? "সব হিসাবের টুল এক অ্যাকাউন্টে। সহজ ও সাশ্রয়ী।" : "Every costing tool in one account. Affordable and simple."}</p>
          {hasBoth && <div role="tablist" className="mx-auto mt-7 inline-flex rounded-full border-2 border-border bg-surface p-1 shadow-sm">
            {(["year", "month"] as const).map(k => <button key={k} role="tab" aria-selected={bill === k} onClick={() => setBill(k)} className={cn("flex items-center gap-2 rounded-full px-5 py-2 text-sm font-bold transition", bill === k ? "bg-navbar text-navbar-foreground shadow" : "text-muted-foreground")}>{k === "year" ? "Bill yearly" : "Bill monthly"}{k === "year" && <span className={cn("rounded-full px-2 py-0.5 text-[10px]", bill === k ? "bg-accent text-accent-foreground" : "bg-accent/15 text-accent")}>SAVE</span>}</button>)}
          </div>}
        </div>

        {!shown.length && <p className="mx-auto mt-12 max-w-md rounded-2xl border-2 border-border bg-surface p-6 text-center font-semibold">{bd ? "প্ল্যানের দাম জানতে WhatsApp-এ যোগাযোগ করুন।" : "Plans coming soon."}</p>}
        <div className={cn("mx-auto mt-12 grid max-w-5xl items-stretch gap-6", shown.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2 max-w-3xl")}>
          {shown.map((p, i) => {
            const hot = i === featured;
            return (
              <article key={p.id} className={cn("relative flex flex-col overflow-hidden rounded-3xl border-2 bg-surface p-7 shadow-[var(--shadow-card)] transition hover:-translate-y-1", hot ? "border-navbar shadow-2xl md:-my-3 md:pt-12" : "border-border")}>
                {hot && <span className="absolute inset-x-0 top-0 bg-navbar py-1.5 text-center text-xs font-bold text-navbar-foreground"><Sparkles className="mr-1 inline h-3.5 w-3.5" />{p.badge || "Recommended for you"}</span>}
                <span aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full border-[14px] border-navbar/5" />
                <h2 className="text-2xl font-bold">{p.name}</h2>
                <p className="mt-1 min-h-[2.5rem] text-sm text-muted-foreground">{p.note}</p>
                <p className="mt-5 flex items-end gap-1"><span className="text-5xl font-extrabold tracking-tight">{curSign(p)}{p.price}</span><span className="pb-1.5 font-semibold text-muted-foreground">{p.per}</span></p>
                <div className="my-6 h-px bg-border" />
                <p className="text-sm font-bold">{bd ? "যা যা পাবেন:" : "What's included:"}</p>
                <ul className="mt-3 flex-1 space-y-3 text-sm">{p.features.map(f => <li key={f} className="flex gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-navbar" />{f}</li>)}</ul>
                <Button asChild size="lg" className={cn("mt-7 h-12 rounded-xl font-bold", hot ? "bg-none bg-navbar text-navbar-foreground hover:bg-navbar/90" : "bg-none border-2 border-border bg-surface-2 text-foreground hover:bg-muted")}><Link to={`/register?plan=${p.id}&region=${region}`}>{bd ? "এই প্ল্যান নিন" : "Get started"}<ArrowRight className="h-4 w-4" /></Link></Button>
              </article>
            );
          })}
        </div>

        {bd && shown.length > 1 && <p className="mx-auto mt-8 max-w-3xl rounded-2xl border-2 border-navbar/30 bg-surface p-4 text-center font-semibold">দুটো একসাথে নিলে: পুরো অ্যাপ + বাজারদর = মাসে {shown.reduce((a, p) => a + Number(p.price || 0), 0)} টাকা। বাজারদর আলাদাও নেওয়া যায়।</p>}
        {bd && <section className="mx-auto mt-12 max-w-4xl"><h2 className="text-center text-2xl font-bold">কীভাবে চালু করবেন</h2><ol className="mt-6 grid gap-4 sm:grid-cols-3">{["রেজিস্ট্রেশন করে ইমেইল যাচাই করুন", "বিকাশ, নগদ বা ব্যাংকে টাকা পাঠান", "WhatsApp-এ লেনদেন নম্বর জানান — অল্প সময়ে চালু"].map((t, i) => <li key={t} className="rounded-2xl border-2 border-border bg-surface p-5"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-navbar font-bold text-navbar-foreground">{i + 1}</span><p className="mt-3 font-semibold">{t}</p></li>)}</ol></section>}
        <section className="mx-auto mt-12 max-w-3xl space-y-3"><h2 className="text-center text-2xl font-bold">{bd ? "সাধারণ প্রশ্ন" : "Questions"}</h2>{(bd ? [["টাকা কীভাবে দেব?", "বিকাশ, নগদ বা ব্যাংকে পাঠিয়ে WhatsApp-এ জানালেই হবে।"], ["কখন চালু হবে?", "টাকা পাওয়ার পর সাধারণত একই দিনে চালু করে দেওয়া হয়।"], ["বাজারদর কি আলাদা নিতে হয়?", "হ্যাঁ, বাজারদর একটি আলাদা সেবা। চাইলে পুরো অ্যাপের সাথে বা পরে যোগ করতে পারেন।"], ["বন্ধ করা যায়?", "যেকোনো সময় বন্ধ করতে পারেন; পরের মাসে আর টাকা দিতে হবে না।"]] : [["How do I pay?", "Register, then contact us and we will share the payment options."], ["When does it activate?", "Usually the same day your payment is received."], ["Can I cancel?", "Yes, any time. You will not be charged for the next period."]]).map(([q, a]) => <details key={q} className="rounded-2xl border-2 border-border bg-surface p-4"><summary className="cursor-pointer font-bold">{q}</summary><p className="mt-2 text-sm text-muted-foreground">{a}</p></details>)}</section>
        <div className="mx-auto mt-12 grid max-w-4xl gap-3 text-sm sm:grid-cols-3">{([[ShieldCheck, "Secure online payment"], [Globe2, "Use from any country"], [Headphones, "Email & WhatsApp support"]] as const).map(([Icon, t]) => <div key={t} className="flex items-center gap-3 rounded-2xl border-2 border-border bg-surface px-4 py-3 font-semibold"><Icon className="h-5 w-5 text-navbar" />{t}</div>)}</div>
        <p className="mt-6 text-center text-sm text-muted-foreground">{bd ? "সরাসরি কথা বলতে চান? " : "Prefer to talk first? "}<Link to="/auth" className="font-bold text-navbar hover:underline">{bd ? "WhatsApp/ইমেইলে যোগাযোগ করুন" : "Contact us on WhatsApp or email"}</Link></p>
      </div>
    </AuthShell>
  );
}
