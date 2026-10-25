import { useBusinessInfo, fillTemplate } from '@/lib/businessInfo';
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Trash2, MessageCircle, LogOut, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { adminCall } from "@/lib/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { fetchWarnDays } from "@/components/NoticeCenter";

type Row = { id: string; title_bn: string; body_bn: string; title_en: string; body_en: string; level: string; starts_on: string | null; ends_on: string | null; enabled: boolean; created_at: string; audience: string; target_ids: string[] };
type Member = { id: string; email: string; full_name: string; phone: string; phones: string[] | null };
const empty = { title_bn: "", body_bn: "", title_en: "", body_en: "", level: "info", starts_on: "", ends_on: "", audience: "all" };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (t: string) => (supabase as any).from(t);
const t = () => db("notices");
const AUD: [string, string][] = [["all", "সবাই"], ["selected", "বাছাই করা সদস্য"], ["expired", "মেয়াদ শেষ যাদের"], ["hold", "হোল্ড করা সদস্য"]];
const audLabel = (a: string, n: number) => a === "selected" ? `${n} জন বাছাই করা` : (AUD.find(x => x[0] === a)?.[1] ?? "সবাই");
/** One details box: first line becomes the short title, the rest the body (older notices keep their separate fields). */
export const splitDetails = (d: string) => { const [first, ...rest] = d.trim().split("\n"); return { title_bn: first.trim().slice(0, 200), body_bn: rest.join("\n").trim() }; };
const today = () => new Date().toISOString().slice(0, 10);

function useMembers() {
  const [m, setM] = useState<Member[]>([]);
  useEffect(() => { void db("profiles").select("id,email,full_name,phone,phones").order("full_name").then(({ data }: { data: Member[] | null }) => setM(data ?? [])); }, []);
  return m;
}

