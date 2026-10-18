// Optional "ask PIN before deleting" guard. Shop-staff deterrent only; database rules stay the real protection.
import { useEffect, useState } from "react";
import { Lock, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const rpc = (fn: string, args?: Record<string, unknown>) => (supabase as any).rpc(fn, args);
const OPEN_MS = 5 * 60 * 1000;
let lockCache: { at: number; on: boolean } | null = null;
let openUntil = 0;
let ask: ((done: (ok: boolean) => void) => void) | null = null;

export class DeleteCancelled extends Error { constructor() { super("delete-cancelled"); } }
export function forgetDeleteLock() { lockCache = null; openUntil = 0; }

async function deleteLockOn() {
  if (lockCache && Date.now() - lockCache.at < 30000) return lockCache.on;
  try {
    const { data } = await rpc("get_app_locks");
    const on = Boolean(data?.has_pin && data?.locks?.delete);
    lockCache = { at: Date.now(), on };
    return on;
  } catch { return false; }
}

/** Resolves when deleting is allowed; throws DeleteCancelled when the PIN is not given. */
export async function requireDeletePin() {
  if (Date.now() < openUntil || !(await deleteLockOn())) return;
  const ok = await new Promise<boolean>(res => ask ? ask(res) : res(window.confirm("পিন চালু আছে, কিন্তু পিন বাক্স খোলা যায়নি।") && false));
  if (!ok) throw new DeleteCancelled();
  openUntil = Date.now() + OPEN_MS;
}

export function DeletePinHost() {
  const [done, setDone] = useState<((ok: boolean) => void) | null>(null);
  const [pin, setPin] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  useEffect(() => { ask = d => { setPin(""); setErr(""); setDone(() => d); }; return () => { ask = null; }; }, []);
  useEffect(() => {
    const h = (e: PromiseRejectionEvent) => { if (e.reason instanceof DeleteCancelled) e.preventDefault(); };
    window.addEventListener("unhandledrejection", h); return () => window.removeEventListener("unhandledrejection", h);
  }, []);
  if (!done) return null;
  const close = (ok: boolean) => { done(ok); setDone(null); };
  const check = async () => {
    setBusy(true); const { data } = await rpc("check_app_pin", { p_pin: pin }); setBusy(false);
    if (data) close(true); else { setErr("পিন ভুল"); setPin(""); }
  };
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-foreground/50 p-4" onClick={() => close(false)}>
      <div className="w-full max-w-xs space-y-3 rounded-2xl border-2 border-primary/50 bg-card p-5 text-center" onClick={e => e.stopPropagation()}>
        <Lock className="mx-auto h-8 w-8 text-primary" />
        <h2 className="text-lg font-bold">মুছতে পিন দিন</h2>
        <Input autoFocus inputMode="numeric" type="password" maxLength={4} value={pin} className="h-12 text-center text-2xl tracking-[0.5em]"
          onChange={e => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} onKeyDown={e => { if (e.key === "Enter" && pin.length === 4) void check(); }} />
        {err && <p className="text-sm font-semibold text-destructive">{err}</p>}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => close(false)}>বাতিল</Button>
          <Button disabled={pin.length !== 4 || busy} onClick={check}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "মুছুন"}</Button>
        </div>
      </div>
    </div>
  );
}
