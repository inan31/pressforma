import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Region } from "@/lib/plans";

type Rules = { bd_days: string; bd_start: string; intl_days: string; intl_start: string; bd_after: string; intl_after: string; bd_plan: string; intl_plan: string; bd_hours: string; intl_hours: string };
const DEF: Rules = { bd_days: "3", bd_start: "now", intl_days: "3", intl_start: "now", bd_after: "auto", intl_after: "auto", bd_plan: "app", intl_plan: "app", bd_hours: "0", intl_hours: "0" };
const STARTS: [string, string][] = [["now", "Immediately after verification (email/phone)"], ["1", "After 1 day"], ["2", "After 2 days"], ["3", "After 3 days"], ["manual", "Manual admin approval"]];
const PLANS: Record<string, string> = { app: "Full App Only", market: "Market Rates Only", both: "Full App + Market Rates" };
const sel = "h-10 w-full rounded-md border border-input bg-background px-2 text-sm";

/** Automatic trial rules for self sign-ups, shown for the region picked above. Read by the confirmation trigger and the Plans page. */
export default function TrialRulesBox({ region = "bd" }: { region?: Region }) {
  const k = region === "intl" ? "intl" : "bd";
  const [r, setR] = useState<Rules>(DEF);
  const [saved, setSaved] = useState<Rules>(DEF);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [intlDaily, setIntlDaily] = useState("30");
  const [savedDaily, setSavedDaily] = useState("30");
  useEffect(() => { void supabase.from("site_pages").select("data").eq("slug", "sms-limits").maybeSingle().then(({ data }) => { const v = (data?.data as { intl_daily?: string } | null)?.intl_daily; if (v != null) { setIntlDaily(String(v)); setSavedDaily(String(v)); } }); }, []);
  useEffect(() => { void supabase.from("site_pages").select("data").eq("slug", "trial-rules").maybeSingle().then(({ data }) => { const v = { ...DEF, ...((data?.data as Partial<Rules>) ?? {}) }; setR(v); setSaved(v); setLoaded(true); }); }, []);
  const dirty = loaded && (JSON.stringify(r) !== JSON.stringify(saved) || intlDaily !== savedDaily);
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);
  const save = async () => {
    setBusy(true);
    const { error } = await supabase.from("site_pages").upsert({ slug: "trial-rules", data: r as never, updated_at: new Date().toISOString() });
    const { error: e2 } = await supabase.from("site_pages").upsert({ slug: "sms-limits", data: { intl_daily: intlDaily || "0" } as never, updated_at: new Date().toISOString() });
    setBusy(false);
    if (e2) toast.error("Could not save SMS limit"); else setSavedDaily(intlDaily);
    if (error) { toast.error("Save failed"); return; }
    setSaved(r);
    toast.success("Trial rules saved");
  };
  const field = (label: string, help: string, el: React.ReactNode) => (
    <label className="block space-y-1"><span className="text-sm font-bold">{label}</span>{el}<span className="block text-xs text-muted-foreground">{help}</span></label>
  );
  const saveRow = (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="button" size="lg" disabled={busy || !dirty} onClick={save}>{busy ? "Saving…" : "Save"}</Button>
      {dirty ? <span className="text-sm font-bold text-destructive">Unsaved changes — click "Save"</span>
        : loaded && <span className="text-sm font-bold text-success">Saved</span>}
    </div>
  );
  return (
    <section className="space-y-3 rounded-xl border-2 border-border bg-card p-4">
      <h2 className="text-lg font-bold">Free Trial Rules — {k === "bd" ? "Bangladesh" : "International"}</h2>
      <p className="text-sm text-muted-foreground">New users receive a trial under these rules after verifying their account. Click "Save" below after making changes.</p>
      {loaded && <p className="rounded-lg border-2 border-primary/40 bg-primary/5 px-3 py-2 text-sm font-bold">Current trial package: {PLANS[saved[`${k}_plan`]] ?? PLANS.app}</p>}
      <div className="space-y-3 rounded-xl border-2 border-border bg-surface p-4">
        {field("Trial Duration", "How long new users get free access. This duration is also shown on the Plans page.",
          <div className="flex items-center gap-2">
            <Input aria-label="Days" inputMode="numeric" className="h-10 w-20" value={r[`${k}_days`]} onChange={e => setR({ ...r, [`${k}_days`]: e.target.value.replace(/[^0-9]/g, "") })} /><span>day(s)</span>
            <Input aria-label="Hours" inputMode="numeric" className="h-10 w-16" value={r[`${k}_hours`]} onChange={e => { const v = e.target.value.replace(/[^0-9]/g, ""); setR({ ...r, [`${k}_hours`]: v && Number(v) > 23 ? "23" : v }); }} /><span>hour(s)</span>
          </div>)}
        {field("When Trial Starts", "Usually immediately upon verification. Choose \"Manual admin approval\" to keep accounts paused until you approve them.",
          <select className={sel} value={r[`${k}_start`]} onChange={e => setR({ ...r, [`${k}_start`]: e.target.value })}>{STARTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>)}
        {field("When Trial Ends", "With \"Pause automatically\", unpaid accounts switch to read-only when the trial expires.",
          <select aria-label="After trial ends" className={sel} value={r[`${k}_after`]} onChange={e => setR({ ...r, [`${k}_after`]: e.target.value })}>
            <option value="auto">Pause automatically</option><option value="manual">Pause manually</option>
          </select>)}
        {field("Trial Access", "Which features are unlocked during the trial.",
          <select aria-label="Trial package" className={sel} value={r[`${k}_plan`]} onChange={e => setR({ ...r, [`${k}_plan`]: e.target.value })}>
            {Object.entries(PLANS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>)}
        {k === "intl" && field("Daily International SMS Code Limit", "Maximum verification codes sent to international numbers per day across all users. Set 0 to disable international SMS.",
          <Input aria-label="International SMS limit" inputMode="numeric" className="h-10 w-28" value={intlDaily} onChange={e => setIntlDaily(e.target.value.replace(/[^0-9]/g, "").slice(0, 4))} />)}
        {saveRow}
      </div>
      <p className="text-xs text-muted-foreground">If a user does not complete verification, the trial will not start automatically and must be enabled manually.</p>
    </section>
  );
}