export default function NoticeManager({ presetTarget }: { presetTarget?: string } = {}) {
  const [rows, setRows] = useState<Row[]>([]); const [f, setF] = useState(presetTarget ? { ...empty, audience: "selected" } : empty);
  const [targets, setTargets] = useState<string[]>(presetTarget ? [presetTarget] : []);
  const [reads, setReads] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false); const [q, setQ] = useState("");
  const members = useMembers();
  const load = async () => {
    const { data } = await t().select("*").order("created_at", { ascending: false }); setRows(data ?? []);
    const { data: r } = await db("notice_reads").select("notice_id");
    const c: Record<string, number> = {}; for (const x of (r ?? []) as { notice_id: string }[]) c[x.notice_id] = (c[x.notice_id] || 0) + 1; setReads(c);
  };
  useEffect(() => { void load(); }, []);
  const shown = useMemo(() => { const s = q.trim().toLowerCase(); return members.filter(m => !s || `${m.full_name} ${m.email} ${m.phone}`.toLowerCase().includes(s)).slice(0, 50); }, [members, q]);
  const add = async () => {
    if (!f.body_bn.trim()) { toast.error("বিস্তারিত লিখুন"); return; }
    if (f.starts_on && f.ends_on && f.starts_on > f.ends_on) { toast.error("শুরু শেষের পরে হতে পারে না"); return; }
    if (f.audience === "selected" && !targets.length) { toast.error("অন্তত একজন সদস্য বাছুন"); return; }
    setBusy(true);
    const { error } = await t().insert({ ...f, ...splitDetails(f.body_bn), title_en: "", body_en: "", target_ids: f.audience === "selected" ? targets : [], starts_on: f.starts_on || null, ends_on: f.ends_on || null });
    setBusy(false);
    if (error) { toast.error("সেভ হয়নি"); return; }
    toast.success("নোটিশ পাঠানো হয়েছে"); setF(presetTarget ? { ...empty, audience: "selected" } : empty); if (!presetTarget) setTargets([]); void load();
  };
  const [more, setMore] = useState(5);
  const byId = useMemo(() => new Map(members.map(m => [m.id, m])), [members]);
  const who = (r: Row) => r.audience === "selected" ? (r.target_ids ?? []).map(x => byId.get(x)?.email || "অজানা").join(", ") : audLabel(r.audience, 0);
  const td = today();
  const all = presetTarget ? rows.filter(r => r.audience === "all" || r.target_ids?.includes(presetTarget)) : rows;
  return (
    <div className="space-y-6">
      {!presetTarget && <WarnDaysBox />}
      {!presetTarget && <RenewReminders members={members} />}
      <section className="max-w-3xl space-y-3 rounded-2xl border-2 border-border bg-card p-4">
        <h2 className="text-lg font-bold">{presetTarget ? "এই সদস্যকে নোটিশ" : "নতুন নোটিশ"}</h2>
        {!presetTarget && <div className="text-sm font-semibold">কাকে পাঠাবেন
          <div className="mt-1 grid grid-cols-2 gap-1 sm:grid-cols-4">{AUD.map(([k, l]) => <Button key={k} type="button" size="sm" aria-pressed={f.audience === k} variant={f.audience === k ? "default" : "outline"} className={f.audience === k ? "" : "border-border text-foreground"} onClick={() => setF({ ...f, audience: k })}>{f.audience === k && <Check className="h-4 w-4" />}{l}</Button>)}</div></div>}
        {!presetTarget && f.audience === "selected" && <div className="space-y-2 rounded-lg border-2 border-border p-2">
          <Input placeholder="নাম, ইমেইল বা ফোন দিয়ে খুঁজুন" value={q} onChange={e => setQ(e.target.value)} />
          <p className="text-xs text-muted-foreground">বাছাই হয়েছে: {targets.length} জন</p>
          <div className="max-h-52 space-y-1 overflow-y-auto">{shown.map(m => <label key={m.id} className="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-muted">
            <input type="checkbox" checked={targets.includes(m.id)} onChange={e => setTargets(e.target.checked ? [...targets, m.id] : targets.filter(x => x !== m.id))} />
            <span data-no-tx className="font-semibold">{m.full_name || m.email}</span><span data-no-tx className="text-xs text-muted-foreground">{m.phone || m.email}</span></label>)}</div>
        </div>}
        <Textarea aria-label="বিস্তারিত" rows={4} placeholder="বিস্তারিত লিখুন — যেমন: আজ রাত ১২টায় মেইনটেন্যান্স" value={f.body_bn} maxLength={2000} onChange={e => setF({ ...f, body_bn: e.target.value })} />
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm font-semibold">ধরন
            <div className="mt-1 grid grid-cols-2 gap-1">{[["info", "সাধারণ"], ["urgent", "জরুরি (ব্যানার)"]].map(([k, l]) => <Button key={k} type="button" size="sm" aria-pressed={f.level === k} variant={f.level === k ? "default" : "outline"} className={f.level === k ? "" : "border-border text-foreground"} onClick={() => setF({ ...f, level: k })}>{f.level === k && <Check className="h-4 w-4" />}{l}</Button>)}</div></label>
          <label className="text-sm font-semibold">শুরু (ঐচ্ছিক)<Input type="date" className="mt-1" value={f.starts_on} onChange={e => setF({ ...f, starts_on: e.target.value })} /></label>
          <label className="text-sm font-semibold">শেষ (ঐচ্ছিক)<Input type="date" className="mt-1" value={f.ends_on} onChange={e => setF({ ...f, ends_on: e.target.value })} /></label>
        </div>
        <p className="text-xs text-muted-foreground">সাধারণ নোটিশ শুধু ঘণ্টা আইকনে দেখাবে; জরুরি নোটিশ স্ক্রিনের উপরে ব্যানারেও আসবে। শুরু-শেষ তারিখের বাইরে নোটিশ দেখাবে না।</p>
        <Button disabled={busy} onClick={add}>নোটিশ পাঠান</Button>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-bold">{presetTarget ? "এই সদস্যের কাছে যাওয়া নোটিশ" : "সব নোটিশ"}</h2>
        {all.length === 0 && <p className="py-6 text-center text-muted-foreground">এখনো কোনো নোটিশ নেই।</p>}
        {all.slice(0, more).map(r => {
          const live = r.enabled && (!r.starts_on || r.starts_on <= td) && (!r.ends_on || r.ends_on >= td);
          return <article key={r.id} className="flex items-start gap-3 rounded-lg border-2 border-border bg-card p-3">
            <div className="min-w-0 flex-1">
              <p className="font-bold"><span data-no-tx>{r.title_bn}</span> <span className={`ml-1 rounded px-1.5 py-0.5 text-xs ${r.level === "urgent" ? "bg-destructive/15 text-destructive" : "bg-primary/10 text-primary"}`}>{r.level === "urgent" ? "জরুরি" : "সাধারণ"}</span> <span className="text-xs text-muted-foreground">{live ? "· এখন দেখাচ্ছে" : "· দেখাচ্ছে না"}</span></p>
              {r.body_bn && <p data-no-tx className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{r.body_bn}</p>}
              <p className="mt-1 text-xs text-muted-foreground">{r.created_at.slice(0, 10)} · কাকে: <span data-no-tx className="break-all font-semibold text-foreground">{who(r)}</span> · পড়েছে: {reads[r.id] || 0} জন{r.starts_on ? ` · শুরু ${r.starts_on}` : ""}{r.ends_on ? ` · শেষ ${r.ends_on}` : ""}</p>
            </div>
            <Switch aria-label="চালু" checked={r.enabled} onCheckedChange={async enabled => { await t().update({ enabled }).eq("id", r.id); void load(); }} />
            <Button size="icon" variant="ghost" className="text-destructive" aria-label="মুছুন" onClick={async () => { if (!window.confirm("নোটিশটি মুছবেন?")) return; await t().delete().eq("id", r.id); void load(); }}><Trash2 className="h-4 w-4" /></Button>
          </article>;
        })}
        {all.length > more && <Button variant="outline" size="sm" onClick={() => setMore(more + 10)}>আরও দেখুন (বাকি {all.length - more} টা)</Button>}
      </section>
    </div>
  );
}

