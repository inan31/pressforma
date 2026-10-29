import { useBusinessInfo, withContact, fillTemplate } from "@/lib/businessInfo";
import { reminderFor, useReminders, REMINDER_LABEL, REMINDER_TITLE_EN } from "@/lib/reminders";
// Member notices: admin-written notices + own membership expiry warning, shown as a bell list and top banners.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, X, AlertTriangle, Info } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/lib/i18n";
import { DEFAULT_WARN_DAYS, mustSignOut } from "@/lib/adminRules";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import Linkify from "@/components/Linkify";
import { accessKind, accessText, noticeForMe } from "@/lib/accessMessage";

export type Notice = { id: string; title_bn: string; body_bn: string; title_en: string; body_en: string; level: string; created_at: string; audience?: string; target_ids?: string[]; starts_on?: string | null; ends_on?: string | null };
type Item = { id: string; title: string; body: string; level: "info" | "urgent" | "warn" | "danger"; plans?: boolean; at?: string };
const whenText = (iso?: string) => { if (!iso) return ""; const d = new Date(iso); if (isNaN(d.getTime())) return ""; const p = (n: number) => String(n).padStart(2, "0"); let h = d.getHours(); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}, ${h}:${p(d.getMinutes())} ${ap}`; };
const READ = "pf.notice.read", HIDE = "pf.notice.hidden";
const SEEN_EVT = "pf-notice-seen";
const getSet = (k: string, legacy?: string) => new Set<string>(JSON.parse(localStorage.getItem(k) ?? (legacy ? localStorage.getItem(legacy) : null) ?? "[]"));
const putSet = (k: string, s: Set<string>) => localStorage.setItem(k, JSON.stringify([...s].slice(-300)));
const isUuid = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

/** Saves "seen" marks online so every phone of this member agrees. Admin notices go to notice_reads, reminders/banners to notice_seen_keys. */
async function pushSeen(uid: string, ids: string[]): Promise<boolean> {
  const u = ids.filter(isUuid), o = ids.filter(i => !isUuid(i));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = (t: string) => (supabase as any).from(t);
  const [a, b] = await Promise.all([
    u.length ? db("notice_reads").upsert(u.map(id => ({ notice_id: id, user_id: uid })), { onConflict: "notice_id,user_id", ignoreDuplicates: true }) : { error: null },
    o.length ? db("notice_seen_keys").upsert(o.map(k => ({ user_id: uid, item_key: k.slice(0, 200) })), { onConflict: "user_id,item_key", ignoreDuplicates: true }) : { error: null },
  ]).catch(() => [{ error: true }, { error: true }]);
  return !a.error && !b.error;
}

/**
 * Seen marks for one member: local copy (works offline) merged with the online copy.
 * `ready` stays false until the online copy arrives (or 4s / offline), so a new phone never flashes old notices as new.
 * Marks seen only on this phone (e.g. saved while offline) are uploaded later.
 */
function useSeen(uid: string | undefined, base: string, items: Item[]) {
  const k = uid ? `${base}:${uid}` : base;
  const [seen, setSeen] = useState(() => getSet(k, base));
  const [server, setServer] = useState<Set<string> | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!uid) return;
    setSeen(getSet(k, base)); setReady(false); setServer(null);
    let alive = true;
    const t = window.setTimeout(() => alive && setReady(true), 4000);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = (tb: string) => (supabase as any).from(tb);
    void Promise.all([db("notice_reads").select("notice_id").eq("user_id", uid), db("notice_seen_keys").select("item_key").eq("user_id", uid)])
      .then(([a, b]: { data: Record<string, string>[] | null; error: unknown }[]) => {
        if (!alive) return;
        if (a.error || b.error) { setReady(true); return; }
        const srv = new Set<string>([...(a.data ?? []).map(r => r.notice_id), ...(b.data ?? []).map(r => r.item_key)]);
        const s = getSet(k, base); srv.forEach(id => s.add(id)); putSet(k, s);
        setSeen(s); setServer(srv); setReady(true);
      }).catch(() => alive && setReady(true));
    const sync = () => setSeen(getSet(k, base));
    window.addEventListener(SEEN_EVT, sync);
    return () => { alive = false; clearTimeout(t); window.removeEventListener(SEEN_EVT, sync); };
  }, [uid, k, base]);
  // Upload marks this phone has but the server lacks (only for notices that still exist).
  useEffect(() => {
    if (!uid || !server) return;
    const miss = items.filter(i => seen.has(i.id) && !server.has(i.id)).map(i => i.id);
    if (miss.length) void pushSeen(uid, miss).then(ok => { if (ok) setServer(p => new Set([...(p ?? []), ...miss])); });
  }, [uid, server, items, seen]);
  const mark = (ids: string[]) => {
    const s = getSet(k, base); ids.forEach(id => s.add(id)); putSet(k, s); setSeen(new Set(s));
    window.dispatchEvent(new Event(SEEN_EVT));
    const nw = ids.filter(id => !server?.has(id));
    if (uid && nw.length) void pushSeen(uid, nw).then(ok => { if (ok) setServer(p => new Set([...(p ?? []), ...nw])); });
  };
  return { seen, ready, mark };
}

/** Admin-chosen expiry warning days live in app_defaults row 2 (row 1 is the member settings snapshot). */
export async function fetchWarnDays(): Promise<number> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await (supabase as any).from("app_defaults").select("data").eq("id", 2).maybeSingle();
  const n = Number(data?.data?.expiry_warn_days);
  return n > 0 ? n : DEFAULT_WARN_DAYS;
}

export function useItems() {
  const { user, access, isAdmin } = useAuth();
  const { lang } = useI18n(); const bn = lang === "bn"; const biz = useBusinessInfo(); const rems = useReminders();
  const [rows, setRows] = useState<Notice[]>([]);
  const [warn, setWarn] = useState(DEFAULT_WARN_DAYS);
  const [hiddenRem, setHiddenRem] = useState("");
  useEffect(() => {
    if (!user) { setRows([]); return; }
    void fetchWarnDays().then(setWarn).catch(() => {});
    void supabase.from("site_pages").select("data").eq("slug", "reminder-hidden").maybeSingle().then(({ data }) => setHiddenRem(String(((data?.data as { hidden?: Record<string, string> } | null)?.hidden ?? {})[user.id] ?? "")));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const load = () => (supabase as any).from("notices").select("id,title_bn,body_bn,title_en,body_en,level,created_at,audience,target_ids,starts_on,ends_on").eq("enabled", true).order("created_at", { ascending: false }).limit(30).then(({ data }: { data: Notice[] | null }) => setRows(data ?? []));
    load(); const t = window.setInterval(load, 120000); return () => clearInterval(t);
  }, [user]);
  return useMemo<Item[]>(() => {
    const out: Item[] = [];
    const kind = access && !isAdmin ? accessKind(access) : "ok";
    const rem = access && !isAdmin ? reminderFor(access, Date.now(), warn) : null;
    if (rem && hiddenRem !== `${rem.key}:${rem.date}`) {
      const tpl = bn ? rems[rem.key] : rems[`${rem.key}_en`];
      out.push({ id: `rem-${rem.key}-${rem.date}-${rem.days}`, level: rem.key === "trial_start" || rem.key === "sub_start" ? "info" : rem.key === "trial_soon" || rem.key === "sub_soon" ? "warn" : "danger",
        title: bn ? REMINDER_LABEL[rem.key] : REMINDER_TITLE_EN[rem.key], body: fillTemplate(tpl, { days: rem.days, date: rem.date.split("-").reverse().join("/"), total: rem.total, phone: biz.phone, email: biz.email }), plans: rem.key !== "sub_start" });
    } else {
      const msg = accessText(kind, bn, access?.trial_ends_at);
      if (msg && kind !== "ok") out.push({ id: `acc-${kind}-${access?.trial_ends_at ?? ""}`, level: kind === "trial" ? "info" : kind === "pending" ? "warn" : "danger", title: msg.title, body: msg.body, plans: kind !== "hold" });
    }
    for (const r of rows.filter(r => user && noticeForMe(r, user.id, access))) out.push({ id: r.id, level: r.level === "urgent" ? "urgent" : "info", title: (!bn && r.title_en) || r.title_bn, body: (!bn && r.body_en) || r.body_bn, at: r.created_at });
    return out.map((o) => ({ ...o, body: withContact(o.body, biz) }));
  }, [rows, access, isAdmin, bn, warn, biz, user, rems]);
}

const tone = (l: Item["level"]) => l === "info" ? "border-primary/40 bg-primary/10 text-foreground" : l === "warn" ? "border-warning/60 bg-warning/15 text-foreground" : "border-destructive/60 bg-destructive/10 text-foreground";

const bar = (l: Item["level"]) => l === "info" || l === "urgent" ? "border-primary/40 bg-primary/10 text-foreground" : l === "warn" ? "border-warning/60 bg-warning/20 text-foreground" : "border-destructive/50 bg-destructive/10 text-foreground";

export function NoticeBell() {
  const items = useItems(); const { user } = useAuth(); const { lang } = useI18n(); const bn = lang === "bn";
  const { seen: read, ready, mark } = useSeen(user?.id, READ, items);
  const unread = ready ? items.filter(i => !read.has(i.id)).length : 0;
  return (
    <Popover onOpenChange={o => { if (o && items.length) mark(items.map(i => i.id)); }}>
      <PopoverTrigger asChild>
        <button aria-label={bn ? "নোটিশ" : "Notices"} className="relative inline-flex h-[30px] w-[30px] items-center justify-center rounded-md border border-border bg-surface text-foreground hover:bg-muted">
          <Bell className="h-4 w-4" />
          {unread > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full !bg-destructive px-1 text-[10px] font-bold !text-destructive-foreground">{unread}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 max-h-[70vh] overflow-y-auto p-2">
        <p className="px-2 py-1 text-sm font-bold">{bn ? "নোটিশ বোর্ড" : "Notice board"}</p>
        {items.length === 0 ? <p className="px-2 py-6 text-center text-sm text-muted-foreground">{bn ? "কোনো নোটিশ নেই" : "No notices"}</p>
          : items.slice(0, 5).map(i => <div key={i.id} className={cn("mt-2 rounded-lg border-2 p-2.5", tone(i.level))}><p className="text-sm font-bold">{i.title}</p>{i.at && <p className="text-[11px] text-muted-foreground" data-no-tx>{whenText(i.at)}</p>}{i.body && <p className="mt-1 whitespace-pre-line break-words text-xs"><Linkify text={i.body} /></p>}</div>)}
        <Link to="/notices" className="mt-2 block rounded-md border-2 border-border py-2 text-center text-sm font-bold hover:bg-muted">{bn ? "সব নোটিশ দেখুন" : "All notices"}{items.length > 5 ? ` (${items.length})` : ""}</Link>
      </PopoverContent>
    </Popover>
  );
}

export function NoticeBanners() {
  const items = useItems(); const { user } = useAuth(); const { lang } = useI18n(); const bn = lang === "bn";
  const { seen: hidden, ready, mark } = useSeen(user?.id, HIDE, items);
  const show = ready ? items.filter(i => (i.level !== "info" || i.id.startsWith("acc-")) && !hidden.has(i.id)) : [];
  if (!show.length) return null;
  return <div className="w-full">{show.map(i => (
    <div key={i.id} className={cn("w-full border-b-2", bar(i.level))}><div className="container flex items-start gap-2 py-2.5">
      {i.level === "urgent" || i.level === "info" ? <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />}
      <div className="min-w-0 flex-1"><p className="text-sm font-bold">{i.title}</p>{i.at && <p className="text-[11px] text-muted-foreground" data-no-tx>{whenText(i.at)}</p>}{i.body && <p className="break-words text-xs"><Linkify text={i.body} /></p>}{i.plans && <Link to="/plans" className="mt-1.5 inline-block rounded-md bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground">{bn ? "প্ল্যান ও দাম দেখুন" : "View plans & pricing"}</Link>}</div>
      <button aria-label="close" onClick={() => mark([i.id])}><X className="h-4 w-4" /></button>
    </div></div>))}</div>;
}

/** Reports this device as online once a minute while signed in. */
export function DeviceHeartbeat() {
  const { user } = useAuth();
  useEffect(() => {
    if (!user) return;
    let id = localStorage.getItem("pf.device");
    if (!id) { id = crypto.randomUUID(); localStorage.setItem("pf.device", id); }
    const ua = navigator.userAgent;
    const kind = /Mobi|Android|iPhone/i.test(ua) ? "মোবাইল" : /iPad|Tablet/i.test(ua) ? "ট্যাব" : "কম্পিউটার";
    const br = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
    const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "";
    const beat = () => { if (document.visibilityState !== "visible") return;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      void (supabase as any).from("forced_signouts").select("at").eq("user_id", user.id).maybeSingle().then(({ data }: { data: { at: string } | null }) => {
        if (mustSignOut(data?.at, user.last_sign_in_at)) void supabase.auth.signOut();
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      void (supabase as any).from("user_devices").upsert({ user_id: user.id, device_id: id, label: `${kind} · ${os} · ${br}`.slice(0, 120), last_seen: new Date().toISOString() }).then(() => {}); };
    beat(); const t = window.setInterval(beat, 60000);
    // Once per session: record this device's IP (after the first heartbeat created the row).
    const ipKey = `pf.ipseen.${user.id}`;
    const ipTimer = sessionStorage.getItem(ipKey) ? 0 : window.setTimeout(() => { sessionStorage.setItem(ipKey, "1"); void supabase.functions.invoke("device-seen", { body: { device_id: id } }).catch(() => {}); }, 4000);
    document.addEventListener("visibilitychange", beat);
    return () => { clearInterval(t); clearTimeout(ipTimer); document.removeEventListener("visibilitychange", beat); };
  }, [user]);
  return null;
}

/** Opening the full notice page counts as reading every notice shown (on all phones). */
export function useMarkPageSeen(items: Item[]) {
  const { user } = useAuth();
  const { ready, seen, mark } = useSeen(user?.id, READ, items);
  useEffect(() => {
    if (!ready) return;
    const nw = items.filter(i => !seen.has(i.id)).map(i => i.id);
    if (nw.length) mark(nw);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, items]);
}
