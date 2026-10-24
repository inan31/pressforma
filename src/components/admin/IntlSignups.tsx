import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminCall } from "@/lib/admin";
import { cn } from "@/lib/utils";

type Row = { user_id: string; email: string; full_name: string; business: string; country: string; city: string; address: string; zip: string; phone: string; plan: string; status: string; region: string; created_at: string };
type Ver = { confirmed: boolean; trial_ends_at: string | null };

/** Self registrations split by Bangladesh / international; activation reuses the audited admin status action. */
export default function IntlSignups({ onOpen }: { onOpen: (id: string) => void }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [ver, setVer] = useState<Record<string, Ver>>({});
  const [tab, setTab] = useState<"bd" | "intl">("bd");
  const [busy, setBusy] = useState("");
  const [days, setDays] = useState<Record<string, string>>({});
  const [n, setN] = useState(0);
  useEffect(() => {
    void supabase.from("intl_signups").select("*").order("created_at", { ascending: false }).limit(300).then(async ({ data }) => {
      const list = (data ?? []) as Row[]; setRows(list);
      if (!list.length) return;
      const { data: v } = await supabase.rpc("admin_email_status", { p_ids: list.map(r => r.user_id) });
      const m: Record<string, Ver> = {}; (v ?? []).forEach((x: { user_id: string } & Ver) => { m[x.user_id] = x; }); setVer(m);
    });
  }, [n]);
  async function run(r: Row, kind: "active" | "trial" | "hold") {
    setBusy(r.user_id);
    try {
      if (kind === "trial") {
        const d = Number(days[r.user_id] || 3);
        const { error } = await supabase.rpc("admin_grant_trial", { p_user: r.user_id, p_days: d }); if (error) throw error;
        toast.success(`${d} দিনের ট্রায়াল দেওয়া হয়েছে`);
      } else {
        await adminCall("status", { id: r.user_id, status: kind });
        const { error } = await supabase.from("intl_signups").update({ status: kind === "active" ? "active" : "pending", updated_at: new Date().toISOString() }).eq("user_id", r.user_id);
        if (error) throw error;
        toast.success(kind === "active" ? "অ্যাকাউন্ট চালু হয়েছে — সদস্যের পাতায় মেয়াদ দিন" : "হোল্ড করা হয়েছে");
      }
      setN(x => x + 1);
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(""); }
  }
  async function reject(r: Row) {
    if (!confirm("এই আবেদন বাতিল করবেন?")) return;
    const { error } = await supabase.from("intl_signups").update({ status: "rejected", updated_at: new Date().toISOString() }).eq("user_id", r.user_id);
    if (error) toast.error(error.message); else setN(x => x + 1);
  }
  const shown = rows.filter(r => (r.region || "intl") === tab);
  const count = (k: string) => rows.filter(r => (r.region || "intl") === k && r.status === "pending").length;
  return (
    <div className="grid gap-3">
      <div className="flex gap-2">{(["bd", "intl"] as const).map(k => <Button key={k} variant={tab === k ? "default" : "outline"} onClick={() => setTab(k)}>{k === "bd" ? "দেশীয় আবেদন" : "আন্তর্জাতিক আবেদন"}{count(k) > 0 && <span className="ml-1 rounded-full bg-accent px-2 text-xs text-accent-foreground">{count(k)}</span>}</Button>)}</div>
      {!shown.length && <p className="text-sm text-muted-foreground">এখনো কোনো আবেদন নেই।</p>}
      {shown.map(r => { const v = ver[r.user_id]; const trialOn = v?.trial_ends_at && Date.parse(v.trial_ends_at) > Date.now(); return (
        <article key={r.user_id} className="rounded-2xl border-2 border-border bg-surface p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div><strong data-no-tx>{r.full_name || r.email}</strong> <span className="text-sm text-muted-foreground" data-no-tx>· {r.business}</span>
              <p className="text-sm text-muted-foreground" data-no-tx>{[r.address, r.city, r.zip, r.country].filter(Boolean).join(", ")}</p>
              <p className="text-sm text-muted-foreground" data-no-tx>{r.email} · {r.phone}</p></div>
            <div className="flex flex-wrap gap-1.5">
              <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", v?.confirmed ? "bg-success/15 text-success" : "bg-warning/20 text-warning-foreground")}>{v ? (v.confirmed ? "ইমেইল যাচাই হয়েছে" : "ইমেইল যাচাই হয়নি") : "…"}</span>
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold">{r.status === "pending" ? "অপেক্ষমাণ" : r.status === "active" ? "চালু" : "বাতিল"}</span>
              {trialOn && <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-semibold">ট্রায়াল: {new Date(v!.trial_ends_at!).toLocaleDateString("en-GB")} পর্যন্ত</span>}
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground" data-no-tx>Plan: {r.plan || "-"} · {new Date(r.created_at).toLocaleString("en-GB")}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {r.status !== "active" && <Button size="sm" disabled={busy === r.user_id} onClick={() => run(r, "active")}>চালু করুন</Button>}
            <span className="flex items-center gap-1"><Input value={days[r.user_id] ?? "3"} onChange={e => setDays({ ...days, [r.user_id]: e.target.value.replace(/[^0-9]/g, "") })} className="h-9 w-14" inputMode="numeric" aria-label="ট্রায়ালের দিন" /><Button size="sm" variant="outline" disabled={busy === r.user_id} onClick={() => run(r, "trial")}>ট্রায়াল দিন</Button></span>
            {r.status === "active" && <Button size="sm" variant="outline" disabled={busy === r.user_id} onClick={() => run(r, "hold")}>হোল্ড করুন</Button>}
            {r.status === "pending" && <Button size="sm" variant="ghost" disabled={busy === r.user_id} onClick={() => reject(r)}>বাতিল</Button>}
            <Button size="sm" variant="ghost" onClick={() => onOpen(r.user_id)}>সদস্যের পাতা</Button>
          </div>
        </article>); })}
    </div>
  );
}
