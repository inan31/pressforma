// Admin-owned "শুরুর সেটিং": a snapshot of settings storage keys copied once into new members' own settings.
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_SIZES, DEFAULT_PAPERS, DEFAULT_PLATES } from "@/lib/settings/presets";
import { BUILTIN } from "@/lib/magazine/machines";
import { DEFAULT_COST_GROUPS } from "@/lib/press/costLine";
import { defaultRates } from "@/lib/laser/rates";
import { defaultMedia } from "@/lib/digital/media";

export const DEFAULT_KEYS = [
  "pf.presets.sizes.v1", "pf.presets.papers.v1", "pf.presets.plates.v1", "pf.presets.noteGroups.v1",
  "pf.presets.costGroups.v1", "pf.presets.costs.v1", "mag-machines-v1", "pf.rates", "pf.laser.rates.v1",
  "pf.digital.media.v1", "pf.digital.waste.v1", "pf.digital.boards.v1", "pf.job.finishingRates", "pf.quotation.terms.defaults", "pf.productPresets", "pf.pressExtras.v1", "pf.currency.v1",
] as const;
export type DefaultsSnapshot = Record<string, string>;
const FLAG = "pf.defaults.applied.v1";
export const EDITING_KEY = "pf.defaults.editing.v1";
const BACKUP_KEY = "pf.defaults.backup.v1";
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Built-in sample lists (the old নমুনা) — used wherever a key is missing so nothing looks empty. */
export function sampleValues(): DefaultsSnapshot {
  return {
    "pf.presets.sizes.v1": JSON.stringify(DEFAULT_SIZES),
    "pf.presets.papers.v1": JSON.stringify(DEFAULT_PAPERS),
    "pf.presets.plates.v1": JSON.stringify(DEFAULT_PLATES),
    "mag-machines-v1": JSON.stringify(BUILTIN),
    "pf.laser.rates.v1": JSON.stringify(defaultRates()),
    "pf.digital.media.v1": JSON.stringify(defaultMedia()),
    // Old flat cost list (if present) is migrated by the cost loader, so only fill groups when neither exists.
    "pf.presets.costGroups.v1": JSON.stringify(DEFAULT_COST_GROUPS),
  };
}
export function withSamples(snap: DefaultsSnapshot): DefaultsSnapshot {
  const out = { ...snap };
  for (const [k, v] of Object.entries(sampleValues())) {
    if (out[k] != null) continue;
    if (k === "pf.presets.costGroups.v1" && out["pf.presets.costs.v1"] != null) continue;
    out[k] = v;
  }
  return out;
}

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

// ── Admin edit mode: Settings page temporarily shows the defaults; admin's own settings are backed up. ──
export const isEditingDefaults = (s: Store = localStorage) => s.getItem(EDITING_KEY) === "1";
export function startEditingDefaults(published: DefaultsSnapshot | null, s: Store = localStorage) {
  if (isEditingDefaults(s)) return;
  s.setItem(BACKUP_KEY, JSON.stringify(snapshot(s)));
  applySnapshot(withSamples(published && Object.keys(published).length ? published : {}), s);
  s.setItem(EDITING_KEY, "1");
}
/** Restore the admin's own settings and leave edit mode. */
export function stopEditingDefaults(s: Store = localStorage) {
  let backup: DefaultsSnapshot | null = null;
  try { backup = JSON.parse(s.getItem(BACKUP_KEY) || "null"); } catch { /* ignore */ }
  if (backup && typeof backup === "object") applySnapshot(backup, s);
  s.removeItem(BACKUP_KEY); s.removeItem(EDITING_KEY);
}
/** Safety: if the app opens anywhere except the admin defaults page while editing, give the admin back their own settings. */
export function recoverOwnSettings(url: string, s: Store = localStorage) {
  try { if (isEditingDefaults(s) && !/^\/badmin\?(.*&)?tab=defaults(&|$)/.test(url)) stopEditingDefaults(s); } catch { /* ignore */ }
}
export const editedSnapshot = (s: Store = localStorage) => withSamples(snapshot(s));

