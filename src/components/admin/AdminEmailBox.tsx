import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminCall } from "@/lib/admin";

/** Admin view of a member's real sign-in email, any email change waiting for the member's confirmation, and a direct change. */
export default function AdminEmailBox({ id, email, onChanged }: { id: string; email: string; onChanged: () => void }) {
  const [pending, setPending] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    void (supabase as any).rpc("admin_pending_email", { p_user: id }).then(({ data }: { data: string | null }) => { if (live) setPending(data || null); });
    return () => { live = false; };
  }, [id, email]);
  const save = async () => {
    const em = next.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { toast.error("Enter a valid email address"); return; }
    if (em === email.toLowerCase()) { toast.error("This is already the current email"); return; }
    if (!window.confirm(`Change login email to ${em}? The member will need to sign in with this email.`)) return;
    setBusy(true);
    try { await adminCall("set-email", { id, email: em }); toast.success("Email updated"); setOpen(false); setNext(""); onChanged(); }
    catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  };
  return (
    <div className="space-y-2 rounded-xl border-2 border-border bg-card p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">Login Email:</span>
        <span className="break-all font-bold" data-no-tx>{email}</span>
        <Button type="button" size="sm" variant="outline" onClick={() => setOpen(!open)}>Change Email</Button>
      </div>
      {pending && <p className="rounded-lg border-2 border-warning/50 bg-warning/10 px-3 py-2 text-sm font-semibold">Pending email: <span className="break-all" data-no-tx>{pending}</span> — waiting for member confirmation</p>}
      {open && (
        <div className="flex flex-wrap items-center gap-2">
          <Input type="email" aria-label="New email" placeholder="New email" className="h-10 max-w-xs" value={next} onChange={e => setNext(e.target.value)} />
          <Button type="button" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</Button>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
        </div>
      )}
    </div>
  );
}
