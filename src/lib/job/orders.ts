// Multiple customer orders as tabs on the Job page.
// Each order owns a snapshot of the working-draft keys; switching tabs swaps the
// snapshot into those keys and remounts the calculators, so engines stay untouched.

export const ORDER_KEYS = ["job-segments-v1", "job-mode-v1", "gang-auto-v1", "magazine-v2", "blank-sheets-v1", "job-meta-v1", "laser-draft-v1", "digital-draft-v1"] as const;
const STORE = "job-orders-v1";

export type Order = { id: string; data: Record<string, string | null> };
export type OrderStore = { activeId: string; orders: Order[] };

const snap = (): Record<string, string | null> =>
  Object.fromEntries(ORDER_KEYS.map((k) => [k, localStorage.getItem(k)]));

const apply = (data: Record<string, string | null>) =>
  ORDER_KEYS.forEach((k) => { const v = data[k]; if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); });

export function loadOrders(): OrderStore {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) || "null") as OrderStore | null;
    if (s?.orders?.length && s.orders.some((o) => o.id === s.activeId)) {
      // Upgrade existing stores once, before switching modes can erase the old laser draft.
      if (!s.orders.some(o => Object.prototype.hasOwnProperty.call(o.data, "laser-draft-v1"))) {
        const draft = localStorage.getItem("laser-draft-v1");
        s.orders.forEach(o => { o.data["laser-draft-v1"] = null; });
        if (draft) s.orders.push({ id: crypto.randomUUID(), data: { ...Object.fromEntries(ORDER_KEYS.map(k => [k, null])), "job-mode-v1": "laser", "laser-draft-v1": draft } });
        persist(s);
      }
      if (!s.orders.some(o => Object.prototype.hasOwnProperty.call(o.data, "digital-draft-v1"))) {
        const draft = localStorage.getItem("digital-draft-v1");
        s.orders.forEach(o => { o.data["digital-draft-v1"] = null; });
        if (draft) s.orders.push({ id: crypto.randomUUID(), data: { ...Object.fromEntries(ORDER_KEYS.map(k => [k, null])), "job-mode-v1": "digital", "digital-draft-v1": draft } });
        persist(s);
      }
      return s;
    }
  } catch { /* ignore */ }
  // First run: the current draft becomes order 1.
  const id = crypto.randomUUID();
  const s = { activeId: id, orders: [{ id, data: snap() }] };
  localStorage.setItem(STORE, JSON.stringify(s));
  return s;
}

const persist = (s: OrderStore) => localStorage.setItem(STORE, JSON.stringify(s));

/** Save the live keys into the active order. */
export function captureActive(s: OrderStore): OrderStore {
  const n = { ...s, orders: s.orders.map((o) => (o.id === s.activeId ? { ...o, data: snap() } : o)) };
  persist(n);
  return n;
}

/** Clear only the active order; preserve its mode and every other tab. */
export function resetActive(s: OrderStore): OrderStore {
  const current = s.orders.find((o) => o.id === s.activeId);
  if (!current) return s;
  const data: Record<string, string | null> = Object.fromEntries(ORDER_KEYS.map((k) => [k, null]));
  data["job-mode-v1"] = orderMode(current);
  apply(data);
  const n = { ...s, orders: s.orders.map((o) => o.id === s.activeId ? { ...o, data } : o) };
  persist(n);
  return n;
}

export function switchTo(s: OrderStore, id: string): OrderStore {
  const c = captureActive(s);
  const t = c.orders.find((o) => o.id === id);
  if (!t) return c;
  apply(t.data);
  const n = { ...c, activeId: id };
  persist(n);
  return n;
}

export function addOrder(s: OrderStore, copyActive = false): OrderStore {
  const c = captureActive(s);
  const id = crypto.randomUUID();
  const base = c.orders.find((o) => o.id === c.activeId);
  if (!base) return c;
  let data: Record<string, string | null> = Object.fromEntries(ORDER_KEYS.map((k) => [k, null]));
  if (copyActive) {
    data = { ...base.data };
    try {
      const m = JSON.parse(data["job-meta-v1"] || "{}");
      data["job-meta-v1"] = JSON.stringify({ ...m, savedId: null, jobName: m.jobName ? `${m.jobName} (কপি)` : "" });
    } catch { /* ignore */ }
    try {
      const laser = JSON.parse(data["laser-draft-v1"] || "null");
      if (laser) data["laser-draft-v1"] = JSON.stringify({ ...laser, savedId: null, jobName: laser.jobName ? `${laser.jobName} (কপি)` : "" });
    } catch { /* ignore */ }
    try {
      const digital = JSON.parse(data["digital-draft-v1"] || "null");
      if (digital) data["digital-draft-v1"] = JSON.stringify({ ...digital, savedId: null, jobName: digital.jobName ? `${digital.jobName} (কপি)` : "" });
    } catch { /* ignore */ }
  } else {
    data["job-mode-v1"] = base.data["job-mode-v1"] ?? null;
  }
  const n = { activeId: id, orders: [...c.orders, { id, data }] };
  apply(data);
  persist(n);
  return n;
}

export function removeOrder(s: OrderStore, id: string): OrderStore {
  const c = captureActive(s);
  const gone = c.orders.find((o) => o.id === id);
  if (!gone) return c;
  const mode = orderMode(gone);
  const rest = c.orders.filter((o) => o.id !== id);
  if (c.activeId !== id) { const n = { ...c, orders: rest }; persist(n); return n; }
  // Stay on the same work type: open the neighbouring order of this mode, or a fresh one.
  const same = c.orders.filter((o) => orderMode(o) === mode);
  const pos = same.findIndex((o) => o.id === id);
  const next = same[pos + 1] ?? same[pos - 1];
  if (next) {
    apply(next.data);
    const n = { activeId: next.id, orders: rest };
    persist(n);
    return n;
  }
  const data: Record<string, string | null> = Object.fromEntries(ORDER_KEYS.map((k) => [k, null]));
  data["job-mode-v1"] = gone.data["job-mode-v1"] ?? null;
  const fresh = { id: crypto.randomUUID(), data };
  apply(data);
  const n = { activeId: fresh.id, orders: [...rest, fresh] };
  persist(n);
  return n;
}

