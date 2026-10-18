import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

type Row = { id: string; title_bn: string; body_bn: string; title_en: string; body_en: string; level: string; starts_on: string | null; ends_on: string | null; enabled: boolean; created_at: string };
const empty = { title_bn: "", body_bn: "", title_en: "", body_en: "", level: "info", starts_on: "", ends_on: "" };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const t = () => (supabase as any).from("notices");

export default function NoticeManager() {
  const [rows, setRows] = useState<Row[]>([]); const [f, setF] = useState(empty); const [busy, setBusy] = useState(false);
  const load = async () => { const { data } = await t().select("*").order("created_at", { ascending: false }); setRows(data ?? []); };
  useEffect(() => { void load(); }, []);
  const add = async () => {
    if (!f.title_bn.trim()) { toast.error("বাংলা শিরোনাম দিন"); return; }
    if (f.starts_on && f.ends_on && f.starts_on > f.ends_on) { toast.error("শুরু শেষের পরে হতে পারে না"); return; }
    setBusy(true);
    const { error } = await t().insert({ ...f, starts_on: f.starts_on || null, ends_on: f.ends_on || null });
    setBusy(false);
    if (error) { toast.error("সেভ হয়নি"); return; }
    toast.success("নোটিশ সবার কাছে গেছে"); setF(empty); void load();
  };
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="space-y-6">
      <section className="max-w-3xl space-y-3 rounded-2xl border-2 border-border bg-card p-4">
        <h2 className="text-lg font-bold">নতুন নোটিশ</h2>
        <Input placeholder="শিরোনাম (বাংলা) — যেমন: আজ রাত ১২টায় মেইনটেন্যান্স" value={f.title_bn} maxLength={200} onChange={e => setF({ ...f, title_bn: e.target.value })} />
        <Textarea placeholder="বিস্তারিত (বাংলা, ঐচ্ছিক)" value={f.body_bn} maxLength={2000} onChange={e => setF({ ...f, body_bn: e.target.value })} />
        <Input placeholder="Title (English, optional)" value={f.title_en} maxLength={200} onChange={e => setF({ ...f, title_en: e.target.value })} />
        <Textarea placeholder="Details (English, optional)" value={f.body_en} maxLength={2000} onChange={e => setF({ ...f, body_en: e.target.value })} />
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm font-semibold">ধরন
            <div className="mt-1 grid grid-cols-2 gap-1">{[["info", "সাধারণ"], ["urgent", "জরুরি (ব্যানার)"]].map(([k, l]) => <Button key={k} type="button" size="sm" variant={f.level === k ? "default" : "outline"} onClick={() => setF({ ...f, level: k })}>{l}</Button>)}</div></label>
          <label className="text-sm font-semibold">শুরু (ঐচ্ছিক)<Input type="date" className="mt-1" value={f.starts_on} onChange={e => setF({ ...f, starts_on: e.target.value })} /></label>
          <label className="text-sm font-semibold">শেষ (ঐচ্ছিক)<Input type="date" className="mt-1" value={f.ends_on} onChange={e => setF({ ...f, ends_on: e.target.value })} /></label>
        </div>
        <p className="text-xs text-muted-foreground">সাধারণ নোটিশ শুধু ঘণ্টা আইকনে দেখাবে; জরুরি নোটিশ সবার স্ক্রিনের উপরে ব্যানারেও আসবে।</p>
        <Button disabled={busy} onClick={add}>নোটিশ পাঠান</Button>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-bold">সব নোটিশ</h2>
        {rows.length === 0 && <p className="py-6 text-center text-muted-foreground">এখনো কোনো নোটিশ নেই।</p>}
        {rows.map(r => {
          const live = r.enabled && (!r.starts_on || r.starts_on <= today) && (!r.ends_on || r.ends_on >= today);
          return <article key={r.id} className="flex items-start gap-3 rounded-lg border-2 border-border bg-card p-3">
            <div className="min-w-0 flex-1">
              <p className="font-bold">{r.title_bn} <span className={`ml-1 rounded px-1.5 py-0.5 text-xs ${r.level === "urgent" ? "bg-destructive/15 text-destructive" : "bg-primary/10 text-primary"}`}>{r.level === "urgent" ? "জরুরি" : "সাধারণ"}</span> <span className="text-xs text-muted-foreground">{live ? "· এখন দেখাচ্ছে" : "· দেখাচ্ছে না"}</span></p>
              {r.body_bn && <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{r.body_bn}</p>}
              <p className="mt-1 text-xs text-muted-foreground">{r.created_at.slice(0, 10)}{r.starts_on ? ` · শুরু ${r.starts_on}` : ""}{r.ends_on ? ` · শেষ ${r.ends_on}` : ""}</p>
            </div>
            <Switch aria-label="চালু" checked={r.enabled} onCheckedChange={async enabled => { await t().update({ enabled }).eq("id", r.id); void load(); }} />
            <Button size="icon" variant="ghost" className="text-destructive" aria-label="মুছুন" onClick={async () => { if (!window.confirm("নোটিশটি মুছবেন?")) return; await t().delete().eq("id", r.id); void load(); }}><Trash2 className="h-4 w-4" /></Button>
          </article>;
        })}
      </section>
    </div>
  );
}

export type Device = { device_id: string; label: string; first_seen: string; last_seen: string };
export function MemberDevices({ id }: { id: string }) {
  const [rows, setRows] = useState<Device[] | null>(null);
  useEffect(() => { void t; // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase as any).from("user_devices").select("device_id,label,first_seen,last_seen").eq("user_id", id).order("last_seen", { ascending: false }).then(({ data }: { data: Device[] | null }) => setRows(data ?? [])); }, [id]);
  if (!rows) return null;
  const online = (d: Device) => Date.now() - Date.parse(d.last_seen) < 3 * 60000;
  return <div className="space-y-2">
    <p className="text-sm font-semibold">মোট ডিভাইস: {rows.length} · এখন অনলাইন: {rows.filter(online).length}</p>
    {rows.length === 0 ? <p className="text-sm text-muted-foreground">এখনো কোনো ডিভাইসের তথ্য নেই।</p> : rows.map(d => <div key={d.device_id} className="flex items-center gap-2 rounded-lg border-2 border-border px-3 py-2 text-sm">
      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${online(d) ? "bg-success" : "bg-muted-foreground/40"}`} />
      <span className="flex-1 font-semibold">{d.label || "ডিভাইস"}</span>
      <span className="text-xs text-muted-foreground">{online(d) ? "এখন অনলাইন" : `শেষ দেখা: ${new Date(d.last_seen).toLocaleString("en-GB")}`}</span>
    </div>)}
  </div>;
}