function WarnDaysBox() {
  const [d, setD] = useState<number | null>(null);
  useEffect(() => { void fetchWarnDays().then(setD); }, []);
  const save = async (n: number) => {
    const { error } = await db("app_defaults").upsert({ id: 2, data: { expiry_warn_days: n }, updated_at: new Date().toISOString() });
    if (error) { toast.error("সেভ হয়নি"); return; } setD(n); window.dispatchEvent(new Event("pf:warn-days")); toast.success(`মেয়াদ শেষের ${n} দিন আগে থেকে সতর্কতা যাবে`);
  };
  return <section className="max-w-3xl space-y-2 rounded-2xl border-2 border-border bg-card p-4">
    <h2 className="text-lg font-bold">মেয়াদের সতর্কতা কত দিন আগে</h2>
    <div className="grid grid-cols-3 gap-2">{[3, 5, 7].map(n => <Button key={n} aria-pressed={d === n} variant={d === n ? "default" : "outline"} className={d === n ? "ring-2 ring-success/40" : "border-border text-foreground"} onClick={() => save(n)}>{d === n && <Check className="h-4 w-4" />}{n} দিন</Button>)}</div>
    <p className="text-xs text-muted-foreground">সদস্যের স্ক্রিনে নিজে থেকেই হলুদ সতর্কতা আসবে; আপনাকে আলাদা করে পাঠাতে হবে না।</p>
  </section>;
}

