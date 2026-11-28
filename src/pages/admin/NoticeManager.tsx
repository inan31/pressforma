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
import { reminderFor, loadReminders, useReminders, REMINDER_KEYS, REMINDER_LABEL_EN, type ReminderKey, type Reminders } from "@/lib/reminders";

type Row = { id: string; title_bn: string; body_bn: string; title_en: string; body_en: string; level: string; starts_on: string | null; ends_on: string | null; enabled: boolean; created_at: string; audience: string; target_ids: string[] };
type Member = { id: string; email: string; full_name: string; phone: string; phones: string[] | null };
const empty = { title_bn: "", body_bn: "", title_en: "", body_en: "", level: "info", starts_on: "", ends_on: "", audience: "all" };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (t: string) => (supabase as any).from(t);
const t = () => db("notices");
const AUD: [string, string][] = [["all", "All Members"], ["selected", "Selected Members"], ["expired", "Expired Members"], ["hold", "Members on Hold"]];
const audLabel = (a: string, n: number) => a === "selected" ? `${n} selected` : (AUD.find(x => x[0] === a)?.[1] ?? "All Members");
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
    if (!f.body_bn.trim()) { toast.error("Enter notice details"); return; }
    if (f.starts_on && f.ends_on && f.starts_on > f.ends_on) { toast.error("Start date cannot be after end date"); return; }
    if (f.audience === "selected" && !targets.length) { toast.error("Select at least one member"); return; }
    setBusy(true);
    const { error } = await t().insert({ ...f, ...splitDetails(f.body_bn), title_en: "", body_en: "", target_ids: f.audience === "selected" ? targets : [], starts_on: f.starts_on || null, ends_on: f.ends_on || null });
    setBusy(false);
    if (error) { toast.error("Could not send notice"); return; }
    toast.success("Notice sent"); setF(presetTarget ? { ...empty, audience: "selected" } : empty); if (!presetTarget) setTargets([]); void load();
  };
  const [more, setMore] = useState(5);
  const [pane, setPane] = useState<"notice" | "remind">(() => (typeof window !== "undefined" && window.location.hash === "#reminders" ? "remind" : "notice"));
  const pick = (k: "notice" | "remind") => { setPane(k); try { history.replaceState(null, "", `${location.pathname}${location.search}${k === "remind" ? "#reminders" : "#notices"}`); } catch { /* ignore */ } };
  const byId = useMemo(() => new Map(members.map(m => [m.id, m])), [members]);
  const who = (r: Row) => r.audience === "selected" ? (r.target_ids ?? []).map(x => byId.get(x)?.email || "Unknown").join(", ") : audLabel(r.audience, 0);
  const td = today();
  const all = presetTarget ? rows.filter(r => r.target_ids?.includes(presetTarget)) : rows;
  return (
    <div className="space-y-6">
      {!presetTarget && <div className="grid max-w-3xl grid-cols-2 gap-2">{([["notice", "Notices"], ["remind", "Reminders"]] as const).map(([k, l]) => <Button key={k} type="button" size="lg" variant={pane === k ? "default" : "outline"} aria-pressed={pane === k} onClick={() => pick(k)}>{l}</Button>)}</div>}
      {!presetTarget && pane === "remind" && <><WarnDaysBox /><RenewReminders members={members} /><ReminderTexts /></>}
      {(presetTarget || pane === "notice") && <>
      <section className="max-w-3xl space-y-3 rounded-2xl border-2 border-border bg-card p-4">
        <h2 className="text-lg font-bold">{presetTarget ? "Send Notice to This Member" : "New Notice"}</h2>
        {!presetTarget && <div className="text-sm font-semibold">Audience
          <div className="mt-1 grid grid-cols-2 gap-1 sm:grid-cols-4">{AUD.map(([k, l]) => <Button key={k} type="button" size="sm" aria-pressed={f.audience === k} variant={f.audience === k ? "default" : "outline"} className={f.audience === k ? "" : "border-border text-foreground"} onClick={() => setF({ ...f, audience: k })}>{f.audience === k && <Check className="h-4 w-4" />}{l}</Button>)}</div></div>}
        {!presetTarget && f.audience === "selected" && <div className="space-y-2 rounded-lg border-2 border-border p-2">
          <Input placeholder="Search by name, email, or phone" value={q} onChange={e => setQ(e.target.value)} />
          <p className="text-xs text-muted-foreground">Selected: {targets.length}</p>
          <div className="max-h-52 space-y-1 overflow-y-auto">{shown.map(m => <label key={m.id} className="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-muted">
            <input type="checkbox" checked={targets.includes(m.id)} onChange={e => setTargets(e.target.checked ? [...targets, m.id] : targets.filter(x => x !== m.id))} />
            <span data-no-tx className="font-semibold">{m.full_name || m.email}</span><span data-no-tx className="text-xs text-muted-foreground">{m.phone || m.email}</span></label>)}</div>
        </div>}
        <Textarea aria-label="Details" rows={4} placeholder="Write notice details (first line becomes the title)" value={f.body_bn} maxLength={2000} onChange={e => setF({ ...f, body_bn: e.target.value })} />
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm font-semibold">Priority
            <div className="mt-1 grid grid-cols-2 gap-1">{[["info", "Normal"], ["urgent", "Urgent (Banner)"]].map(([k, l]) => <Button key={k} type="button" size="sm" aria-pressed={f.level === k} variant={f.level === k ? "default" : "outline"} className={f.level === k ? "" : "border-border text-foreground"} onClick={() => setF({ ...f, level: k })}>{f.level === k && <Check className="h-4 w-4" />}{l}</Button>)}</div></label>
          <label className="text-sm font-semibold">Start Date (Optional)<Input type="date" className="mt-1" value={f.starts_on} onChange={e => setF({ ...f, starts_on: e.target.value })} /></label>
          <label className="text-sm font-semibold">End Date (Optional)<Input type="date" className="mt-1" value={f.ends_on} onChange={e => setF({ ...f, ends_on: e.target.value })} /></label>
        </div>
        <p className="text-xs text-muted-foreground">Normal notices appear in the bell menu; urgent notices also display as a top banner. Notices are hidden outside their start/end dates.</p>
        <Button disabled={busy} onClick={add}>Send Notice</Button>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-bold">{presetTarget ? "Notices Sent to This Member" : "All Notices"}</h2>
        {all.length === 0 && <p className="py-6 text-center text-muted-foreground">No notices yet.</p>}
        {all.slice(0, more).map(r => {
          const live = r.enabled && (!r.starts_on || r.starts_on <= td) && (!r.ends_on || r.ends_on >= td);
          return <article key={r.id} className="flex items-start gap-3 rounded-lg border-2 border-border bg-card p-3">
            <div className="min-w-0 flex-1">
              <p className="font-bold"><span data-no-tx>{r.title_bn}</span> <span className={`ml-1 rounded px-1.5 py-0.5 text-xs ${r.level === "urgent" ? "bg-destructive/15 text-destructive" : "bg-primary/10 text-primary"}`}>{r.level === "urgent" ? "Urgent" : "Normal"}</span> <span className="text-xs text-muted-foreground">{live ? "· Live" : "· Inactive"}</span></p>
              {r.body_bn && <p data-no-tx className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{r.body_bn}</p>}
              <p className="mt-1 text-xs text-muted-foreground">{r.created_at.slice(0, 10)} · To: <span data-no-tx className="break-all font-semibold text-foreground">{who(r)}</span> · Read by: {reads[r.id] || 0}{r.starts_on ? ` · Start ${r.starts_on}` : ""}{r.ends_on ? ` · End ${r.ends_on}` : ""}</p>
            </div>
            <Switch aria-label="Enabled" checked={r.enabled} onCheckedChange={async enabled => { await t().update({ enabled }).eq("id", r.id); void load(); }} />
            <Button size="icon" variant="ghost" className="text-destructive" aria-label="Delete" onClick={async () => { if (!window.confirm("Delete this notice?")) return; await t().delete().eq("id", r.id); void load(); }}><Trash2 className="h-4 w-4" /></Button>
          </article>;
        })}
        {all.length > more && <Button variant="outline" size="sm" onClick={() => setMore(more + 10)}>Show more ({all.length - more} remaining)</Button>}
      </section>
      </>}
    </div>
  );
}

