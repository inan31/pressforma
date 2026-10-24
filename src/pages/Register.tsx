import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, Eye, EyeOff, ArrowRight, Check } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import AuthShell from "@/components/auth/AuthShell";
import { usePlans, planById, type PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";

const schema = z.object({
  full_name: z.string().trim().min(2, "Enter your full name").max(120),
  business: z.string().trim().min(2, "Enter your business name").max(160),
  country: z.string().trim().min(2, "Enter your country").max(80).refine(v => !/^bangladesh$/i.test(v), "Customers in Bangladesh: please contact us on WhatsApp"),
  city: z.string().trim().max(80),
  email: z.string().trim().email("Enter a valid email").max(255),
  phone: z.string().trim().regex(/^\+[0-9 ]{7,20}$/, "Use international format, e.g. +44 7700 900123"),
  work_type: z.string().trim().max(120),
  machines: z.string().trim().regex(/^[0-9]{0,4}$/, "Numbers only"),
  password: z.string().min(8, "At least 8 characters").max(72),
  agree: z.literal(true, { errorMap: () => ({ message: "Please accept the terms" }) }),
});
type Form = { full_name: string; business: string; country: string; city: string; email: string; phone: string; work_type: string; machines: string; password: string; agree: boolean };

export default function Register() {
  const PLANS = usePlans();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [plan, setPlan] = useState<PlanId>(params.get("plan") || "monthly");
  const [f, setF] = useState<Form>({ full_name: "", business: "", country: "", city: "", email: "", phone: "", work_type: "", machines: "", password: "", agree: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [fail, setFail] = useState("");
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setFail("");
    const r = schema.safeParse(f);
    if (!r.success) { const m: Record<string, string> = {}; r.error.issues.forEach(i => { m[String(i.path[0])] ??= i.message; }); setErrors(m); return; }
    setErrors({}); setBusy(true);
    const { password, agree: _agree, email, ...meta } = r.data;
    const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/checkout?plan=${plan}`, data: { ...meta, plan, signup: "intl" } } });
    setBusy(false);
    if (error) { setFail(/registered|exists/i.test(error.message) ? "This email already has an account. Please sign in." : "Could not create the account. Please try again."); return; }
    navigate(`/checkout?plan=${plan}&email=${encodeURIComponent(email)}`);
  }

  const field = (k: keyof Form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <label className="block"><span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <Input value={f[k] as string} onChange={set(k)} aria-invalid={!!errors[k]} className={cn("h-11 rounded-xl", errors[k] && "border-destructive")} {...props} />
      {errors[k] ? <span className="mt-1 block text-xs font-medium text-destructive">{errors[k]}</span> : hint && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
  const chosen = planById(plan, PLANS);

  return (
    <AuthShell right={<Button asChild variant="ghost" size="sm" className="rounded-full"><Link to="/auth">Sign in</Link></Button>}>
      <div lang="en" className="grid items-start gap-8 lg:grid-cols-[1fr_340px]">
        <form onSubmit={submit} noValidate className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8">
          <ol className="mb-6 flex items-center gap-2 text-xs font-semibold text-muted-foreground">{["Plan", "Account", "Payment"].map((s, i) => <li key={s} className="flex items-center gap-2"><span className={cn("grid h-6 w-6 place-items-center rounded-full", i < 2 ? "bg-primary text-primary-foreground" : "bg-muted")}>{i === 0 ? <Check className="h-3.5 w-3.5" /> : i + 1}</span><span className={i === 1 ? "text-foreground" : ""}>{s}</span>{i < 2 && <span className="h-px w-6 bg-border" />}</li>)}</ol>
          <h1 className="text-2xl font-extrabold tracking-tight">Create your account</h1>
          <p className="mt-1 text-sm text-muted-foreground">For print shops outside Bangladesh. Takes about a minute.</p>

          <h2 className="mt-7 text-xs font-bold uppercase tracking-widest text-muted-foreground">About you</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {field("full_name", "Full name", { autoComplete: "name" })}
            {field("business", "Business / shop name", { autoComplete: "organization" })}
            {field("country", "Country", { autoComplete: "country-name" })}
            {field("city", "City (optional)", { autoComplete: "address-level2" })}
            {field("phone", "WhatsApp / phone", { type: "tel", autoComplete: "tel", placeholder: "+44 7700 900123" }, "With country code")}
            {field("email", "Email", { type: "email", autoComplete: "email", placeholder: "you@company.com" })}
          </div>

          <h2 className="mt-7 text-xs font-bold uppercase tracking-widest text-muted-foreground">Your print shop</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {field("work_type", "Main work (optional)", { placeholder: "Offset, packaging, books…" })}
            {field("machines", "Number of machines (optional)", { inputMode: "numeric" })}
          </div>

          <h2 className="mt-7 text-xs font-bold uppercase tracking-widest text-muted-foreground">Security</h2>
          <div className="mt-3">
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">Password</span>
              <span className="relative block"><Input type={show ? "text" : "password"} autoComplete="new-password" value={f.password} onChange={set("password")} className={cn("h-11 rounded-xl pr-12", errors.password && "border-destructive")} />
                <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted-foreground">{show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button></span>
              <span className={cn("mt-1 block text-xs", errors.password ? "font-medium text-destructive" : "text-muted-foreground")}>{errors.password || "At least 8 characters"}</span>
            </label>
          </div>

          <label className="mt-6 flex items-start gap-3 text-sm"><input type="checkbox" checked={f.agree} onChange={set("agree")} className="mt-1 h-4 w-4 accent-[hsl(var(--primary))]" /><span>I agree to the <Link to="/terms-privacy" className="font-semibold text-primary hover:underline">Terms, Privacy</Link> and <Link to="/terms-privacy#refund" className="font-semibold text-primary hover:underline">Refund policy</Link>.{errors.agree && <span className="block text-xs font-medium text-destructive">{errors.agree}</span>}</span></label>
          {fail && <p role="alert" className="mt-4 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">{fail}</p>}
          <Button type="submit" disabled={busy} className="mt-6 h-12 w-full rounded-xl text-base font-bold">{busy ? <Loader2 className="h-5 w-5 animate-spin" /> : null}Continue to payment<ArrowRight className="h-4 w-4" /></Button>
          <p className="mt-4 text-center text-sm text-muted-foreground">Already have an account? <Link to="/auth" className="font-semibold text-primary hover:underline">Sign in</Link></p>
        </form>

        <aside className="rounded-3xl border border-border bg-surface p-6 lg:sticky lg:top-6">
          <h2 className="text-sm font-bold">Your plan</h2>
          <div className="mt-3 grid gap-2">{PLANS.map(p => <button type="button" key={p.id} onClick={() => setPlan(p.id)} className={cn("flex items-center justify-between rounded-xl border px-4 py-3 text-left transition", plan === p.id ? "border-primary bg-primary/5" : "border-border hover:bg-muted")}><span><span className="block font-semibold">{p.name}</span><span className="text-xs text-muted-foreground">{p.badge ?? p.note.split(".")[0]}</span></span><span className="font-bold">${p.price}<span className="text-xs font-normal text-muted-foreground"> {p.per}</span></span></button>)}</div>
          <div className="mt-5 flex justify-between border-t border-border pt-4 text-sm"><span>Total today</span><strong>${chosen.price} USD</strong></div>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">Your account is created now and switched on once payment is confirmed.</p>
        </aside>
      </div>
    </AuthShell>
  );
}
