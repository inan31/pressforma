// Admin-owned "শুরুর সেটিং": a snapshot of settings storage keys copied once into new members' own settings.
import { supabase } from "@/integrations/supabase/client";

export const DEFAULT_KEYS = [
  "pf.presets.sizes.v1", "pf.presets.papers.v1", "pf.presets.plates.v1", "pf.presets.noteGroups.v1",
  "pf.presets.costGroups.v1", "pf.presets.costs.v1", "mag-machines-v1", "pf.rates", "pf.laser.rates.v1",
  "pf.digital.media.v1", "pf.digital.waste.v1", "pf.job.finishingRates", "pf.quotation.terms.defaults", "pf.productPresets",
] as const;
export type DefaultsSnapshot = Record<string, string>;
const FLAG = "pf.defaults.applied.v1";
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function snapshot(s: Store = localStorage): DefaultsSnapshot {
  const out: DefaultsSnapshot = {};
  for (const k of DEFAULT_KEYS) { const v = s.getItem(k); if (v != null) out[k] = v; }
  return out;
}
export const hasOwnSettings = (s: Store = localStorage) => DEFAULT_KEYS.some((k) => s.getItem(k) != null);

/** Replace the settings keys with the snapshot (keys not in the snapshot are cleared). */
export function applySnapshot(snap: DefaultsSnapshot, s: Store = localStorage) {
  for (const k of DEFAULT_KEYS) { if (snap[k] != null) s.setItem(k, snap[k]); else s.removeItem(k); }
}

/** First visit on this device: copy defaults only when the member has no own settings yet. Never overwrites. */
export function firstRun(userId: string, snap: DefaultsSnapshot | null, s: Store = localStorage): boolean {
  const flags: string[] = JSON.parse(s.getItem(FLAG) || "[]");
  if (flags.includes(userId)) return false;
  const mark = () => s.setItem(FLAG, JSON.stringify([...flags, userId]));
  if (hasOwnSettings(s)) { mark(); return false; }
  if (!snap || !Object.keys(snap).length) return false; // try again once admin publishes
  applySnapshot(snap, s); mark(); return true;
}

const notify = () => { try { window.dispatchEvent(new CustomEvent("pf:settings-changed")); window.dispatchEvent(new Event("pf-laser-rates")); } catch { /* ignore */ } };

export async function fetchDefaults(): Promise<{ data: DefaultsSnapshot; updated_at: string } | null> {
  const { data } = await supabase.from("app_defaults").select("data,updated_at").eq("id", 1).maybeSingle();
  return data ? { data: (data.data || {}) as DefaultsSnapshot, updated_at: data.updated_at } : null;
}
export async function publishDefaults(snap: DefaultsSnapshot) {
  const { error } = await supabase.from("app_defaults").upsert({ id: 1, data: snap, updated_at: new Date().toISOString() });
  if (error) throw error;
}
export async function runFirstDefaults(userId: string) {
  try { const d = await fetchDefaults(); if (firstRun(userId, d?.data ?? null)) notify(); } catch { /* offline */ }
}
/** Member asked to reset to the admin's defaults. */
export async function resetToDefaults(): Promise<boolean> {
  const d = await fetchDefaults();
  if (!d || !Object.keys(d.data).length) return false;
  applySnapshot(d.data); notify(); return true;
}