function WarnDaysBox() {
  const [d, setD] = useState<number | null>(null);
  useEffect(() => { void fetchWarnDays().then(setD); }, []);
  const save = async (n: number) => {
    const { error } = await db("app_defaults").upsert({ id: 2, data: { expiry_warn_days: n }, updated_at: new Date().toISOString() });
    if (error) { toast.error("Save failed"); return; } setD(n); window.dispatchEvent(new Event("pf:warn-days")); toast.success(`Expiry warning set to ${n} days before expiration`);
  };
  return <section className="max-w-3xl space-y-2 rounded-2xl border-2 border-border bg-card p-4">
    <h2 className="text-lg font-bold">Expiry Warning Notice Period</h2>
    <div className="grid grid-cols-3 gap-2">{[3, 5, 7].map(n => <Button key={n} aria-pressed={d === n} variant={d === n ? "default" : "outline"} className={d === n ? "ring-2 ring-success/40" : "border-border text-foreground"} onClick={() => save(n)}>{d === n && <Check className="h-4 w-4" />}{n} days</Button>)}</div>
    <p className="text-xs text-muted-foreground">An automatic warning banner appears for members this many days before expiry.</p>
  </section>;
}

type AccRow = { user_id: string; status: string; hold_reason: string; subscription_start: string | null; subscription_end: string | null; trial_starts_at: string | null; trial_ends_at: string | null };
function RenewReminders({ members }: { members: Member[] }) {
  const [warnDays, setWarnDays] = useState(7);
  useEffect(() => { const f = () => void fetchWarnDays().then(setWarnDays); f(); window.addEventListener("pf:warn-days", f); return () => window.removeEventListener("pf:warn-days", f); }, []);
  const [rows, setRows] = useState<AccRow[]>([]);
  const [admins, setAdmins] = useState<Set<string>>(new Set());
  const [only, setOnly] = useState<ReminderKey | "all">("all");
  const [more, setMore] = useState(10);
  const [hidden, setHidden] = useState<Record<string, string>>({});
  useEffect(() => { void db("site_pages").select("data").eq("slug", "reminder-hidden").maybeSingle().then(({ data }: { data: { data: { hidden?: Record<string, string> } } | null }) => setHidden(data?.data?.hidden ?? {})); }, []);
  const hide = async (uid: string, mark: string) => {
    if (!window.confirm("Dismiss this reminder? It will also be hidden for the member.")) return;
    const next = { ...hidden, [uid]: mark };
    const { error } = await db("site_pages").upsert({ slug: "reminder-hidden", data: { hidden: next }, updated_at: new Date().toISOString() });
    if (error) return toast.error("Could not dismiss reminder");
    setHidden(next); toast.success("Reminder dismissed");
  };
  useEffect(() => {
    void db("account_access").select("user_id,status,hold_reason,subscription_start,subscription_end,trial_starts_at,trial_ends_at").then(({ data }: { data: AccRow[] | null }) => setRows(data ?? []));
    void db("user_roles").select("user_id").eq("role", "admin").then(({ data }: { data: { user_id: string }[] | null }) => setAdmins(new Set((data ?? []).map(x => x.user_id))));
  }, []);
  const byId = useMemo(() => new Map(members.map(m => [m.id, m])), [members]);
  const list = useMemo(() => rows.filter(r => !admins.has(r.user_id)).map(r => ({ r, m: byId.get(r.user_id), rem: reminderFor(r, Date.now(), warnDays) })).filter(x => x.m && x.rem && hidden[x.r.user_id] !== `${x.rem.key}:${x.rem.date}`).sort((x, y) => REMINDER_KEYS.indexOf(x.rem!.key) - REMINDER_KEYS.indexOf(y.rem!.key)), [rows, admins, byId, warnDays, hidden]);
  const counts = (k: ReminderKey) => list.filter(x => x.rem!.key === k).length;
  const shown = only === "all" ? list : list.filter(x => x.rem!.key === only);
  const tone = (k: ReminderKey) => k.endsWith("start") ? "bg-success/15 text-success" : k.endsWith("soon") ? "bg-warning/20 text-warning" : "bg-destructive/10 text-destructive";
  return <section className="max-w-3xl space-y-3 rounded-2xl border-2 border-border bg-card p-4">
    <h2 className="text-lg font-bold">Active Reminders — Member Status</h2>
    <p className="text-xs text-muted-foreground">These reminders appear automatically in each member's notification bell.</p>
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant={only === "all" ? "default" : "outline"} onClick={() => setOnly("all")}>All ({list.length})</Button>
      {REMINDER_KEYS.map(k => <Button key={k} size="sm" variant={only === k ? "default" : "outline"} onClick={() => setOnly(k)}>{REMINDER_LABEL_EN[k]} ({counts(k)})</Button>)}
    </div>
    {shown.length === 0 ? <p className="text-sm text-muted-foreground">No members in this group.</p> : shown.slice(0, more).map(({ m, rem }) => {
      const dateTxt = rem!.date.split("-").reverse().join("/");
      return <div key={m!.id} className="flex items-start gap-2 rounded-lg border-2 border-border px-3 py-2 text-sm"><div className="min-w-0 flex-1">
        <p data-no-tx className="font-semibold">{m!.full_name || m!.email}</p>
        <p className="text-xs"><span className={`rounded-full px-2 py-0.5 font-bold ${tone(rem!.key)}`}>{REMINDER_LABEL_EN[rem!.key]}</span> <span className="text-muted-foreground">{rem!.key.endsWith("soon") ? `${rem!.days} day(s) left · ` : ""}{dateTxt}</span></p>
      </div><Button size="icon" variant="ghost" className="text-destructive" aria-label="Dismiss" onClick={() => void hide(m!.id, `${rem!.key}:${rem!.date}`)}><Trash2 className="h-4 w-4" /></Button></div>;
    })}
    {shown.length > more && <Button variant="outline" size="sm" onClick={() => setMore(more + 10)}>Show more ({shown.length - more} remaining)</Button>}
  </section>;
}

