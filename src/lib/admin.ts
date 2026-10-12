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
export type Customer = { id: string; email: string; full_name: string; company: string; phone: string; address: string; created_at: string; access: { status: string; started_at: string; hold_reason: string }; last_sign_in_at?: string; note?: string; payment_note?: string };
export type HomeContent = { id: string; kind: string; title_bn: string; title_en: string; body_bn: string; body_en: string; link: string; image_path: string; mobile_image_path: string; mode: string; icon: string; enabled: boolean; sort_order: number; image_url?: string; mobile_image_url?: string };
export function accountDays(start: string, now = Date.now()) { return Math.max(0, Math.floor((now - Date.parse(start)) / 86400000)); }
export function youtubeId(link: string): string | null {
  try { const u = new URL(link); const host = u.hostname.replace(/^www\./, ''); let id = host === 'youtu.be' ? u.pathname.slice(1) : ['youtube.com','m.youtube.com'].includes(host) ? u.searchParams.get('v') || u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1] : null; return id && /^[\w-]{11}$/.test(id) ? id : null; } catch { return null; }
}
