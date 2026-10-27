import { useBusinessInfo, withContact, fillTemplate } from "@/lib/businessInfo";
import { reminderFor, useReminders, REMINDER_LABEL, REMINDER_TITLE_EN } from "@/lib/reminders";
// Member notices: admin-written notices + own membership expiry warning, shown as a bell list and top banners.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, X, AlertTriangle, Info } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/lib/i18n";
import { expiryNotice, DEFAULT_WARN_DAYS, mustSignOut } from "@/lib/adminRules";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { accessKind, accessText, noticeForMe } from "@/lib/accessMessage";

export type Notice = { id: string; title_bn: string; body_bn: string; title_en: string; body_en: string; level: string; created_at: string; audience?: string; target_ids?: string[]; starts_on?: string | null; ends_on?: string | null };
type Item = { id: string; title: string; body: string; level: "info" | "urgent" | "warn" | "danger"; plans?: boolean };
const READ = "pf.notice.read", HIDE = "pf.notice.hidden";
const getSet = (k: string) => new Set<string>(JSON.parse(localStorage.getItem(k) || "[]"));
const putSet = (k: string, s: Set<string>) => localStorage.setItem(k, JSON.stringify([...s].slice(-200)));
/** Notices already seen on any device (server notice_reads) count as seen here too. */
function useServerReads(uid: string | undefined, key: string, set: (s: Set<string>) => void) {
  useEffect(() => {
    if (!uid) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    void (supabase as any).from("notice_reads").select("notice_id").eq("user_id", uid).then(({ data }: { data: { notice_id: string }[] | null }) => {
      if (!data?.length) return;
      const s = getSet(key); data.forEach(r => s.add(r.notice_id)); putSet(key, s); set(new Set(s));
    });
  }, [uid, key, set]);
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
  useEffect(() => {
    if (!user) { setRows([]); return; }
    void fetchWarnDays().then(setWarn).catch(() => {});
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const load = () => (supabase as any).from("notices").select("id,title_bn,body_bn,title_en,body_en,level,created_at,audience,target_ids,starts_on,ends_on").eq("enabled", true).order("created_at", { ascending: false }).limit(30).then(({ data }: { data: Notice[] | null }) => setRows(data ?? []));
    load(); const t = window.setInterval(load, 120000); return () => clearInterval(t);
  }, [user]);
  return useMemo<Item[]>(() => {
    const out: Item[] = [];
    const kind = access && !isAdmin ? accessKind(access) : "ok";
    const rem = access && !isAdmin ? reminderFor(access, Date.now(), warn) : null;
    if (rem) {
      const tpl = bn ? rems[rem.key] : rems[`${rem.key}_en`];
      out.push({ id: `rem-${rem.key}-${rem.date}-${rem.days}`, level: rem.key === "trial_start" || rem.key === "sub_start" ? "info" : rem.key === "trial_soon" || rem.key === "sub_soon" ? "warn" : "danger",
        title: bn ? REMINDER_LABEL[rem.key] : REMINDER_TITLE_EN[rem.key], body: fillTemplate(tpl, { days: rem.days, date: rem.date.split("-").reverse().join("/"), total: rem.total, phone: biz.phone, email: biz.email }), plans: rem.key !== "sub_start" });
    } else {
      const msg = accessText(kind, bn, access?.trial_ends_at);
      if (msg && kind !== "ok") out.push({ id: `acc-${kind}-${access?.trial_ends_at ?? ""}`, level: kind === "trial" ? "info" : kind === "pending" ? "warn" : "danger", title: msg.title, body: msg.body, plans: kind !== "hold" });
    }
    for (const r of rows.filter(r => user && noticeForMe(r, user.id, access))) out.push({ id: r.id, level: r.level === "urgent" ? "urgent" : "info", title: (!bn && r.title_en) || r.title_bn, body: (!bn && r.body_en) || r.body_bn });
    return out.map((o) => ({ ...o, body: withContact(o.body, biz) }));
  }, [rows, access, isAdmin, bn, warn, biz, user, rems]);
}

