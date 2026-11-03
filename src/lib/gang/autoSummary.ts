// Auto Layout price presentation: one breakdown used by the "all prices in one place" box of every
// group and by the per-product price list, so the boxes always add up to the printing part total.
// Presentation only — the planner and its costs are never changed here.
import type { AutoPlan, GroupPlan, OrderItem } from "./autoplan";

export type GroupPriceRow = { label: string; amount: number };
export type ProductShare = { pct: number; share: number; lineShare: number; own: number; total: number; group: number };

/** Area each product takes on its group's sheet (cells × size). */
const areaOf = (g: GroupPlan, id: string) => {
  const j = g.jobs.find((x) => x.id === id);
  return j ? (g.ups[id] ?? 0) * j.w * j.h : 0;
};

/**
 * Per-product split: printing share by area within its group; all-job costs split by area across the
 * whole plan (so two groups never count the same shared cost twice); own costs belong to the product.
 */
export function productShares(items: OrderItem[], plan: AutoPlan | null, linesTotal: number, ownOf: (it: OrderItem) => number): Map<string, ProductShare> {
  const out = new Map<string, ProductShare>();
  const groups = plan?.groups ?? [];
  const allArea = groups.reduce((a, g) => a + g.jobs.reduce((b, j) => b + areaOf(g, j.id), 0), 0);
  for (const it of items) {
    const gi = groups.findIndex((g) => g.jobs.some((j) => j.id === it.id));
    const g = groups[gi];
    const own = ownOf(it);
    if (!g) { out.set(it.id, { pct: 0, share: 0, lineShare: 0, own, total: own, group: -1 }); continue; }
    const gArea = g.jobs.reduce((b, j) => b + areaOf(g, j.id), 0) || 1;
    const a = areaOf(g, it.id);
    const pct = (a / gArea) * 100;
    const share = (g.total * pct) / 100;
    const lineShare = allArea > 0 ? (linesTotal * a) / allArea : 0;
    out.set(it.id, { pct, share, lineShare, own, total: share + lineShare + own, group: gi });
  }
  return out;
}

/** Rows for one group's "all prices" box: paper, plate, printing, each product's own cost by name, all-job cost. */
export function groupPriceRows(items: OrderItem[], plan: AutoPlan, gi: number, linesTotal: number, ownOf: (it: OrderItem) => number): { rows: GroupPriceRow[]; total: number } {
  const g = plan.groups[gi];
  const shares = productShares(items, plan, linesTotal, ownOf);
  const rows: GroupPriceRow[] = [{ label: "কাগজ", amount: g.paper }, { label: "প্লেট", amount: g.plate }, { label: "ছাপা", amount: g.printing }];
  let lines = 0;
  items.forEach((it, i) => {
    const sh = shares.get(it.id);
    if (!sh || sh.group !== gi) return;
    lines += sh.lineShare;
    if (sh.own > 0.005) rows.push({ label: `${it.name || `কাজ ${i + 1}`} — নিজের খরচ`, amount: sh.own });
  });
  if (lines > 0.005) rows.push({ label: "সব কাজের জন্য খরচ", amount: lines });
  return { rows, total: rows.reduce((a, r) => a + r.amount, 0) };
}
