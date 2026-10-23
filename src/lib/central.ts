// Owner-managed "বাজারদর" (central presets). Cached locally so jobs work offline
// or after membership expiry; members opt in per list. Central items carry ids
// prefixed "c:" and are read-only in the member's own Settings.
import { supabase } from "@/integrations/supabase/client";

export type CentralKind = "papers" | "plates" | "sizes" | "costGroups" | "digitalMedia" | "laserPapers" | "digitalBoards";
export const CENTRAL_KINDS: CentralKind[] = ["papers", "plates", "sizes", "costGroups", "digitalMedia", "laserPapers", "digitalBoards"];
export type CentralCache = { data: Partial<Record<CentralKind, unknown[]>>; updated: Partial<Record<CentralKind, string>>; history: PriceChange[] };
export type PriceChange = { id: string; kind: string; item_id: string; name: string; old_price: string; new_price: string; changed_at: string };
export type CentralToggles = Record<"papers" | "plates" | "sizes" | "costGroups", boolean>;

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
  // Auto-merge toggles are retired: members copy from the বাজারদর page instead.
  void toggles; void cache; void kind;
  return [];
}
/** Central (when on) first, then the member's own items. */
export const mergeWithCentral = <T extends { id: string }>(kind: CentralKind, own: T[], toggles?: CentralToggles, cache?: CentralCache) =>
  [...centralList<T>(kind, toggles, cache), ...stripCentral(own)];

/** Fetch latest; on failure (offline, expired membership) the old cache stays. */
export async function refreshCentral() {
  try {
    const { data, error } = await supabase.from("central_presets").select("kind,data,updated_at");
    if (error || !data) return false;
    const { data: hist, error: historyError } = await supabase.from("central_price_history").select("*").order("changed_at", { ascending: false }).limit(200);
    if (historyError) return false;
    const next: CentralCache = { data: {}, updated: {}, history: (hist as PriceChange[]) || [] };
    for (const r of data) { next.data[r.kind as CentralKind] = Array.isArray(r.data) ? (r.data as unknown[]) : []; next.updated[r.kind as CentralKind] = r.updated_at; }
    localStorage.setItem(CACHE, JSON.stringify(next));
    emit();
    return true;
  } catch { return false; /* keep cache */ }
}

export const lastSeen = () => localStorage.getItem(SEEN) || "";
export const markSeen = () => { localStorage.setItem(SEEN, new Date().toISOString()); emit(); };

/** Price string shown/compared for any central item kind. */
export function priceOf(kind: CentralKind, item: Record<string, unknown>): string {
  if (kind === "papers") return `${item.price ?? ""}${item.qty ? ` / ${item.qty}` : ""}`;
  if (kind === "plates") return String(item.price ?? "");
  if (kind === "sizes") return `${item.w ?? ""}×${item.h ?? ""}`;
  if (kind === "digitalMedia") return String(item.buyRate ?? "");
  if (kind === "laserPapers") return `${item.one ?? ""} / ${item.two ?? ""}`;
  if (kind === "digitalBoards") return String(item.price ?? "");
  return "";
}
/** Changed prices between two saves (costGroups compare each item's boxes). */
export function diffPrices(kind: CentralKind, before: Record<string, unknown>[], after: Record<string, unknown>[]) {
  const flat = (l: Record<string, unknown>[]) => kind === "costGroups"
    ? l.flatMap((g) => ((g.items as Record<string, unknown>[]) || []).map((i) => ({ id: String(i.id), name: `${g.name} → ${i.name}`, p: [...((i.f as string[]) || [])].filter(Boolean).join(" × ") || String(i.total ?? "") })))
    : l.map((i) => ({ id: String(i.id), name: String(i.name ?? ""), p: priceOf(kind, i) }));
  const old = new Map(flat(before).map((x) => [x.id, x]));
  return flat(after).flatMap((x) => {
    const prior = old.get(x.id);
    return prior && prior.p !== x.p && x.p !== "" ? [{ kind, item_id: x.id, name: x.name, old_price: prior.p, new_price: x.p }] : [];
  });
}

type CostItemLike = { id: string; name: string; f: string[]; total?: string; refOnly?: boolean; note?: string };
type CostGroupLike = { id: string; name: string; items: CostItemLike[] };
const rid = () => Math.random().toString(36).slice(2, 10);
const baseName = (n: string) => n.replace(/\s*\(নিজের\)$/, "").trim();
/** Copy central cost items into the member's same-named group (created when missing). refOnly items are skipped. */
export function copyCostItems<G extends CostGroupLike>(own: G[], groupName: string, items: CostItemLike[]): G[] {
  const ok = items.filter((i) => !i.refOnly);
  if (!ok.length) return own;
  const fresh = ok.map(({ note: _n, refOnly: _r, ...i }) => ({ ...i, id: rid(), f: [...i.f] }));
  const at = own.findIndex((g) => !isCentral(g) && baseName(g.name) === baseName(groupName));
  if (at < 0) return [...own, { id: rid(), name: baseName(groupName), items: fresh } as unknown as G];
  return own.map((g, k) => (k === at ? { ...g, items: [...g.items, ...fresh] } : g));
}
/** Latest price direction for an item from history: 1 up, -1 down, 0 unknown. */
export function trendOf(history: PriceChange[], itemId: string): { dir: number; at?: string; old?: string } {
  const id = itemId.replace(/^c:/, "");
  const h = history.find((x) => x.item_id === id);
  if (!h) return { dir: 0 };
  if (h.kind === "sizes" || h.kind === "costGroups") return { dir: 0, at: h.changed_at, old: h.old_price };
  const a = comparablePrice(h.kind, h.old_price), b = comparablePrice(h.kind, h.new_price);
  return { dir: isNaN(a) || isNaN(b) ? 0 : Math.sign(b - a), at: h.changed_at, old: h.old_price };
}

export function comparablePrice(kind: string, value: string): number {
  const [price, qty] = value.split("/").map((s) => Number(s.trim().replace(/[০-৯]/g, c => String("০১২৩৪৫৬৭৮৯".indexOf(c)))));
  return kind === "papers" && qty > 0 ? price / qty : price; // laserPapers compares the one-side price
}