/** First visit on this device: copy defaults only when the member has no own settings yet. Never overwrites. */
export function firstRun(userId: string, snap: DefaultsSnapshot | null, s: Store = localStorage, cloudEmpty = false): boolean {
  const flags: string[] = JSON.parse(s.getItem(FLAG) || "[]");
  if (flags.includes(userId)) return false;
  const mark = () => s.setItem(FLAG, JSON.stringify([...flags, userId]));
  // A brand-new account (no settings saved online yet) always starts from the admin's defaults,
  // even if this browser already holds sample/leftover settings from before sign-in.
  if (hasOwnSettings(s) && !cloudEmpty) { mark(); return false; }
  if (!snap || !Object.keys(snap).length) return false; // try again once admin publishes
  applySnapshot(snap, s); mark(); return true;
}

export const notifySettings = () => { try { window.dispatchEvent(new CustomEvent("pf:settings-changed")); window.dispatchEvent(new Event("pf-laser-rates")); window.dispatchEvent(new Event("pf-digital-media")); window.dispatchEvent(new Event("pf-currency")); } catch { /* ignore */ } };

export async function fetchDefaults(): Promise<{ data: DefaultsSnapshot; updated_at: string } | null> {
  const { data } = await supabase.from("app_defaults").select("data,updated_at").eq("id", 1).maybeSingle();
  return data ? { data: (data.data || {}) as DefaultsSnapshot, updated_at: data.updated_at } : null;
}
export async function publishDefaults(snap: DefaultsSnapshot) {
  const { error } = await supabase.from("app_defaults").upsert({ id: 1, data: snap, updated_at: new Date().toISOString() });
  if (error) throw error;
}
export async function runFirstDefaults(userId: string) {
  try {
    const [d, own] = await Promise.all([fetchDefaults(), supabase.from("user_settings").select("user_id").eq("user_id", userId).maybeSingle()]);
    const cloudEmpty = !own.error && !own.data;
    if (firstRun(userId, d?.data ?? null, localStorage, cloudEmpty)) notifySettings();
  } catch { /* offline */ }
}
/** First signed-out visit on this device: apply published defaults only when no settings exist yet. Never overwrites. */
export function applyGuestDefaults(snap: DefaultsSnapshot | null, s: Store = localStorage): boolean {
  const flags: string[] = JSON.parse(s.getItem(FLAG) || "[]");
  if (flags.length > 0) return false;
  if (!snap || !Object.keys(snap).length) return false;
  let wrote = false;
  for (const k of DEFAULT_KEYS) {
    if (snap[k] != null && s.getItem(k) == null) { s.setItem(k, snap[k]); wrote = true; }
  }
  s.setItem(FLAG, JSON.stringify(["anon"]));
  return wrote;
}
export async function runGuestDefaults(shouldApply?: () => boolean) {
  try {
    const flags: string[] = JSON.parse(localStorage.getItem(FLAG) || "[]");
    if (flags.length > 0) return;
    const d = await fetchDefaults();
    if (shouldApply && !shouldApply()) return;
    if (applyGuestDefaults(d?.data ?? null, localStorage)) notifySettings();
  } catch { /* offline */ }
}
/** Member asked to reset to the admin's defaults. */
export async function resetToDefaults(): Promise<boolean> {
  const d = await fetchDefaults();
  if (!d || !Object.keys(d.data).length) return false;
  // Own notes ("নিজের তথ্য ও নোট") are the member's own — only the full রিসেট clears them.
  const NOTES = "pf.presets.noteGroups.v1"; const keep = localStorage.getItem(NOTES);
  applySnapshot(d.data);
  if (keep != null) localStorage.setItem(NOTES, keep); notifySettings(); return true;
}
