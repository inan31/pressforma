import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** One admin-editable source (site_pages slug 'business-info') for contact details and reminder wording. */
export interface BusinessInfo {
  phone: string; whatsapp: string; email: string; address: string;
  remind_soon: string; remind_expired: string;
  /** All entries; the single fields above always equal the first one. */
  phones: string[]; whatsapps: string[]; emails: string[]; addresses: string[];
}
export const MULTI: [keyof BusinessInfo, keyof BusinessInfo][] = [["phone", "phones"], ["whatsapp", "whatsapps"], ["email", "emails"], ["address", "addresses"]];

export const DEFAULT_PHONE = "+8801850880083";
export const DEFAULT_EMAIL = "pressforma.online@gmail.com";

export const BUSINESS_DEFAULT: BusinessInfo = {
  phone: DEFAULT_PHONE, whatsapp: DEFAULT_PHONE, email: DEFAULT_EMAIL,
  address: "Dhanmondi 32, Dhaka, Bangladesh",
  remind_soon: "আসসালামু আলাইকুম, আপনার PressForma সেবার মেয়াদ আর {days} দিন বাকি ({date})। নবায়ন করতে যোগাযোগ করুন: {phone}",
  remind_expired: "আসসালামু আলাইকুম, আপনার PressForma সেবার মেয়াদ {date} তারিখে শেষ হয়েছে। নবায়ন করতে যোগাযোগ করুন: {phone}",
  phones: [DEFAULT_PHONE], whatsapps: [DEFAULT_PHONE], emails: [DEFAULT_EMAIL], addresses: ["Dhanmondi 32, Dhaka, Bangladesh"],
};

export function normalizeBusiness(raw: unknown): BusinessInfo {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out = { ...BUSINESS_DEFAULT };
  (["phone", "whatsapp", "email", "address", "remind_soon", "remind_expired"] as const).forEach((k) => { const v = r[k]; if (typeof v === "string" && v.trim()) out[k] = v.trim(); });
  for (const [one, many] of MULTI) {
    const list = Array.isArray(r[many]) ? (r[many] as unknown[]).filter((x): x is string => typeof x === "string" && !!x.trim()).map(x => x.trim()) : [];
    const arr = list.length ? list : [out[one] as string];
    (out as Record<string, unknown>)[many] = arr; (out as Record<string, unknown>)[one] = arr[0];
  }
  return out;
}

/** Digits only, for wa.me links. */
export const waDigits = (n: string) => n.replace(/\D/g, "");

/** Swap the built-in default phone/email inside fixed texts for the admin-set ones. */
export function withContact(text: string, b: BusinessInfo): string {
  return text.split(DEFAULT_PHONE).join(b.phone).split(DEFAULT_EMAIL).join(b.email);
}

/** Fill {days} {date} {phone} {email} in a reminder template. */
export function fillTemplate(tpl: string, v: Record<string, string | number>): string {
  return tpl.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
}

let cache: BusinessInfo = BUSINESS_DEFAULT;
let loading: Promise<BusinessInfo> | null = null;
const subs = new Set<(b: BusinessInfo) => void>();

export function loadBusiness(force = false): Promise<BusinessInfo> {
  if (loading && !force) return loading;
  loading = Promise.resolve(supabase.from("site_pages").select("data").eq("slug", "business-info").maybeSingle()).then(({ data }) => {
    cache = data ? normalizeBusiness(data.data) : BUSINESS_DEFAULT;
    subs.forEach((f) => f(cache));
    return cache;
  }, () => cache);
  return loading;
}

export function useBusinessInfo(): BusinessInfo {
  const [b, setB] = useState(cache);
  useEffect(() => { subs.add(setB); void loadBusiness(); return () => { subs.delete(setB); }; }, []);
  return b;
}
