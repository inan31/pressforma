import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Check, ArrowRight, ArrowLeft, ShieldCheck, Globe2, Headphones, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import AuthShell from "@/components/auth/AuthShell";
import { usePlans, curSign, type Region } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import MyPlanCard from "@/components/account/MyPlanCard";
import ContactDialog from "@/components/auth/ContactDialog";
import { usePlansGuide, fillDays, trialLabel } from "@/lib/plansGuide";

export default function Plans() {
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const [mine, setMine] = useState<Region | null>(null);
  const [contact, setContact] = useState(false);
  // Signed-in members only see their own country's plans (Bangladesh = ৳, everyone else = $).
  useEffect(() => { if (!user) { setMine(null); return; } void supabase.from("profiles").select("country").eq("id", user.id).maybeSingle().then(async ({ data }) => {
    let c = data?.country || "";
    if (!c) { const { data: s } = await supabase.from("intl_signups").select("region").eq("user_id", user.id).maybeSingle(); if (s) { setMine(s.region === "intl" ? "intl" : "bd"); return; } }
    setMine(!c || /^bangladesh$/i.test(c.trim()) ? "bd" : "intl"); }); }, [user]);
  const region: Region = mine ?? (params.get("region") === "bd" ? "bd" : "intl");
  const bd = region === "bd";
  const all = usePlans(region);
  const navigate = useNavigate();
  const { guide, rules } = usePlansGuide();
  const g = guide[region];
  const days = trialLabel(rules, region, bd);
  const shown = all;
  const featured = shown.findIndex(p => p.badge) >= 0 ? shown.findIndex(p => p.badge) : Math.floor(shown.length / 2);

  return (
    <AuthShell right={user ? undefined : <Button asChild variant="outline" size="sm" className="rounded-full border-2 font-bold"><Link to="/signin">Sign in</Link></Button>}>
      <div lang={bd ? "bn" : "en"} className="plans-bg relative left-1/2 -my-8 w-screen -translate-x-1/2 px-[max(1rem,calc((100vw-72rem)/2+1rem))] py-12 sm:-my-12 sm:py-16">
        <button type="button" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))} className="mb-6 inline-flex items-center gap-1.5 rounded-full border-2 border-border bg-surface px-3 py-1.5 text-sm font-bold hover:border-navbar hover:text-navbar"><ArrowLeft className="h-4 w-4" />Back</button>
        <div className="mx-auto max-w-2xl text-center">
          {user && <div className="mx-auto mb-6 max-w-xl text-left"><MyPlanCard bn={bd} showPlansLink={false} /></div>}
          {!user && <div role="tablist" className="mx-auto inline-flex rounded-full border-2 border-navbar/30 bg-surface p-1">
            {(["bd", "intl"] as const).map(k => <button key={k} role="tab" aria-selected={region === k} onClick={() => setParams({ region: k }, { replace: true })} className={cn("rounded-full px-5 py-2 text-sm font-bold", region === k ? "bg-navbar text-navbar-foreground" : "text-muted-foreground")}>{k === "bd" ? "বাংলাদেশ" : "International"}</button>)}
          </div>}
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">{bd ? "আপনার প্ল্যান বেছে নিন" : "Choose your plan"}</h1>
          <p className="mt-3 text-lg text-muted-foreground">{bd ? "সব হিসাবের টুল এক অ্যাকাউন্টে। সহজ ও সাশ্রয়ী।" : "Every costing tool in one account. Affordable and simple."}</p>
          <p className="mx-auto mt-5 inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-accent bg-accent/10 px-5 py-3 text-base font-bold"><Sparkles className="h-5 w-5 text-accent" />{bd ? <>রেজিস্ট্রেশন করে মোবাইল যাচাই করলেই <span className="text-accent" data-no-tx>{days} দিনের ফ্রি ট্রায়াল</span></> : <>Register and verify to get a <span className="text-accent" data-no-tx>free {days}-day trial</span></>}</p>
        </div>

        {!shown.length && <p className="mx-auto mt-12 max-w-md rounded-2xl border-2 border-border bg-surface p-6 text-center font-semibold">{bd ? "প্ল্যানের দাম জানতে WhatsApp-এ যোগাযোগ করুন।" : "Plans coming soon."}</p>}
        <div className={cn("mx-auto mt-12 grid max-w-5xl items-stretch gap-6", shown.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2 max-w-3xl")}>
          {shown.map((p, i) => {
            const combo = /combo/.test(p.id); const hot = !combo && i === featured;
            return (
              <article key={p.id} className={cn("relative flex flex-col overflow-hidden rounded-3xl border-2 bg-surface p-6 shadow-[var(--shadow-card)] transition hover:-translate-y-1 sm:p-7", combo ? "border-[3px] border-accent bg-gradient-to-b from-accent/15 to-surface pt-0 shadow-2xl sm:pt-0 md:-my-3" : hot ? "border-[3px] border-navbar pt-0 shadow-2xl sm:pt-0 md:-my-3" : "border-border")}>
                {combo && <div className="-mx-6 mb-6 flex items-center justify-center gap-2 bg-accent py-3.5 text-base font-bold text-accent-foreground sm:-mx-7"><Sparkles className="h-5 w-5" />{p.badge || "সেরা প্যাকেজ"}</div>}
                {hot && <div className="-mx-6 mb-6 flex items-center justify-center gap-2 bg-navbar py-3.5 text-base font-bold text-navbar-foreground sm:-mx-7"><Sparkles className="h-5 w-5" />{p.badge || "Recommended for you"}</div>}
                <span aria-hidden className="pointer-events-none absolute -right-10 top-16 h-36 w-36 rounded-full border-[14px] border-navbar/5" />
                <h2 className="text-3xl font-extrabold leading-tight">{p.name}</h2>
                <p className="mt-1 min-h-[2.5rem] text-sm text-muted-foreground">{p.note}</p>
                <p className="mt-5 flex items-end gap-1"><span className="text-5xl font-extrabold tracking-tight">{curSign(p)}{p.price}</span><span className="pb-1.5 font-semibold text-muted-foreground">{p.per}</span></p>
                <div className="my-6 h-px bg-border" />
                <p className="text-sm font-bold">{bd ? "যা যা পাবেন:" : "What's included:"}</p>
                <ul className="mt-3 flex-1 space-y-3 text-sm">{p.features.map(f => <li key={f} className={cn("flex gap-2.5", /^বাজারদর|^Market/i.test(f) && "font-extrabold text-accent")}><Check className={cn("mt-0.5 h-4 w-4 shrink-0", /^বাজারদর|^Market/i.test(f) ? "text-accent" : "text-navbar")} />{f}</li>)}</ul>
                <Button asChild={!user} onClick={user ? () => setContact(true) : undefined} size="lg" className={cn("mt-7 h-12 rounded-xl font-bold", combo ? "bg-none bg-accent text-accent-foreground hover:bg-accent/90" : hot ? "bg-none bg-navbar text-navbar-foreground hover:bg-navbar/90" : "bg-none border-2 border-border bg-surface-2 text-foreground hover:bg-muted")}>{user ? <span className="inline-flex items-center gap-2">{bd ? "এই প্ল্যান নিন" : "Get started"}<ArrowRight className="h-4 w-4" /></span> : <Link to={`/register?plan=${p.id}&region=${region}`}>{bd ? "এই প্ল্যান নিন" : "Get started"}<ArrowRight className="h-4 w-4" /></Link>}</Button>
              </article>
            );
          })}
        </div>

        <section className="mx-auto mt-12 max-w-4xl"><h2 className="text-center text-2xl font-bold">{bd ? "কীভাবে শুরু করবেন" : "How to get started"}</h2><ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{g.steps.map((t, n) => <li key={n} className="rounded-2xl border-2 border-border bg-surface p-5"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-navbar font-bold text-navbar-foreground">{n + 1}</span><p className="mt-3 font-semibold" data-no-tx>{fillDays(t, days)}</p></li>)}</ol>
          <div className="mt-6 flex flex-wrap justify-center gap-3">{!user && <Button asChild size="lg" className="rounded-xl font-bold"><Link to={`/register?region=${region}`}>{bd ? "এখনই রেজিস্ট্রেশন করুন" : "Register now"}</Link></Button>}<Button size="lg" variant="outline" className="rounded-xl border-2 font-bold" onClick={() => setContact(true)}>{bd ? "WhatsApp / ইমেইলে যোগাযোগ" : "Contact on WhatsApp / email"}</Button></div></section>
        <section className="mx-auto mt-12 max-w-3xl space-y-3"><h2 className="text-center text-2xl font-bold">{bd ? "সাধারণ প্রশ্ন" : "Questions"}</h2>{g.faq.map(([q, a], n) => <details key={n} className="rounded-2xl border-2 border-border bg-surface p-4"><summary className="cursor-pointer font-bold" data-no-tx>{fillDays(q, days)}</summary><p className="mt-2 text-sm text-muted-foreground" data-no-tx>{fillDays(a, days)}</p></details>)}</section>
        <div className="mx-auto mt-12 grid max-w-4xl gap-3 text-sm sm:grid-cols-3">{([[ShieldCheck, "Secure online payment"], [Globe2, "Use from any country"], [Headphones, "Email & WhatsApp support"]] as const).map(([Icon, t]) => <div key={t} className="flex items-center gap-3 rounded-2xl border-2 border-border bg-surface px-4 py-3 font-semibold"><Icon className="h-5 w-5 text-navbar" />{t}</div>)}</div>
        <p className="mt-6 text-center text-sm text-muted-foreground">{bd ? "সরাসরি কথা বলতে চান? " : "Prefer to talk first? "}<button type="button" onClick={() => setContact(true)} className="font-bold text-navbar hover:underline">{bd ? "WhatsApp/ইমেইলে যোগাযোগ করুন" : "Contact us on WhatsApp or email"}</button></p>
      </div>
    <ContactDialog open={contact} onOpenChange={setContact} bn={bd} intl={!bd} />
    </AuthShell>
  );
}
