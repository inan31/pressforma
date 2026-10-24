import { Link } from "react-router-dom";
import { Check, ArrowRight, ShieldCheck, Globe2, Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";
import AuthShell from "@/components/auth/AuthShell";
import { usePlans } from "@/lib/plans";
import { cn } from "@/lib/utils";

export default function Plans() {
  const PLANS = usePlans();
  return (
    <AuthShell right={<Button asChild variant="ghost" size="sm" className="rounded-full"><Link to="/auth">Sign in</Link></Button>}>
      <div lang="en">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-surface px-3 py-1 text-xs font-semibold text-primary"><Globe2 className="h-3.5 w-3.5" />For print shops outside Bangladesh</span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight md:text-5xl">Simple pricing for your print shop</h1>
          <p className="mt-3 text-muted-foreground">One account, every costing tool. Pick monthly or save with yearly.</p>
          <p className="mt-2 text-sm text-muted-foreground">In Bangladesh? <Link to="/auth" className="font-semibold text-primary hover:underline">Contact us on WhatsApp instead</Link></p>
        </div>
        <div className="mx-auto mt-10 grid max-w-4xl gap-5 md:grid-cols-2">
          {PLANS.map(p => (
            <article key={p.id} className={cn("relative flex flex-col rounded-3xl border bg-surface p-7 shadow-[var(--shadow-card)]", p.badge ? "border-primary ring-2 ring-primary/20" : "border-border")}>
              {p.badge && <span className="absolute -top-3 left-7 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">{p.badge}</span>}
              <h2 className="text-xl font-bold">{p.name}</h2>
              <p className="mt-4 flex items-end gap-1"><span className="text-5xl font-extrabold tracking-tight">${p.price}</span><span className="pb-1.5 text-muted-foreground">USD {p.per}</span></p>
              <p className="mt-2 text-sm text-muted-foreground">{p.note}</p>
              <Button asChild size="lg" variant={p.badge ? "default" : "outline"} className="mt-6 h-12 rounded-xl"><Link to={`/register?plan=${p.id}`}>Choose {p.name}<ArrowRight className="h-4 w-4" /></Link></Button>
              <ul className="mt-6 space-y-3 border-t border-border pt-6 text-sm">{p.features.map(f => <li key={f} className="flex gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{f}</li>)}</ul>
            </article>
          ))}
        </div>
        <div className="mx-auto mt-10 grid max-w-4xl gap-3 text-sm sm:grid-cols-3">{[[ShieldCheck, "Secure online payment"], [Globe2, "Use from any country"], [Headphones, "Email & WhatsApp support"]].map(([I, t]) => { const Icon = I as typeof Check; return <div key={t as string} className="flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3"><Icon className="h-5 w-5 text-primary" />{t as string}</div>; })}</div>
      </div>
    </AuthShell>
  );
}
