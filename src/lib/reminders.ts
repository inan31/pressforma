import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BUSINESS_DEFAULT, loadBusiness } from "@/lib/businessInfo";

/** Six membership reminders. Wording lives in site_pages slug 'reminders' (edited on the admin notice board). */
export type ReminderKey = "trial_start" | "trial_soon" | "trial_over" | "sub_start" | "sub_soon" | "sub_expired";
export const REMINDER_KEYS: ReminderKey[] = ["trial_start", "trial_soon", "trial_over", "sub_start", "sub_soon", "sub_expired"];
export const REMINDER_LABEL: Record<ReminderKey, string> = {
  trial_start: "ট্রায়াল শুরু হয়েছে", trial_soon: "ট্রায়াল শীঘ্রই শেষ", trial_over: "ট্রায়াল শেষ হয়েছে",
  sub_start: "সাবস্ক্রিপশন শুরু হয়েছে", sub_soon: "সাবস্ক্রিপশন শীঘ্রই শেষ", sub_expired: "সাবস্ক্রিপশন শেষ — নবায়ন",
};
export const REMINDER_LABEL_EN: Record<ReminderKey, string> = {
  trial_start: "Trial started", trial_soon: "Trial ending soon", trial_over: "Trial ended",
  sub_start: "Subscription started", sub_soon: "Subscription ending soon", sub_expired: "Subscription expired — renew",
};
export const REMINDER_TITLE_EN: Record<ReminderKey, string> = {
  trial_start: "Your free trial has started", trial_soon: "Your trial ends soon", trial_over: "Your trial has ended",
  sub_start: "Your subscription has started", sub_soon: "Your subscription ends soon", sub_expired: "Your subscription has ended",
};
export type Reminders = Record<ReminderKey, string> & Record<`${ReminderKey}_en`, string>;
export const REMINDER_DEFAULT: Reminders = {
  trial_start: "আসসালামু আলাইকুম, আপনার PressForma ফ্রি ট্রায়াল শুরু হয়েছে — {total} দিনের, চলবে {date} পর্যন্ত। যেকোনো প্রশ্নে যোগাযোগ করুন: {phone}",
  trial_soon: "আসসালামু আলাইকুম, আপনার PressForma ট্রায়াল আর {days} দিন বাকি ({date})। কাজ চালু রাখতে একটি প্ল্যান নিন। যোগাযোগ: {phone}",
  trial_over: "আসসালামু আলাইকুম, আপনার PressForma ট্রায়াল {date} তারিখে শেষ হয়েছে। কাজ চালু রাখতে একটি প্ল্যান নিন। যোগাযোগ: {phone}",
  sub_start: "আসসালামু আলাইকুম, আপনার PressForma সাবস্ক্রিপশন শুরু হয়েছে — {total} দিনের, চলবে {date} পর্যন্ত। ধন্যবাদ!",
  sub_soon: BUSINESS_DEFAULT.remind_soon,
  sub_expired: BUSINESS_DEFAULT.remind_expired,
  trial_start_en: "Your PressForma free trial has started — {total} days, until {date}. Questions? Contact {phone}",
  trial_soon_en: "Your PressForma trial has {days} day(s) left ({date}). Choose a plan to keep working. Contact {phone}",
  trial_over_en: "Your PressForma trial ended on {date}. Choose a plan to keep working. Contact {phone}",
  sub_start_en: "Your PressForma subscription has started — {total} days, until {date}. Thank you!",
  sub_soon_en: "Your PressForma subscription has {days} day(s) left ({date}). Contact {phone} to renew.",
  sub_expired_en: "Your PressForma subscription ended on {date}. Contact {phone} to renew.",
};

export type ReminderAccess = { status?: string; hold_reason?: string | null; subscription_start?: string | null; subscription_end?: string | null; trial_starts_at?: string | null; trial_ends_at?: string | null };
const dms = (d: string) => Date.parse(d.slice(0, 10) + "T00:00:00Z");
const dhakaDay = (ms: number) => new Date(ms).toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
/** How many days after a start the "started" reminder keeps showing. */
export const START_SHOW_DAYS = 3;

/** Which reminder fits this account right now, with the values for {days} {date} {total}. */
export function reminderFor(a: ReminderAccess | null | undefined, now = Date.now(), warnDays = 5): { key: ReminderKey; days: number; date: string; total: number } | null {
  if (!a) return null;
  const selfReg = /^Self registration/i.test(a.hold_reason || "");
  if (a.status === "blocked" || (a.status === "hold" && !selfReg)) return null;
  const today = dhakaDay(now);
  if (a.status === "active" && a.subscription_end) {
    const end = a.subscription_end.slice(0, 10);
    const left = Math.round((dms(end) - dms(today)) / 86400000);
    const total = a.subscription_start ? Math.round((dms(end) - dms(a.subscription_start)) / 86400000) : 0;
    if (left < 0) return { key: "sub_expired", days: 0, date: end, total };
    if (left <= warnDays) return { key: "sub_soon", days: left, date: end, total };
    if (a.subscription_start) { const since = Math.round((dms(today) - dms(a.subscription_start)) / 86400000); if (since >= 0 && since < START_SHOW_DAYS) return { key: "sub_start", days: left, date: end, total }; }
    return null;
  }
  if (a.trial_ends_at) {
    const endMs = Date.parse(a.trial_ends_at), startMs = a.trial_starts_at ? Date.parse(a.trial_starts_at) : NaN;
    if (Number.isFinite(startMs) && startMs > now) return null;
    const date = dhakaDay(endMs);
    const total = Math.max(1, Number.isFinite(startMs) ? Math.round((endMs - startMs) / 86400000) : Math.ceil((endMs - now) / 86400000));
    if (endMs <= now) return { key: "trial_over", days: 0, date, total };
    const left = Math.ceil((endMs - now) / 86400000);
    if (left <= Math.min(warnDays, 2)) return { key: "trial_soon", days: left, date, total };
    return { key: "trial_start", days: left, date, total };
  }
  return null;
}

export function normalizeReminders(raw: unknown, legacy?: { remind_soon?: string; remind_expired?: string }): Reminders {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out = { ...REMINDER_DEFAULT };
  if (legacy?.remind_soon) out.sub_soon = legacy.remind_soon;
  if (legacy?.remind_expired) out.sub_expired = legacy.remind_expired;
  for (const k of Object.keys(out) as (keyof Reminders)[]) { const v = r[k]; if (typeof v === "string" && v.trim()) out[k] = v.trim(); }
  return out;
}

let cache: Reminders = REMINDER_DEFAULT;
let loading: Promise<Reminders> | null = null;
const subs = new Set<(r: Reminders) => void>();
export function loadReminders(force = false): Promise<Reminders> {
  if (loading && !force) return loading;
  loading = Promise.all([supabase.from("site_pages").select("data").eq("slug", "reminders").maybeSingle(), loadBusiness()]).then(([{ data }, biz]) => {
    cache = normalizeReminders(data?.data, biz);
    subs.forEach(f => f(cache));
    return cache;
  }, () => cache);
  return loading;
}
export function useReminders(): Reminders {
  const [r, setR] = useState(cache);
  useEffect(() => { subs.add(setR); void loadReminders(); return () => { subs.delete(setR); }; }, []);
  return r;
}
