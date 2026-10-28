import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Rules = { bd_days: string; bd_start: string; intl_days: string; intl_start: string; bd_after: string; intl_after: string; bd_plan: string; intl_plan: string; bd_hours: string; intl_hours: string };
const DEF: Rules = { bd_days: "3", bd_start: "now", intl_days: "3", intl_start: "manual", bd_after: "auto", intl_after: "auto", bd_plan: "app", intl_plan: "app", bd_hours: "0", intl_hours: "0" };
const STARTS: [string, string][] = [["now", "ইমেইল যাচাইয়ের সাথে সাথে"], ["1", "১ দিন পরে"], ["2", "২ দিন পরে"], ["3", "৩ দিন পরে"], ["manual", "আমি অনুমোদন দিলে"]];

/** Automatic trial rules for self sign-ups, separate for Bangladesh and abroad. Read by the email-confirmation trigger. */
export default function TrialRulesBox() {
  const [r, setR] = useState<Rules>(DEF);
  const [busy, setBusy] = useState(false);
  useEffect(() => { void supabase.from("site_pages").select("data").eq("slug", "trial-rules").maybeSingle().then(({ data }) => { if (data?.data) setR({ ...DEF, ...(data.data as Partial<Rules>) }); }); }, []);
  const save = async () => {
    setBusy(true);
    const { error } = await supabase.from("site_pages").upsert({ slug: "trial-rules", data: r as never, updated_at: new Date().toISOString() });
    setBusy(false);
    toast[error ? "error" : "success"](error ? "সংরক্ষণ হয়নি" : "ট্রায়াল নিয়ম সংরক্ষিত");
  };
  const row = (k: "bd" | "intl", title: string) => (
    <div className="flex flex-wrap items-center gap-2">
      <b className="w-24">{title}</b>
      <Input aria-label="দিন" inputMode="numeric" className="h-9 w-16" value={r[`${k}_days`]} onChange={e => setR({ ...r, [`${k}_days`]: e.target.value.replace(/[^0-9]/g, "") })} />
      <span>দিন</span>
      <Input aria-label="ঘণ্টা" inputMode="numeric" className="h-9 w-14" value={r[`${k}_hours`]} onChange={e => { const v = e.target.value.replace(/[^0-9]/g, ""); setR({ ...r, [`${k}_hours`]: v && Number(v) > 23 ? "23" : v }); }} />
      <span>ঘণ্টার ট্রায়াল, শুরু:</span>
      <select className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={r[`${k}_start`]} onChange={e => setR({ ...r, [`${k}_start`]: e.target.value })}>
        {STARTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <span>ট্রায়াল শেষে:</span>
      <select aria-label="ট্রায়াল শেষে" className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={r[`${k}_after`]} onChange={e => setR({ ...r, [`${k}_after`]: e.target.value })}>
        <option value="auto">নিজে থেকে হোল্ড</option>
        <option value="manual">আমি নিজে হোল্ড করব</option>
      </select>
      <span>শুরুতে প্যাকেজ:</span>
      <select aria-label="শুরুতে প্যাকেজ" className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={r[`${k}_plan`]} onChange={e => setR({ ...r, [`${k}_plan`]: e.target.value })}>
        <option value="app">শুধু মূল অ্যাপ</option>
        <option value="market">শুধু বাজারদর</option>
        <option value="both">উভয় (অ্যাপ + বাজারদর)</option>
      </select>
    </div>
  );
  return (
    <section className="space-y-3 rounded-xl border-2 border-border bg-card p-4">
      <h2 className="text-lg font-bold">স্বয়ংক্রিয় ট্রায়াল নিয়ম</h2>
      <p className="text-sm text-muted-foreground">নতুন কেউ রেজিস্ট্রেশন করে ইমেইল যাচাই করলে এই নিয়মে ট্রায়াল পাবে। "আমি অনুমোদন দিলে" বাছলে আপনি সদস্যের পাতা থেকে ট্রায়াল দেবেন। ট্রায়াল শুরু ও শেষ হলে সদস্যের নোটিশে খবর যাবে।</p>
      {(["bd", "intl"] as const).map(k => <p key={k} className={`rounded-md border-2 p-2 text-sm font-semibold ${r[`${k}_after`] === "manual" ? "border-warning/50 bg-warning/10" : "border-destructive/40 bg-destructive/5"}`}>{k === "bd" ? "দেশীয়" : "বিদেশি"}: {r[`${k}_after`] === "manual" ? "ট্রায়াল শেষ হলেও কাজ চালু থাকবে — আপনি সদস্যের পাতায় 'হোল্ড করুন' না চাপা পর্যন্ত। তালিকায় তাকে 'ট্রায়াল শেষ' দেখাবে।" : "ট্রায়ালের সময় শেষ হওয়ার সাথে সাথেই অ্যাকাউন্ট নিজে থেকে বন্ধ (হোল্ড) হয়ে যায় — ফোনে নেট বন্ধ থাকলেও।"}</p>)}
      {row("bd", "দেশীয়")}
      {row("intl", "বিদেশি")}
      <Button type="button" size="sm" disabled={busy} onClick={save}>সংরক্ষণ করুন</Button>
    </section>
  );
}