const tone = (l: Item["level"]) => l === "info" ? "border-primary/40 bg-primary/10 text-foreground" : l === "warn" ? "border-warning/60 bg-warning/15 text-foreground" : "border-destructive/60 bg-destructive/10 text-foreground";

const bar = (l: Item["level"]) => l === "info" || l === "urgent" ? "border-primary/40 bg-primary/10 text-foreground" : l === "warn" ? "border-warning/60 bg-warning/20 text-foreground" : "border-destructive/50 bg-destructive/10 text-foreground";

export function NoticeBell() {
  const items = useItems(); const { user } = useAuth(); const { lang } = useI18n(); const bn = lang === "bn";
  const [read, setRead] = useState(() => getSet(READ));
  useServerReads(user?.id, READ, setRead);
  const unread = items.filter(i => !read.has(i.id)).length;
  return (
    <Popover onOpenChange={o => { if (o) { const s = new Set([...read, ...items.map(i => i.id)]); putSet(READ, s); setRead(s);
      const fresh = items.filter(i => !read.has(i.id) && /^[0-9a-f-]{36}$/.test(i.id));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if (user && fresh.length) void (supabase as any).from("notice_reads").upsert(fresh.map(i => ({ notice_id: i.id, user_id: user.id })), { onConflict: "notice_id,user_id", ignoreDuplicates: true }); } }}>
      <PopoverTrigger asChild>
        <button aria-label={bn ? "নোটিশ" : "Notices"} className="relative inline-flex h-[30px] w-[30px] items-center justify-center rounded-md border border-border bg-surface text-foreground hover:bg-muted">
          <Bell className="h-4 w-4" />
          {unread > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full !bg-destructive px-1 text-[10px] font-bold !text-destructive-foreground">{unread}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 max-h-[70vh] overflow-y-auto p-2">
        <p className="px-2 py-1 text-sm font-bold">{bn ? "নোটিশ বোর্ড" : "Notice board"}</p>
        {items.length === 0 ? <p className="px-2 py-6 text-center text-sm text-muted-foreground">{bn ? "কোনো নোটিশ নেই" : "No notices"}</p>
          : items.slice(0, 5).map(i => <div key={i.id} className={cn("mt-2 rounded-lg border-2 p-2.5", tone(i.level))}><p className="text-sm font-bold">{i.title}</p>{i.body && <p className="mt-1 whitespace-pre-line text-xs">{i.body}</p>}</div>)}
        <Link to="/notices" className="mt-2 block rounded-md border-2 border-border py-2 text-center text-sm font-bold hover:bg-muted">{bn ? "সব নোটিশ দেখুন" : "All notices"}{items.length > 5 ? ` (${items.length})` : ""}</Link>
      </PopoverContent>
    </Popover>
  );
}

export function NoticeBanners() {
  const items = useItems(); const { user } = useAuth(); const { lang } = useI18n(); const bn = lang === "bn";
  const [hidden, setHidden] = useState(() => getSet(HIDE));
  useServerReads(user?.id, HIDE, setHidden);
  const show = items.filter(i => (i.level !== "info" || i.id.startsWith("acc-")) && !hidden.has(i.id));
  if (!show.length) return null;
  return <div className="w-full">{show.map(i => (
    <div key={i.id} className={cn("w-full border-b-2", bar(i.level))}><div className="container flex items-start gap-2 py-2.5">
      {i.level === "urgent" || i.level === "info" ? <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />}
      <div className="min-w-0 flex-1"><p className="text-sm font-bold">{i.title}</p>{i.body && <p className="text-xs">{i.body}</p>}{i.plans && <Link to="/plans" className="mt-1.5 inline-block rounded-md bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground">{bn ? "প্ল্যান ও দাম দেখুন" : "View plans & pricing"}</Link>}</div>
      <button aria-label="close" onClick={() => { const s = new Set(hidden); s.add(i.id); putSet(HIDE, s); setHidden(s);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        if (user && /^[0-9a-f-]{36}$/.test(i.id)) void (supabase as any).from("notice_reads").upsert([{ notice_id: i.id, user_id: user.id }], { onConflict: "notice_id,user_id", ignoreDuplicates: true }); }}><X className="h-4 w-4" /></button>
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
