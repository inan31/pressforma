import { useAuth } from "@/hooks/useAuth";
// 4-digit PIN gate for Settings / Orders / Staff book / Notes, so shop staff sharing one login cannot open them.
import { useEffect, useState } from "react";
import { Lock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { forgetDeleteLock } from "@/lib/deletePin";

export type LockArea = "settings" | "orders" | "parties" | "notes" | "quick" | "delete" | "member_delete";
export const LOCK_AREAS: [LockArea, string][] = [["settings", "সেটিং পাতা"], ["orders", "অর্ডারের খাতা"], ["parties", "কর্মচারীর খাতা"], ["notes", "নোট"], ["quick", "কুইক কাজ"], ["delete", "কিছু মুছতে পিন চাইবে"]];
type LockInfo = { has_pin: boolean; locks: Partial<Record<LockArea, boolean>> };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const rpc = (fn: string, args?: Record<string, unknown>) => (supabase as any).rpc(fn, args);
const unlockedKey = (a: LockArea) => `pf.unlocked.${a}`;

export async function getLocks(): Promise<LockInfo> {
  const { data, error } = await rpc("get_app_locks");
  if (error) throw error;
  return data as LockInfo;
}

export default function PinGate({ area, children }: { area: LockArea; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const [state, setState] = useState<"loading" | "open" | "locked">(() => sessionStorage.getItem(unlockedKey(area)) ? "open" : "loading");
  const [pin, setPin] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (loading) return;
    if (!user) { setState("open"); return; }
    if (state !== "loading") return;
    getLocks().then(l => setState(l.has_pin && l.locks?.[area] ? "locked" : "open")).catch(() => setState("open"));
  }, [area, state, user, loading]);
  if (!user && !loading) return <>{children}</>;
  if (state === "loading") return <Loader2 className="mx-auto my-16 h-6 w-6 animate-spin" />;
  if (state === "open") return <>{children}</>;
  const tryPin = async () => {
    setBusy(true);
    const { data } = await rpc("check_app_pin", { p_pin: pin });
    setBusy(false);
    if (data) { sessionStorage.setItem(unlockedKey(area), "1"); setState("open"); }
    else { toast.error("পিন ভুল"); setPin(""); }
  };
  return (
    <div className="mx-auto my-16 max-w-xs space-y-4 rounded-2xl border-2 border-primary/50 bg-card p-6 text-center">
      <Lock className="mx-auto h-10 w-10 text-primary" />
      <h1 className="text-xl font-bold">এই পাতা খুলতে পিন দিন</h1>
      <Input autoFocus inputMode="numeric" type="password" maxLength={4} value={pin} className="h-14 text-center text-2xl tracking-[0.5em]"
        onChange={e => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} onKeyDown={e => { if (e.key === "Enter" && pin.length === 4) void tryPin(); }} />
      <Button className="w-full" size="lg" disabled={pin.length !== 4 || busy} onClick={tryPin}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "খুলুন"}</Button>
    </div>
  );
}

/** Settings box: set a 4-digit PIN and choose which areas need it. */
export function PinSettings() {
  const [info, setInfo] = useState<LockInfo | null>(null);
  const [oldPin, setOldPin] = useState(""); const [newPin, setNewPin] = useState("");
  const { isAdmin } = useAuth();
  const [locks, setLocks] = useState<Partial<Record<LockArea, boolean>>>({});
  const load = () => getLocks().then(l => { setInfo(l); setLocks(l.locks ?? {}); }).catch(() => setInfo({ has_pin: false, locks: {} }));
  useEffect(() => { void load(); }, []);
  if (!info) return null;
  const save = async (nextLocks = locks, changePin = true) => {
    if (changePin && newPin && newPin.length !== 4) { toast.error("পিন 4 সংখ্যার হতে হবে"); return; }
    if (!info.has_pin && !newPin && Object.values(nextLocks).some(Boolean)) { toast.error("আগে 4 সংখ্যার পিন দিন"); return; }
    const { error } = await rpc("set_app_locks", { p_old: oldPin, p_new: changePin && newPin ? newPin : null, p_locks: nextLocks });
    if (error) { toast.error(error.message.includes("Wrong") ? "পুরোনো পিন ভুল" : "সেভ হয়নি"); return; }
    toast.success("সেভ হয়েছে"); setNewPin(""); void load();
  };
  // Each switch saves at once; an existing PIN is asked for first.
  const toggle = async (a: LockArea, v: boolean) => {
    if (!info.has_pin) { toast.error("আগে উপরে 4 সংখ্যার পিন দিয়ে সেভ করুন"); return; }
    const p = window.prompt("পিন দিন") ?? "";
    if (!p) return;
    const next = { ...locks, [a]: v };
    const { error } = await rpc("set_app_locks", { p_old: p, p_new: null, p_locks: next });
    if (error) { toast.error(error.message.includes("Wrong") ? "পিন ভুল" : "সেভ হয়নি"); return; }
    forgetDeleteLock(); setLocks(next); toast.success(v ? "তালা চালু হয়েছে" : "তালা বন্ধ হয়েছে");
  };
  const forgot = async () => {
    const pw = window.prompt("পিন ভুলে গেছেন? আপনার লগইন পাসওয়ার্ড দিন — পিন মুছে যাবে, পরে নতুন পিন দিন।");
    if (!pw) return;
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.auth.signInWithPassword({ email: u.user?.email ?? "", password: pw });
    if (error) { toast.error("পাসওয়ার্ড ভুল"); return; }
    await rpc("reset_app_pin"); Object.keys(sessionStorage).filter(k => k.startsWith("pf.unlocked.")).forEach(k => sessionStorage.removeItem(k));
    toast.success("পিন মুছে গেছে"); void load();
  };
  return (
    <section className="space-y-3 rounded-2xl border-[3px] border-primary/50 bg-card p-4">
      <h2 className="flex items-center gap-2 text-lg font-bold"><Lock className="h-5 w-5 text-primary" />নিরাপত্তা — পিন কোড</h2>
      <p className="text-sm text-muted-foreground">দোকানের কর্মচারীরা এই অ্যাপ চালালে, নিচের যে জায়গাগুলো তাদের দেখাতে চান না সেগুলো চালু করুন। নিজে একা চালালে সব বন্ধ রাখুন।</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {info.has_pin && <label className="text-sm font-semibold">এখনকার পিন<Input inputMode="numeric" type="password" maxLength={4} value={oldPin} onChange={e => setOldPin(e.target.value.replace(/\D/g, "").slice(0, 4))} className="mt-1" /></label>}
        <label className="text-sm font-semibold">{info.has_pin ? "নতুন পিন (বদলাতে চাইলে)" : "পিন কোড সেট করুন (4 সংখ্যা)"}<Input inputMode="numeric" type="password" maxLength={4} value={newPin} onChange={e => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))} className="mt-1" /></label>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {[...LOCK_AREAS, ...(isAdmin ? [["member_delete", "সদস্য মুছতে পিন চাইবে (অ্যাডমিন)"] as [LockArea, string]] : [])].map(([a, l]) => (
          <label key={a} className="flex items-center justify-between rounded-lg border-2 border-border px-3 py-2 text-sm font-semibold">{l}
            <Switch checked={!!locks[a]} onCheckedChange={v => void toggle(a, v)} /></label>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => save()}>সেভ করুন</Button>
        {info.has_pin && <Button variant="ghost" onClick={forgot}>পিন ভুলে গেছেন?</Button>}
      </div>
      {info.has_pin && <p className="text-xs text-muted-foreground">কিছু বদলাতে এখনকার পিন লাগবে।</p>}
    </section>
  );
}
