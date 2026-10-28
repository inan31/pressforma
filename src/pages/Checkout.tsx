import { useBusinessInfo, waDigits, withContact } from '@/lib/businessInfo';
import { Link, useSearchParams } from "react-router-dom";
import { Check, CreditCard, Mail, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import AuthShell from "@/components/auth/AuthShell";
import { WhatsAppIcon } from "@/components/icons/SocialIcons";
import { planById, usePlans } from "@/lib/plans";
import { cn } from "@/lib/utils";

/** Payment step. The online gateway is connected later; for now we confirm the order and offer contact. */
export default function Checkout() {
  const biz = useBusinessInfo();
  const [params] = useSearchParams();
  const plans = usePlans();
  const plan = planById(params.get("plan"), plans);
  const email = params.get("email") ?? "";
  if (!plan) return <AuthShell><p className="py-16 text-center text-muted-foreground">Loading…</p></AuthShell>;
  const msg = encodeURIComponent(`Hello PressForma, I registered${email ? ` (${email})` : ""} for the ${plan.name} plan and want to pay.`);
  return (
    <AuthShell right={<Button asChild variant="ghost" size="sm" className="rounded-full"><Link to="/signin">Sign in</Link></Button>}>
      <div lang="en" className="mx-auto max-w-2xl">
        <ol className="mb-6 flex items-center justify-center gap-2 text-xs font-semibold text-muted-foreground">{["Plan", "Account", "Payment"].map((s, i) => <li key={s} className="flex items-center gap-2"><span className={cn("grid h-6 w-6 place-items-center rounded-full", i < 2 ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground")}>{i < 2 ? <Check className="h-3.5 w-3.5" /> : 3}</span><span className={i === 2 ? "text-foreground" : ""}>{s}</span>{i < 2 && <span className="h-px w-6 bg-border" />}</li>)}</ol>
        <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8">
          <h1 className="text-2xl font-extrabold tracking-tight">Almost done</h1>
          {email && <p className="mt-2 flex items-start gap-2 rounded-xl bg-primary/10 px-3 py-2 text-sm text-primary"><Mail className="mt-0.5 h-4 w-4 shrink-0" />We sent a confirmation link to {email}. Please confirm your email.</p>}
          <div className="mt-6 rounded-2xl border border-border p-5">
            <div className="flex items-center justify-between"><span className="font-semibold">PressForma {plan.name}</span><span className="font-bold">${plan.price} USD <span className="text-xs font-normal text-muted-foreground">{plan.per}</span></span></div>
            <div className="mt-3 flex justify-between border-t border-border pt-3 text-sm"><span>Total</span><strong>${plan.price} USD</strong></div>
          </div>
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-dashed border-accent/60 bg-accent/5 p-5">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div><p className="font-semibold">Online card payment is coming soon</p><p className="mt-1 text-sm leading-6 text-muted-foreground">Your account is saved. Message us and we will send you a secure payment link, then switch your account on.</p></div>
          </div>
          <Button disabled className="mt-6 h-12 w-full rounded-xl"><CreditCard className="h-5 w-5" />Pay ${plan.price} — coming soon</Button>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Button asChild className="h-11 rounded-xl bg-whatsapp text-social-foreground hover:bg-whatsapp/90"><a href={`https://wa.me/${waDigits(biz.whatsapp)}?text=${msg}`} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={20} />WhatsApp us</a></Button>
            <Button asChild variant="outline" className="h-11 rounded-xl"><a href={`mailto:${biz.email}?subject=PressForma%20${plan.name}%20plan&body=${msg}`}><Mail className="h-4 w-4" />Email us</a></Button>
          </div>
        </div>
      </div>
    </AuthShell>
  );
}
