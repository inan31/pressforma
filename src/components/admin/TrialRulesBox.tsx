import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Rules = { bd_days: string; bd_start: string; intl_days: string; intl_start: string; bd_after: string; intl_after: string; bd_plan: string; intl_plan: string; bd_hours: string; intl_hours: string };
const DEF: Rules = { bd_days: "3", bd_start: "now", intl_days: "3", intl_start: "now", bd_after: "auto", intl_after: "auto", bd_plan: "app", intl_plan: "app", bd_hours: "0", intl_hours: "0" };
const STARTS: [string, string][] = [["now", "যাচাইয়ের (মোবাইল/ইমেইল) সাথে সাথে"], ["1", "১ দিন পরে"], ["2", "২ দিন পরে"], ["3", "৩ দিন পরে"], ["manual", "আমি অনুমোদন দিলে"]];
const sel = "h-10 w-full rounded-md border border-input bg-background px-2 text-sm";

/** Automatic trial rules for self sign-ups, separate for Bangladesh and abroad. Read by the confirmation trigger and the Plans page. */
export default function TrialRulesBox() {
  const [r, setR] = useState<Rules>(DEF);
  const [busy, setBusy] = useState(false);
  const [intlDaily, setIntlDaily] = useState("30");
  useEffect(() => { void supabase.from("site_pages").select("data").eq("slug", "sms-limits").maybeSingle().then(({ data }) => { const v = (data?.data as { intl_daily?: string } | null)?.intl_daily; if (v != null) setIntlDaily(String(v)); }); }, []);
  useEffect(() => { void supabase.from("site_pages").select("data").eq("slug", "trial-rules").maybeSingle().then(({ data }) => { if (data?.data) setR({ ...DEF, ...(data.data as Partial<Rules>) }); }); }, []);
  const save = async () => {
    setBusy(true);
    const { error } = await supabase.from("site_pages").upsert({ slug: "trial-rules", data: r as never, updated_at: new Date().toISOString() });
    const { error: e2 } = await supabase.from("site_pages").upsert({ slug: "sms-limits", data: { intl_daily: intlDaily || "0" } as never, updated_at: new Date().toISOString() });
    if (e2) toast.error("SMS সীমা সংরক্ষণ হয়নি");
    setBusy(false);
    toast[error ? "error" : "success"](error ? "সংরক্ষণ হয়নি" : "ট্রায়াল নিয়ম সংরক্ষিত");
  };
  const field = (label: string, help: string, el: React.ReactNode) => (
    <label className="block space-y-1"><span className="text-sm font-bold">{label}</span>{el}<span className="block text-xs text-muted-foreground">{help}</span></label>
  );
  const card = (k: "bd" | "intl", title: string) => (
    <div className="space-y-3 rounded-xl border-2 border-border bg-surface p-4">
      <h3 className="text-base font-extrabold">{title}</h3>
      {field("ট্রায়াল কত দিন", "নতুন গ্রাহক কত দিন বিনামূল্যে ব্যবহার করবে। প্ল্যান পাতায় এই দিনই দেখাবে।",
        <div className="flex items-center gap-2">
          <Input aria-label="দিন" inputMode="numeric" className="h-10 w-20" value={r[`${k}_days`]} onChange={e => setR({ ...r, [`${k}_days`]: e.target.value.replace(/[^0-9]/g, "") })} /><span>দিন</span>
          <Input aria-label="ঘণ্টা" inputMode="numeric" className="h-10 w-16" value={r[`${k}_hours`]} onChange={e => { const v = e.target.value.replace(/[^0-9]/g, ""); setR({ ...r, [`${k}_hours`]: v && Number(v) > 23 ? "23" : v }); }} /><span>ঘণ্টা</span>
        </div>)}
      {field("ট্রায়াল কখন শুরু", "সাধারণত যাচাইয়ের সাথে সাথে। \"আমি অনুমোদন দিলে\" বাছলে আপনি নিজে চালু না করা পর্যন্ত বন্ধ থাকবে।",
        <select className={sel} value={r[`${k}_start`]} onChange={e => setR({ ...r, [`${k}_start`]: e.target.value })}>{STARTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>)}
      {field("ট্রায়াল শেষ হলে", "\"নিজে থেকে বন্ধ\" হলে টাকা না দিলে অ্যাকাউন্ট নিজেই থেমে যাবে।",
        <select aria-label="ট্রায়াল শেষে" className={sel} value={r[`${k}_after`]} onChange={e => setR({ ...r, [`${k}_after`]: e.target.value })}>
          <option value="auto">নিজে থেকে বন্ধ হবে</option><option value="manual">আমি নিজে বন্ধ করব</option>
        </select>)}
      {field("ট্রায়ালে কী পাবে", "ট্রায়ালের সময় কোন অংশ খোলা থাকবে।",
        <select aria-label="শুরুতে প্যাকেজ" className={sel} value={r[`${k}_plan`]} onChange={e => setR({ ...r, [`${k}_plan`]: e.target.value })}>
          <option value="app">শুধু মূল অ্যাপ</option><option value="market">শুধু বাজারদর</option><option value="both">অ্যাপ + বাজারদর দুটোই</option>
        </select>)}
    </div>
  );
  return (
    <section className="space-y-3 rounded-xl border-2 border-border bg-card p-4">
      <h2 className="text-lg font-bold">ফ্রি ট্রায়ালের নিয়ম</h2>
      <p className="text-sm text-muted-foreground">নতুন কেউ রেজিস্ট্রেশন করে যাচাই করলে এই নিয়মে ট্রায়াল পাবে। বদলে "সংরক্ষণ করুন" চাপুন।</p>
      <div className="grid gap-3 md:grid-cols-2">{card("bd", "বাংলাদেশের গ্রাহক")}{card("intl", "বিদেশি গ্রাহক")}</div>
      {field("বিদেশে দিনে সর্বোচ্চ কয়টা SMS কোড", "সব বিদেশি নম্বর মিলিয়ে দিনে এর বেশি কোড যাবে না, যাতে কেউ বারবার চেয়ে Telnyx-এর টাকা শেষ করতে না পারে। 0 দিলে বিদেশে SMS বন্ধ।",
        <Input aria-label="বিদেশি SMS সীমা" inputMode="numeric" className="h-10 w-28" value={intlDaily} onChange={e => setIntlDaily(e.target.value.replace(/[^0-9]/g, "").slice(0, 4))} />)}
      <p className="text-xs text-muted-foreground">মোবাইল কোড মিলিয়ে যাচাই না হলে নিজে থেকে ট্রায়াল শুরু হবে না; তখন আপনি নিজে চালু করবেন।</p>
      <Button type="button" disabled={busy} onClick={save}>সংরক্ষণ করুন</Button>
    </section>
  );
}
