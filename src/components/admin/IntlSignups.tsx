import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { adminCall } from "@/lib/admin";

type Row = { user_id: string; email: string; full_name: string; business: string; country: string; city: string; phone: string; work_type: string; machines: string; plan: string; status: string; created_at: string };

/** International self-registrations; activation reuses the audited admin status action. */
export default function IntlSignups({ onOpen }: { onOpen: (id: string) => void }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState("");
  const [n, setN] = useState(0);
  useEffect(() => { void supabase.from("intl_signups").select("*").order("created_at", { ascending: false }).limit(200).then(({ data }) => setRows((data ?? []) as Row[])); }, [n]);
  async function act(r: Row, on: boolean) {
    setBusy(r.user_id);
    try {
      if (on) await adminCall("status", { id: r.user_id, status: "active" });
      const { error } = await supabase.from("intl_signups").update({ status: on ? "active" : "rejected", updated_at: new Date().toISOString() }).eq("user_id", r.user_id);
      if (error) throw error;
      toast.success(on ? "অ্যাকাউন্ট চালু হয়েছে" : "বাতিল করা হয়েছে"); setN(x => x + 1);
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(""); }
  }
  if (!rows.length) return <p className="text-sm text-muted-foreground">এখনো কোনো আন্তর্জাতিক আবেদন নেই।</p>;
  return (
    <div className="grid gap-3">
      {rows.map(r => (
        <article key={r.user_id} className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div><strong data-no-tx>{r.full_name || r.email}</strong> <span className="text-sm text-muted-foreground" data-no-tx>· {r.business}</span><p className="text-sm text-muted-foreground" data-no-tx>{r.country}{r.city ? `, ${r.city}` : ""} · {r.email} · {r.phone}</p></div>
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold">{r.status === "pending" ? "অপেক্ষমাণ" : r.status === "active" ? "চালু" : "বাতিল"}</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground" data-no-tx>Plan: {r.plan || "-"} · {r.work_type || "-"} · Machines: {r.machines || "-"} · {new Date(r.created_at).toLocaleString("en-GB")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {r.status !== "active" && <Button size="sm" disabled={busy === r.user_id} onClick={() => act(r, true)}>চালু করুন</Button>}
            {r.status === "pending" && <Button size="sm" variant="outline" disabled={busy === r.user_id} onClick={() => act(r, false)}>বাতিল</Button>}
            <Button size="sm" variant="ghost" onClick={() => onOpen(r.user_id)}>সদস্যের পাতা</Button>
          </div>
        </article>
      ))}
    </div>
  );
}