export function orderLabel(o: Order, i: number, bnArg?: boolean): { title: string; sub: string } {
  let jobName = "", customer = "";
  try { const m = JSON.parse(o.data["job-meta-v1"] || "{}"); jobName = m.jobName || ""; customer = m.customer || ""; } catch { /* ignore */ }
  if (orderMode(o) === "laser" || orderMode(o) === "digital") {
    try { const d = JSON.parse(o.data[orderMode(o) === "digital" ? "digital-draft-v1" : "laser-draft-v1"] || "{}"); jobName = d.jobName || ""; customer = d.customer || ""; } catch { /* ignore */ }
  }
  const bn = bnArg ?? (typeof localStorage !== "undefined" && localStorage.getItem("pf.lang") === "bn");
  const modes: Record<string, string> = bn
    ? { single: "একক জব", many: "এক শিটে অনেক কাজ", auto: "অনেক কাজ — অটো লেআউট", magazine: "ম্যাগাজিন", diary: "ডাইরি / নোটবুক", calendar: "ক্যালেন্ডার", box: "বক্স / পেস্টিং", blank: "ব্ল্যাংক" }
    : { single: "Single job", many: "Many jobs on one sheet", auto: "Auto gang", magazine: "Magazine", diary: "Diary / notebook", calendar: "Calendar", box: "Box / pasting", blank: "Blank" };
  return {
    title: [customer, jobName].filter(Boolean).join(" — ") || `${bn ? "অর্ডার" : "Order"} ${i + 1}`,
    sub: orderMode(o) === "digital" ? (bn ? "ব্যানার / স্টিকার" : "Banner / sticker") : orderMode(o) === "laser" ? (bn ? "কালার লেজার / ফটোকপি" : "Colour laser / photocopy") : modes[o.data["job-mode-v1"] || "single"] || modes.single,
  };
}

export const orderMode = (o: Order) => o.data["job-mode-v1"] || "single";

/** Open a section (mode): its last-used order, or a fresh blank one in that mode. */
export function openMode(s: OrderStore & { lastByMode?: Record<string, string> }, mode: string): OrderStore {
  const c = captureActive(s) as OrderStore & { lastByMode?: Record<string, string> };
  const active = c.orders.find(o => o.id === c.activeId);
  if (!active) return c;
  const last = { ...(c.lastByMode ?? {}), [orderMode(active)]: c.activeId };
  const want = c.orders.find((o) => o.id === last[mode] && orderMode(o) === mode) ?? [...c.orders].reverse().find((o) => orderMode(o) === mode);
  let n: OrderStore;
  if (want) n = switchTo(c, want.id);
  else {
    const id = crypto.randomUUID();
    const data: Record<string, string | null> = Object.fromEntries(ORDER_KEYS.map((k) => [k, null]));
    data["job-mode-v1"] = mode;
    apply(data);
    n = { activeId: id, orders: [...c.orders, { id, data }] };
  }
  const out = { ...n, lastByMode: { ...last, [mode]: n.activeId } };
  persist(out);
  return out;
}

/** Saved laser quotes open into a new draft tab, never over another customer's draft. */
export function openLaserSaved(s: OrderStore, data: unknown, savedId: string): OrderStore {
  const c = captureActive(s), id = crypto.randomUUID();
  const d = typeof data === "object" && data !== null ? data : {};
  const snapshot = { ...Object.fromEntries(ORDER_KEYS.map(k => [k, null])), "job-mode-v1": "laser", "laser-draft-v1": JSON.stringify({ ...d, savedId }) };
  const n = { activeId: id, orders: [...c.orders, { id, data: snapshot }] };
  apply(snapshot); persist(n); return n;
}

/** Saved blank pads open into a new blank tab; the cloud record is never changed by opening. */
export function openBlankSaved(s: OrderStore, data: unknown, savedId: string, jobName = "", customer = ""): OrderStore {
  const c = captureActive(s), id = crypto.randomUUID();
  const d = (typeof data === "object" && data !== null ? data : {}) as { sheets?: unknown; status?: string };
  const snapshot = { ...Object.fromEntries(ORDER_KEYS.map(k => [k, null])), "job-mode-v1": "blank",
    "blank-sheets-v1": Array.isArray(d.sheets) && d.sheets.length ? JSON.stringify(d.sheets) : null,
    "job-meta-v1": JSON.stringify({ jobName, customer, savedId, blankStage: d.status === "final" ? "final" : "draft" }) };
  const n = { activeId: id, orders: [...c.orders, { id, data: snapshot }] };
  apply(snapshot); persist(n); return n;
}

/** Saved roll work opens independently of existing drafts. */
export function openDigitalSaved(s: OrderStore, data: unknown, savedId: string): OrderStore {
  const c = captureActive(s), id = crypto.randomUUID();
  const d = typeof data === "object" && data !== null ? data : {};
  const snapshot = { ...Object.fromEntries(ORDER_KEYS.map(k => [k, null])), "job-mode-v1": "digital", "digital-draft-v1": JSON.stringify({ ...d, savedId }) };
  const n = { activeId: id, orders: [...c.orders, { id, data: snapshot }] };
  apply(snapshot); persist(n); return n;
}
