import { useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

type Row = { id: string; provider: string; dial: string; ok: boolean; reason: string; delivery: string; detail: string; created_at: string };

/** Admin view of recent foreign SMS: whether the SMS company accepted it and whether it reached the phone. */
export default function SmsLogBox() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const load = async () => {
    setBusy(true);
    const { data } = await supabase.functions.invoke("admin-control", { body: { action: "sms-log" } });
    setRows((data?.rows as Row[]) ?? []);
    setBusy(false);
  };
  const state = (r: Row) => !r.ok ? "Failed to send" : r.delivery === "delivered" ? "Delivered" : /failed|unconfirmed/.test(r.delivery) ? "Undelivered" : "In transit";
  return (
    <section className="space-y-3 rounded-xl border-2 border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">International SMS Log</h2>
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={load}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}Refresh</Button>
      </div>
      <p className="text-sm text-muted-foreground">Last 30 international verification codes: destination country, delivery status, and failure reason.</p>
      {rows && rows.length === 0 && <p className="text-sm">No international SMS logs yet</p>}
      {rows && rows.length > 0 && (
        <ul className="divide-y divide-border rounded-lg border-2 border-border">
          {rows.map(r => (
            <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-2 text-sm">
              <span className="font-bold" data-no-tx>{r.dial}</span>{r.provider === "telnyx-wa" && <span data-no-tx className="rounded bg-success/15 px-1.5 text-xs font-semibold text-success">WhatsApp</span>}
              <span data-no-tx className="text-muted-foreground">{new Date(r.created_at).toLocaleString("en-GB")}</span>
              <span className={`font-semibold ${state(r) === "Delivered" ? "text-success" : state(r) === "In transit" ? "text-foreground" : "text-destructive"}`}>{state(r)}</span>
              {(r.reason || r.detail) && <span data-no-tx className="w-full text-xs text-muted-foreground">{r.reason} {r.detail.slice(0, 120)}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