function ReminderTexts() {
  const [r, setR] = useState<Reminders | null>(null), [busy, setBusy] = useState(false);
  useEffect(() => { void loadReminders(true).then(setR); }, []);
  if (!r) return null;
  const save = async () => {
    setBusy(true);
    const { error } = await db("site_pages").upsert({ slug: "reminders", data: r, updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) { toast.error("Save failed"); return; }
    void loadReminders(true); toast.success("Reminder messages saved");
  };
  return <section className="max-w-3xl space-y-3 rounded-2xl border-2 border-border bg-card p-4">
    <h2 className="text-lg font-bold">Reminder Templates</h2>
    <p className="text-xs text-muted-foreground" data-no-tx>{"{days} = days left, {date} = end date, {total} = total days, {phone} = your phone, {email} = your email"}</p>
    {REMINDER_KEYS.map(k => <div key={k} className="space-y-1 rounded-lg border border-border p-2">
      <b className="text-sm">{REMINDER_LABEL_EN[k]} (Bangla)</b>
      <Textarea data-no-tx rows={2} maxLength={1000} value={r[k]} onChange={e => setR({ ...r, [k]: e.target.value })} />
      <details><summary className="cursor-pointer text-xs text-muted-foreground">English text</summary><Textarea data-no-tx rows={2} maxLength={1000} value={r[`${k}_en`]} onChange={e => setR({ ...r, [`${k}_en`]: e.target.value })} /></details>
    </div>)}
    <Button disabled={busy} onClick={save}>Save</Button>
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
    if (!window.confirm("Sign this member out of all devices? They will need to enter their password to sign in again.")) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any).rpc("admin_force_signout", { p_user: id });
    if (error) { toast.error("Action failed"); return; } toast.success("Member will be signed out of all devices within 1–2 minutes"); void load();
  };
  return <div className="space-y-2">
    <p className="text-sm font-semibold">Total devices: {rows.length} · Online now: {rows.filter(online).length}</p>
    {rows.some(d => Date.now() - Date.parse(d.last_seen) > 30 * 86400000) && <Button variant="outline" size="sm" onClick={async () => { if (!window.confirm("Remove all devices inactive for more than 30 days?")) return; try { await adminCall("device-prune", { id }); toast.success("Old devices removed"); void load(); } catch (e) { toast.error((e as Error).message); } }}>Remove devices older than 30 days</Button>}
    {rows.length === 0 ? <p className="text-sm text-muted-foreground">No device history yet.</p> : (all ? rows : rows.slice(0, 5)).map(d => <div key={d.device_id} className="flex items-center gap-2 rounded-lg border-2 border-border px-3 py-2 text-sm">
      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${online(d) ? "bg-success" : "bg-muted-foreground/40"}`} />
      <span className="min-w-0 flex-1"><span className="block font-semibold">{d.label || "Device"}</span>{d.last_ip ? <span className="block break-all text-xs text-muted-foreground">IP: {d.last_ip}{d.last_place ? ` · ${d.last_place}` : ""}</span> : null}</span>
      <span className="text-xs text-muted-foreground">{online(d) ? "Online now" : `Last seen: ${new Date(d.last_seen).toLocaleString("en-GB")}`}</span>
      <Button variant="ghost" size="icon" aria-label="Remove from list" onClick={async () => { if (!window.confirm("Remove this device from the list? It will reappear if they sign in from it again.")) return; try { await adminCall("device-delete", { id, device: d.device_id }); setRows(rows.filter(x => x.device_id !== d.device_id)); } catch (e) { toast.error((e as Error).message); } }}><Trash2 className="h-4 w-4" /></Button>
    </div>)}
    {rows.length > 5 && <Button variant="outline" size="sm" onClick={() => setAll(!all)}>{all ? "Show less" : `Show more (${rows.length - 5} more)`}</Button>}
    <Button variant="outline" size="sm" className="text-destructive" onClick={signout}><LogOut className="mr-1 h-4 w-4" />Sign Out All Devices</Button>
  </div>;
}

// What this member has received: notices visible to them (same rule as notice_visible) with read status, plus their current reminder.
export function MemberNoticeHistory({ userId, access }: { userId: string; access: Partial<AccRow> | null | undefined }) {
  const [rows, setRows] = useState<Row[]>([]); const [read, setRead] = useState<Map<string, string>>(new Map()); const [more, setMore] = useState(10);
  useEffect(() => {
    void db("notices").select("*").order("created_at", { ascending: false }).limit(200).then(({ data }: { data: Row[] | null }) => setRows(data ?? []));
    void db("notice_reads").select("notice_id,read_at").eq("user_id", userId).then(({ data }: { data: { notice_id: string; read_at: string }[] | null }) => setRead(new Map((data ?? []).map(x => [x.notice_id, x.read_at]))));
  }, [userId]);
  const today = new Date().toISOString().slice(0, 10);
  const mine = rows.filter(r => r.audience === "all" || (r.audience === "selected" && r.target_ids?.includes(userId)) || (r.audience === "hold" && access?.status === "hold") || (r.audience === "expired" && !!access?.subscription_end && access.subscription_end < today));
  const rem = access ? reminderFor({ user_id: userId, status: "", hold_reason: "", subscription_start: null, subscription_end: null, trial_starts_at: null, trial_ends_at: null, ...access } as AccRow, Date.now(), 7) : null;
  return <section className="max-w-3xl space-y-2 rounded-2xl border-2 border-border bg-card p-4">
    <h2 className="text-lg font-bold">Received by This Member</h2>
    {rem && <p className="text-sm">Current reminder: <span className="font-bold">{REMINDER_LABEL_EN[rem.key]}</span> <span className="text-muted-foreground">{rem.date.split("-").reverse().join("/")}</span></p>}
    {mine.length === 0 ? <p className="text-sm text-muted-foreground">No notices sent.</p> : mine.slice(0, more).map(r => <div key={r.id} className="rounded-lg border-2 border-border px-3 py-2 text-sm">
      <p data-no-tx className="font-semibold break-words">{r.title_bn}</p>
      <p className="text-xs text-muted-foreground">{r.created_at.slice(0, 10).split("-").reverse().join("/")} · {r.audience === "selected" ? "Direct" : "Broadcast"}{!r.enabled ? " · Disabled" : ""} · <span className={read.has(r.id) ? "font-bold text-success" : "font-bold text-destructive"}>{read.has(r.id) ? "Read" : "Unread"}</span></p>
    </div>)}
    {mine.length > more && <Button variant="outline" size="sm" onClick={() => setMore(more + 10)}>Show more ({mine.length - more} more)</Button>}
  </section>;
}
