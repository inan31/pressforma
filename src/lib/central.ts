// Owner-managed "বাজারদর" (central presets). Cached locally so jobs work offline
// or after membership expiry; members opt in per list. Central items carry ids
// prefixed "c:" and are read-only in the member's own Settings.
import { supabase } from "@/integrations/supabase/client";

export type CentralKind = "papers" | "plates" | "sizes" | "costGroups";
export const CENTRAL_KINDS: CentralKind[] = ["papers", "plates", "sizes", "costGroups"];
export type CentralCache = { data: Partial<Record<CentralKind, unknown[]>>; updated: Partial<Record<CentralKind, string>>; history: PriceChange[] };
export type PriceChange = { id: string; kind: string; item_id: string; name: string; old_price: string; new_price: string; changed_at: string };
export type CentralToggles = Record<CentralKind, boolean>;

const CACHE = "pf.central.cache.v1", ON = "pf.central.on.v1", SEEN = "pf.central.seen.v1";
const EVENT = "pf:settings-changed";
const emit = () => { try { window.dispatchEvent(new CustomEvent(EVENT)); } catch { /* ignore */ } };
export const isCentral = (x: { id: string }) => x.id.startsWith("c:");
export const tagCentral = <T extends { id: string }>(l: T[]) => l.map((x) => (isCentral(x) ? x : { ...x, id: "c:" + x.id }));
export const stripCentral = <T extends { id: string }>(l: T[]) => l.filter((x) => !isCentral(x));

export function loadCentralCache(): CentralCache {
  try { const v = JSON.parse(localStorage.getItem(CACHE) || "null"); if (v && typeof v === "object") return { data: v.data || {}, updated: v.updated || {}, history: v.history || [] }; } catch { /* ignore */ }
  return { data: {}, updated: {}, history: [] };
}
export function loadToggles(): CentralToggles {
  try { const v = JSON.parse(localStorage.getItem(ON) || "null"); if (v) return { papers: !!v.papers, plates: !!v.plates, sizes: !!v.sizes, costGroups: !!v.costGroups }; } catch { /* ignore */ }
  return { papers: false, plates: false, sizes: false, costGroups: false };
}
export const saveToggles = (t: CentralToggles) => { localStorage.setItem(ON, JSON.stringify(t)); emit(); };

/** Central list for a kind if switched on (from cache), else empty. */
export function centralList<T extends { id: string }>(kind: CentralKind, toggles = loadToggles(), cache = loadCentralCache()): T[] {
  if (!toggles[kind]) return [];
  return tagCentral((cache.data[kind] as T[] | undefined) ?? []);
}
/** Central (when on) first, then the member's own items. */
export const mergeWithCentral = <T extends { id: string }>(kind: CentralKind, own: T[], toggles?: CentralToggles, cache?: CentralCache) =>
  [...centralList<T>(kind, toggles, cache), ...stripCentral(own)];

/** Fetch latest; on failure (offline, expired membership) the old cache stays. */
export async function refreshCentral() {
  try {
    const { data, error } = await supabase.from("central_presets").select("kind,data,updated_at");
    if (error || !data) return;
    const { data: hist } = await supabase.from("central_price_history").select("*").order("changed_at", { ascending: false }).limit(200);
    const next: CentralCache = { data: {}, updated: {}, history: (hist as PriceChange[]) || [] };
    for (const r of data) { next.data[r.kind as CentralKind] = Array.isArray(r.data) ? (r.data as unknown[]) : []; next.updated[r.kind as CentralKind] = r.updated_at; }
    localStorage.setItem(CACHE, JSON.stringify(next));
    emit();
  } catch { /* keep cache */ }
}

export const lastSeen = () => localStorage.getItem(SEEN) || "";
export const markSeen = () => { localStorage.setItem(SEEN, new Date().toISOString()); emit(); };

/** Price string shown/compared for any central item kind. */
export function priceOf(kind: CentralKind, item: Record<string, unknown>): string {
  if (kind === "papers") return `${item.price ?? ""}${item.qty ? ` / ${item.qty}` : ""}`;
  if (kind === "plates") return String(item.price ?? "");
  if (kind === "sizes") return `${item.w ?? ""}×${item.h ?? ""}`;
  return "";
}
/** Changed prices between two saves (costGroups compare each item's boxes). */
export function diffPrices(kind: CentralKind, before: Record<string, unknown>[], after: Record<string, unknown>[]) {
  const flat = (l: Record<string, unknown>[]) => kind === "costGroups"
    ? l.flatMap((g) => ((g.items as Record<string, unknown>[]) || []).map((i) => ({ id: String(i.id), name: `${g.name} → ${i.name}`, p: [...((i.f as string[]) || [])].filter(Boolean).join(" × ") || String(i.total ?? "") })))
    : l.map((i) => ({ id: String(i.id), name: String(i.name ?? ""), p: priceOf(kind, i) }));
  const old = new Map(flat(before).map((x) => [x.id, x]));
  return flat(after).filter((x) => old.has(x.id) && old.get(x.id)!.p !== x.p && x.p !== "")
    .map((x) => ({ kind, item_id: x.id, name: x.name, old_price: old.get(x.id)!.p, new_price: x.p }));
}
