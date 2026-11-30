import { supabase } from '@/integrations/supabase/client';
import { FunctionsHttpError } from '@supabase/supabase-js';
export async function adminCall<T = unknown>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.functions.invoke('admin-control', { body: { action, ...payload } });
  if (error) {
    let message = error.message;
    if (error instanceof FunctionsHttpError) { try { const detail = await error.context.json(); message = detail.error || message; } catch { /* no body */ } }
    throw new Error(message);
  }
  return data as T;
}

/** Streams a private member file directly through admin-control (re-checks admin role on every request; no signed URL). */
export async function adminFetchMedia(id: string, bucket: string, path: string): Promise<Blob> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) throw new Error('প্রবেশ করুন');
  const baseUrl = import.meta.env["VITE_SUPABASE_URL"];
  const apiKey = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  const res = await fetch(`${baseUrl}/functions/v1/admin-control`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ action: 'media', id, bucket, path }),
  });
  if (!res.ok) {
    let message = 'ফাইল লোড করা যায়নি';
    try { const detail = await res.json(); if (detail?.error) message = detail.error; } catch { /* non-json */ }
    throw new Error(message);
  }
  return await res.blob();
}
export type Customer = { id: string; email: string; full_name: string; company: string; phone: string; phones?: {label:string;number:string}[]; is_admin?: boolean; is_guest?: boolean; has_arrears?: boolean; arrears_note?: string; sub_state?: 'expired'|'soon'|'active'|'none'; state?: import('./memberState').MemberState; email_ok?: boolean; region?: 'bd'|'intl'; signup?: { business?: string; country?: string; city?: string; address?: string; zip?: string; phone?: string; plan?: string; created_at?: string } | null; last_paid?: string|null; address: string; city?: string; zip?: string; country?: string; created_at: string; access: { status: string; started_at: string; hold_reason: string; trial_ends_at?: string|null; subscription_start?: string|null; subscription_end?: string|null }; last_sign_in_at?: string; last_seen?: string|null; device_count?: number; note?: string; payment_note?: string };
export type HomeContent = { id: string; kind: string; title_bn: string; title_en: string; body_bn: string; body_en: string; link: string; image_path: string; mobile_image_path: string; mode: string; icon: string; enabled: boolean; sort_order: number; image_url?: string; mobile_image_url?: string };
export { accountDays } from './adminRules';
export function youtubeId(link: string): string | null {
  try { const u = new URL(link); const host = u.hostname.replace(/^www\./, ''); let id = host === 'youtu.be' ? u.pathname.slice(1) : ['youtube.com','m.youtube.com'].includes(host) ? u.searchParams.get('v') || u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1] : null; return id && /^[\w-]{11}$/.test(id) ? id : null; } catch { return null; }
}
export type Payment = { id: string; paid_on: string; amount: number; days_added: number; new_end: string|null; note: string; images?: string[] };
export type Summary = { app_bd?: number; app_intl?: number; app_trial?: number; app_trial_over?: number; total:number; active:number; expired:number; soon:number; hold:number; arrears:number; no_payment:number; new_month:number; paid_month:number; online?:number; new?:number; unverified?:number; trial?:number; trial_over?:number; admins?:number };
