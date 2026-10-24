import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, ArrowRight, ArrowLeft, ShieldCheck, Globe2, Headphones, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import AuthShell from "@/components/auth/AuthShell";
import { usePlans, type Plan } from "@/lib/plans";
import { cn } from "@/lib/utils";

const cycle = (p: Plan) => /year|annual/i.test(p.per) ? "year" : /month/i.test(p.per) ? "month" : "any";

export default function Plans() {
  const all = usePlans();
  const navigate = useNavigate();
  const hasBoth = all.some(p => cycle(p) === "year") && all.some(p => cycle(p) === "month");
  const [bill, setBill] = useState<"month" | "year">("year");
  const shown = hasBoth && all.filter(p => cycle(p) === bill || cycle(p) === "any").length > 1 ? all.filter(p => cycle(p) === bill || cycle(p) === "any") : all;
  const featured = shown.findIndex(p => p.badge) >= 0 ? shown.findIndex(p => p.badge) : Math.floor(shown.length / 2);

  return (
    <AuthShell right={<Button asChild variant="outline" size="sm" className="rounded-full border-2 font-bold"><Link to="/auth">Sign in</Link></Button>}>
      <div lang="en" className="plans-bg relative left-1/2 -my-8 w-screen -translate-x-1/2 px-[max(1rem,calc((100vw-72rem)/2+1rem))] py-12 sm:-my-12 sm:py-16">
        <button type="button" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))} className="mb-6 inline-flex items-center gap-1.5 rounded-full border-2 border-border bg-surface px-3 py-1.5 text-sm font-bold hover:border-navbar hover:text-navbar"><ArrowLeft className="h-4 w-4" />Back</button>
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border-2 border-navbar/20 bg-surface px-3 py-1 text-xs font-bold text-navbar"><Globe2 className="h-3.5 w-3.5" />For print shops outside Bangladesh</span>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">Choose your plan</h1>
          <p className="mt-3 text-lg text-muted-foreground">Every costing tool in one account. Affordable and simple.</p>
          {hasBoth && <div role="tablist" className="mx-auto mt-7 inline-flex rounded-full border-2 border-border bg-surface p-1 shadow-sm">
            {(["year", "month"] as const).map(k => <button key={k} role="tab" aria-selected={bill === k} onClick={() => setBill(k)} className={cn("flex items-center gap-2 rounded-full px-5 py-2 text-sm font-bold transition", bill === k ? "bg-navbar text-navbar-foreground shadow" : "text-muted-foreground")}>{k === "year" ? "Bill yearly" : "Bill monthly"}{k === "year" && <span className={cn("rounded-full px-2 py-0.5 text-[10px]", bill === k ? "bg-accent text-accent-foreground" : "bg-accent/15 text-accent")}>SAVE</span>}</button>)}
          </div>}
        </div>

        <div className={cn("mx-auto mt-12 grid max-w-5xl items-stretch gap-6", shown.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2 max-w-3xl")}>
          {shown.map((p, i) => {
            const hot = i === featured;
            return (
              <article key={p.id} className={cn("relative flex flex-col overflow-hidden rounded-3xl border-2 bg-surface p-7 shadow-[var(--shadow-card)] transition hover:-translate-y-1", hot ? "border-navbar shadow-2xl md:-my-3 md:pt-12" : "border-border")}>
                {hot && <span className="absolute inset-x-0 top-0 bg-navbar py-1.5 text-center text-xs font-bold text-navbar-foreground"><Sparkles className="mr-1 inline h-3.5 w-3.5" />{p.badge || "Recommended for you"}</span>}
                <span aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full border-[14px] border-navbar/5" />
                <h2 className="text-2xl font-bold">{p.name}</h2>
                <p className="mt-1 min-h-[2.5rem] text-sm text-muted-foreground">{p.note}</p>
                <p className="mt-5 flex items-end gap-1"><span className="text-5xl font-extrabold tracking-tight">${p.price}</span><span className="pb-1.5 font-semibold text-muted-foreground">{p.per}</span></p>
                <div className="my-6 h-px bg-border" />
                <p className="text-sm font-bold">What's included:</p>
                <ul className="mt-3 flex-1 space-y-3 text-sm">{p.features.map(f => <li key={f} className="flex gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-navbar" />{f}</li>)}</ul>
                <Button asChild size="lg" className={cn("mt-7 h-12 rounded-xl font-bold", hot ? "bg-none bg-navbar text-navbar-foreground hover:bg-navbar/90" : "bg-none border-2 border-border bg-surface-2 text-foreground hover:bg-muted")}><Link to={`/register?plan=${p.id}`}>Start with {p.name}<ArrowRight className="h-4 w-4" /></Link></Button>
              </article>
            );
          })}
        </div>

        <div className="mx-auto mt-12 grid max-w-4xl gap-3 text-sm sm:grid-cols-3">{([[ShieldCheck, "Secure online payment"], [Globe2, "Use from any country"], [Headphones, "Email & WhatsApp support"]] as const).map(([Icon, t]) => <div key={t} className="flex items-center gap-3 rounded-2xl border-2 border-border bg-surface px-4 py-3 font-semibold"><Icon className="h-5 w-5 text-navbar" />{t}</div>)}</div>
        <p className="mt-6 text-center text-sm text-muted-foreground">In Bangladesh? <Link to="/auth" className="font-bold text-navbar hover:underline">Contact us on WhatsApp instead</Link></p>
      </div>
    </AuthShell>
  );
}
