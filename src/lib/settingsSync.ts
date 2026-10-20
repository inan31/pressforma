// Keeps each member's Settings (DEFAULT_KEYS) in their own cloud row so every phone/computer gets the same settings.
// Cloud wins on a device that has not synced it yet; later local edits are pushed (debounced). Never touches saved work.
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_KEYS, snapshot, applySnapshot, isEditingDefaults, notifySettings, type DefaultsSnapshot } from "@/lib/defaults";

const stampKey = (uid: string) => `pf.settings.synced.${uid}`;
const KEYS = new Set<string>(DEFAULT_KEYS);
let currentUid: string | null = null;
let applying = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let hooked = false;

async function push(uid: string) {
  if (isEditingDefaults()) return;
  const at = new Date().toISOString();
  const { error } = await supabase.from("user_settings").upsert({ user_id: uid, data: snapshot() as never, updated_at: at });
  if (!error) localStorage.setItem(stampKey(uid), at);
}

function hook() {
  if (hooked || typeof Storage === "undefined") return;
  hooked = true;
  const proto = Storage.prototype;
  const set = proto.setItem, rem = proto.removeItem;
  const touch = (s: Storage, k: string) => {
    if (s !== localStorage || applying || !currentUid || !KEYS.has(k) || isEditingDefaults()) return;
    const uid = currentUid;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { void push(uid).catch(() => {}); }, 2000);
  };
  proto.setItem = function (k: string, v: string) { set.call(this, k, v); touch(this, k); };
  proto.removeItem = function (k: string) { rem.call(this, k); touch(this, k); };
}

/** Run after login (after first-run defaults). */
export async function syncSettings(uid: string) {
  currentUid = uid;
  try {
    if (isEditingDefaults()) return;
    const { data } = await supabase.from("user_settings").select("data,updated_at").eq("user_id", uid).maybeSingle();
    const local = localStorage.getItem(stampKey(uid));
    if (data && Object.keys(data.data || {}).length && (!local || data.updated_at > local)) {
      applying = true;
      try { applySnapshot(data.data as DefaultsSnapshot); localStorage.setItem(stampKey(uid), data.updated_at); } finally { applying = false; }
      notifySettings();
    } else if (!data) {
      await push(uid);
    }
  } catch { /* offline: keep local */ }
  finally { hook(); }
}
export const stopSettingsSync = () => { currentUid = null; };