function RenewReminders({ members }: { members: Member[] }) {
  const biz = useBusinessInfo();
  const [warnDays, setWarnDays] = useState(7);
  useEffect(() => { const f = () => void fetchWarnDays().then(setWarnDays); f(); window.addEventListener("pf:warn-days", f); return () => window.removeEventListener("pf:warn-days", f); }, []);
  const [rows, setRows] = useState<{ user_id: string; subscription_end: string }[]>([]);
  useEffect(() => {
    const end = new Date(Date.now() + warnDays * 86400000).toISOString().slice(0, 10);
    void db("account_access").select("user_id,subscription_end").not("subscription_end", "is", null).lte("subscription_end", end).order("subscription_end").then(({ data }: { data: typeof rows | null }) => setRows(data ?? []));
  }, [warnDays]);
  const byId = useMemo(() => new Map(members.map(m => [m.id, m])), [members]);
  const td = today();
  const list = rows.map(r => ({ ...r, m: byId.get(r.user_id) })).filter(r => r.m);
  return <section className="max-w-3xl space-y-2 rounded-2xl border-2 border-border bg-card p-4">
    <h2 className="text-lg font-bold">যাদের মেয়াদ শেষ বা {warnDays} দিনের মধ্যে শেষ হবে</h2>
    {list.length === 0 ? <p className="text-sm text-muted-foreground">এখন কেউ নেই।</p> : list.map(({ m, subscription_end }) => {
      const days = Math.round((Date.parse(subscription_end) - Date.parse(td)) / 86400000);
      const phone = (m!.phones?.[0] || m!.phone || "").replace(/\D/g, "");
      const wa = phone ? (phone.startsWith("880") ? phone : "88" + phone) : "";
      const msg = fillTemplate(days < 0 ? biz.remind_expired : biz.remind_soon, { days, date: subscription_end, phone: biz.phone, email: biz.email });
      return <div key={m!.id} className="flex items-center gap-2 rounded-lg border-2 border-border px-3 py-2 text-sm">
        <div className="min-w-0 flex-1"><p data-no-tx className="font-semibold">{m!.full_name || m!.email}</p>
          <p className={`text-xs ${days < 0 ? "text-destructive" : "text-muted-foreground"}`}>{days < 0 ? `মেয়াদ শেষ: ${subscription_end}` : `${days} দিন বাকি · ${subscription_end}`}</p></div>
        <Button size="sm" disabled={!wa} onClick={() => window.open(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`, "_blank")}><MessageCircle className="mr-1 h-4 w-4" />WhatsApp</Button>
      </div>;
    })}
  </section>;
}

export type Device = { device_id: string; label: string; first_seen: string; last_seen: string; last_ip?: string; last_place?: string };
export function MemberDevices({ id }: { id: string }) {
  const [rows, setRows] = useState<Device[] | null>(null), [all, setAll] = useState(false);
  const load = () => db("user_devices").select("device_id,label,first_seen,last_seen,last_ip,last_place").eq("user_id", id).order("last_seen", { ascending: false }).then(({ data }: { data: Device[] | null }) => setRows(data ?? []));
  useEffect(() => { void load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  if (!rows) return null;
  const online = (d: Device) => Date.now() - Date.parse(d.last_seen) < 3 * 60000;
  const signout = async () => {
    if (!window.confirm("এই সদস্যকে সব ডিভাইস থেকে বের করে দেবেন? আবার ঢুকতে পাসওয়ার্ড লাগবে।")) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any).rpc("admin_force_signout", { p_user: id });
    if (error) { toast.error("হয়নি"); return; } toast.success("এক-দুই মিনিটের মধ্যে সব ডিভাইস থেকে বের হয়ে যাবে"); void load();
  };
  return <div className="space-y-2">
    <p className="text-sm font-semibold">মোট ডিভাইস: {rows.length} · এখন অনলাইন: {rows.filter(online).length}</p>
    {rows.some(d => Date.now() - Date.parse(d.last_seen) > 30 * 86400000) && <Button variant="outline" size="sm" onClick={async () => { if (!window.confirm("৩০ দিনের বেশি পুরোনো সব ডিভাইস তালিকা থেকে মুছবেন?")) return; try { await adminCall("device-prune", { id }); toast.success("পুরোনো ডিভাইস মুছেছে"); void load(); } catch (e) { toast.error((e as Error).message); } }}>৩০ দিনের বেশি পুরোনো সব মুছুন</Button>}
    {rows.length === 0 ? <p className="text-sm text-muted-foreground">এখনো কোনো ডিভাইসের তথ্য নেই।</p> : (all ? rows : rows.slice(0, 5)).map(d => <div key={d.device_id} className="flex items-center gap-2 rounded-lg border-2 border-border px-3 py-2 text-sm">
      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${online(d) ? "bg-success" : "bg-muted-foreground/40"}`} />
      <span className="min-w-0 flex-1"><span className="block font-semibold">{d.label || "ডিভাইস"}</span>{d.last_ip ? <span className="block break-all text-xs text-muted-foreground">IP: {d.last_ip}{d.last_place ? ` · ${d.last_place}` : ""}</span> : null}</span>
      <span className="text-xs text-muted-foreground">{online(d) ? "এখন অনলাইন" : `শেষ দেখা: ${new Date(d.last_seen).toLocaleString("en-GB")}`}</span>
      <Button variant="ghost" size="icon" aria-label="তালিকা থেকে মুছুন" onClick={async () => { if (!window.confirm("এই ডিভাইস তালিকা থেকে মুছবেন? আবার ঢুকলে আবার দেখাবে।")) return; try { await adminCall("device-delete", { id, device: d.device_id }); setRows(rows.filter(x => x.device_id !== d.device_id)); } catch (e) { toast.error((e as Error).message); } }}><Trash2 className="h-4 w-4" /></Button>
    </div>)}
    {rows.length > 5 && <Button variant="outline" size="sm" onClick={() => setAll(!all)}>{all ? "কম দেখুন" : `আরও দেখুন (বাকি ${rows.length - 5} টা)`}</Button>}
    <Button variant="outline" size="sm" className="text-destructive" onClick={signout}><LogOut className="mr-1 h-4 w-4" />সব ডিভাইস থেকে বের করে দিন</Button>
    <div className="pt-3"><NoticeManager presetTarget={id} /></div>
  </div>;
}
