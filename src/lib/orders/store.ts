import { requireDeletePin } from "@/lib/deletePin";
// Shop orders, people (parties), supplier bills, tasks and money ledger (cloud, per user).
// Balances are always computed from entries, never stored.
import { supabase } from "@/integrations/supabase/client";
import { mediaExtension, preparePhoto } from '@/lib/mediaCompression';
import { isVideoPath } from '@/lib/mediaRules';

export const DEFAULT_STEPS = ["ডিজাইন", "প্লেট", "ছাপা", "লেমিনেশন", "ডাই কাটিং", "বাইন্ডিং", "ডেলিভারি"];

export type OrderStep = { name: string; done: boolean; party?: string; party_id?: string | null; due_date?: string | null; call_on?: string | null };
export type ShopOrder = {
  id: string; customer: string; customer_id: string | null; phone: string; title: string; price: number;
  due_date: string | null; status: string; steps: OrderStep[]; note: string; source: string;
  quotation_id?: string | null; created_at: string; items: OrderItem[]; favorite?: boolean; sort_order?: number;
  phones?: string[]; confirmed_on?: string | null; images?: string[];
};
export type ItemStep = { name: string; done: boolean };
export type OrderItem = { id: string; name: string; note: string; images: string[]; steps: ItemStep[] };
export const newItem = (name = ""): OrderItem => ({ id: crypto.randomUUID(), name, note: "", images: [], steps: [] });
export type Payment = {
  id: string; order_id: string | null; direction: "in" | "out"; amount: number; party: string; party_id: string | null;
  purpose: string; method: string; ref: string; paid_on: string; category: string;
  details: string; images: string[];
};
export type PartyKind = "customer" | "supplier" | "staff";
export type Party = { id: string; kind: PartyKind; name: string; phone: string; role: string; note: string; group_label?: string; sort_order?: number; favorite?: boolean; images?: string[]; phones?: string[] };
export type Bill = { id: string; party_id: string | null; order_id: string | null; step: string; amount: number; note: string; billed_on: string };
export type Task = { id: string; title: string; order_id: string | null; party_id: string | null; due_date: string | null; done: boolean };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

async function uid() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("not signed in");
  return data.user.id;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const chk = ({ data, error }: { data: any; error: unknown }): any => { if (error) throw error; return data; };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const norm = (o: any): ShopOrder => {
  const steps = Array.isArray(o.steps) ? o.steps : [];
  let items: OrderItem[] = Array.isArray(o.items) ? o.items : [];
  // Old orders: one product from the title, carrying over its ticked steps.
  if (!items.length) items = [{ ...newItem(o.title || "কাজ"), id: "legacy", note: o.note || "", steps: steps.map((x: ItemStep) => ({ name: x.name, done: !!x.done })) }];
  const phones: string[] = Array.isArray(o.phones) && o.phones.length ? o.phones.map(String) : o.phone ? [o.phone] : [];
  return { ...o, price: Number(o.price) || 0, steps, items, phones, images: Array.isArray(o.images) ? o.images : [] };
};

/* ---------- orders ---------- */
export async function listOrders(): Promise<ShopOrder[]> {
  return (chk(await db.from("shop_orders").select("*").order("sort_order").order("created_at", { ascending: false })) ?? []).map(norm);
}
export async function getOrder(id: string): Promise<ShopOrder | null> {
  const d = chk(await db.from("shop_orders").select("*").eq("id", id).maybeSingle());
  return d ? norm(d) : null;
}
export async function createOrder(o: Partial<ShopOrder>): Promise<ShopOrder> {
  const user_id = await uid();
  const steps = o.steps ?? DEFAULT_STEPS.map((name) => ({ name, done: false }));
  return norm(chk(await db.from("shop_orders").insert({ ...o, steps, user_id }).select("*").single()));
}
export async function updateOrder(id: string, patch: Partial<ShopOrder>) { chk(await db.from("shop_orders").update(patch).eq("id", id)); }
export async function deleteOrder(id: string) { await requireDeletePin(); chk(await db.from("shop_orders").delete().eq("id", id)); }

/* ---------- payments ---------- */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const normPay = (p: any): Payment => ({ ...p, amount: Number(p.amount) || 0, details: p.details ?? "", images: p.images ?? [] });
export async function listPayments(orderId?: string): Promise<Payment[]> {
  let q = db.from("order_payments").select("*").order("paid_on", { ascending: false }).order("created_at", { ascending: false });
  if (orderId) q = q.eq("order_id", orderId);
  return (chk(await q) ?? []).map(normPay);
}
export async function addPayment(p: Partial<Omit<Payment, "id">> & { amount: number; direction: "in" | "out" }) {
  const user_id = await uid();
  chk(await db.from("order_payments").insert({ ...p, user_id }));
}
export async function updatePayment(id: string, patch: Partial<Payment>) { chk(await db.from("order_payments").update(patch).eq("id", id)); }
export async function deletePayment(id: string) { await requireDeletePin(); chk(await db.from("order_payments").delete().eq("id", id)); }

/* ---------- parties ---------- */
export async function listParties(): Promise<Party[]> {
  return chk(await db.from("parties").select("*").order("favorite", { ascending: false }).order("sort_order").order("name")) ?? [];
}
export async function createParty(p: Partial<Party>): Promise<Party> {
  const user_id = await uid();
  return chk(await db.from("parties").insert({ ...p, user_id }).select("*").single());
}
export async function updateParty(id: string, patch: Partial<Party>) { chk(await db.from("parties").update(patch).eq("id", id)); }
export async function deleteParty(id: string) { await requireDeletePin(); chk(await db.from("parties").delete().eq("id", id)); }

export const normName = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
/** Find a party by exact (normalized) name, or create one of the given kind. Empty name → null. */
export async function ensureParty(name: string, kind: PartyKind, list: Party[], phone = ""): Promise<Party | null> {
  const n = normName(name);
  if (!n) return null;
  const found = list.find((p) => normName(p.name) === n);
  if (found) return found;
  const p = await createParty({ name: name.trim(), kind, phone });
  list.push(p);
  return p;
}

/* ---------- bills ---------- */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const normBill = (b: any): Bill => ({ ...b, amount: Number(b.amount) || 0 });
export async function listBills(filter?: { orderId?: string; partyId?: string }): Promise<Bill[]> {
  let q = db.from("party_bills").select("*").order("billed_on", { ascending: false });
  if (filter?.orderId) q = q.eq("order_id", filter.orderId);
  if (filter?.partyId) q = q.eq("party_id", filter.partyId);
  return (chk(await q) ?? []).map(normBill);
}
export async function addBill(b: Partial<Omit<Bill, "id">> & { amount: number }) {
  const user_id = await uid();
  chk(await db.from("party_bills").insert({ ...b, user_id }));
}
export async function deleteBill(id: string) { await requireDeletePin(); chk(await db.from("party_bills").delete().eq("id", id)); }

/* ---------- tasks ---------- */
export async function listTasks(orderId?: string): Promise<Task[]> {
  let q = db.from("shop_tasks").select("*").order("done").order("due_date", { ascending: true, nullsFirst: false });
  if (orderId) q = q.eq("order_id", orderId);
  return chk(await q) ?? [];
}
export async function addTask(t: Partial<Omit<Task, "id">>) {
  const user_id = await uid();
  chk(await db.from("shop_tasks").insert({ ...t, user_id }));
}
export async function updateTask(id: string, patch: Partial<Task>) { chk(await db.from("shop_tasks").update(patch).eq("id", id)); }
export async function deleteTask(id: string) { await requireDeletePin(); chk(await db.from("shop_tasks").delete().eq("id", id)); }

/* ---------- maths ---------- */
export function balance(order: ShopOrder, pays: Payment[], bills: Bill[] = []) {
  const got = pays.filter((p) => p.direction === "in").reduce((s, p) => s + p.amount, 0);
  const paid = pays.filter((p) => p.direction === "out").reduce((s, p) => s + p.amount, 0);
  const billed = bills.reduce((s, b) => s + b.amount, 0);
  // Real cost: every bill (paid or not); payments with no bill behind them still count.
  const realCost = Math.max(billed, paid);
  return {
    got, paid, billed, realCost,
    inHand: got - paid,
    customerDue: Math.max(0, order.price - got),
    supplierDue: Math.max(0, billed - paid),
    profit: order.price - realCost,
  };
}

/** Per-party running totals across all orders. */
export function partyTotals(p: Party, orders: ShopOrder[], pays: Payment[], bills: Bill[]) {
  const mine = pays.filter((x) => x.party_id === p.id);
  const myBills = bills.filter((b) => b.party_id === p.id);
  const out = mine.filter((x) => x.direction === "out").reduce((s, x) => s + x.amount, 0);
  const billed = myBills.reduce((s, b) => s + b.amount, 0);
  if (p.kind === "customer") {
    const myOrders = orders.filter((o) => o.customer_id === p.id);
    const price = myOrders.reduce((s, o) => s + o.price, 0);
    const got = pays.filter((x) => x.direction === "in" && myOrders.some((o) => o.id === x.order_id)).reduce((s, x) => s + x.amount, 0);
    return { kind: p.kind, orders: myOrders.length, price, got, due: Math.max(0, price - got), out, billed };
  }
  // supplier: due = bills − paid. staff: given − spent = still with them.
  return { kind: p.kind, orders: 0, price: 0, got: 0, due: p.kind === "supplier" ? billed - out : out - billed, out, billed };
}

export const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const tk = (n: number) => (n < 0 ? "−" : "") + "৳" + Math.round(Math.abs(n)).toLocaleString("en-US");
export const parseNum = (s: string) =>
  Number(String(s).replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/,/g, "")) || 0;

export function waLink(phone: string, text: string) {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("0")) d = "88" + d;
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;
}

export const KIND_LABEL: Record<PartyKind, [string, string]> = {
  customer: ["কাস্টমার", "Customer"],
  supplier: ["কারখানা / সাপ্লায়ার", "Supplier"],
  staff: ["কর্মচারী / ডিজাইনার", "Staff"],
};

/* ---------- quotation link ---------- */
/** Open the order linked to a saved quotation, creating it on first use. The quotation is never changed. */
export async function openOrderForQuotation(q: { id: string; customer: string; phone: string; title: string; price: number; products?: string[]; due?: string | null }): Promise<string> {
  const found = chk(await db.from("shop_orders").select("id").eq("quotation_id", q.id).maybeSingle());
  if (found) return found.id;
  const parties = await listParties();
  const cust = await ensureParty(q.customer, "customer", parties, q.phone);
  const o = await createOrder({ customer: q.customer, customer_id: cust?.id ?? null, phone: q.phone, title: q.title, price: q.price, quotation_id: q.id, source: "quotation",
    due_date: q.due || null, steps: [], items: (q.products?.length ? q.products : [q.title]).map((n) => newItem(n)) });
  return o.id;
}

/** After a quotation is re-saved, keep its order in step: name/phone/date/price, and add cards for new product lines (never removes cards). */
export async function syncOrderFromQuotation(q: { id: string; customer: string; phone: string; title: string; price: number; products: string[]; due?: string | null }) {
  const found = chk(await db.from("shop_orders").select("*").eq("quotation_id", q.id).maybeSingle());
  if (!found) return;
  const o = norm(found);
  const have = new Set(o.items.map((i) => i.name.trim().toLowerCase()));
  const extra = q.products.filter((n) => n.trim() && !have.has(n.trim().toLowerCase())).map((n) => newItem(n));
  await updateOrder(o.id, { customer: q.customer, phone: q.phone, title: q.title, price: q.price, due_date: q.due || null, ...(extra.length ? { items: [...o.items, ...extra] } : {}) });
}

/* ---------- images ---------- */
const FILES = "order-files";
export async function uploadOrderImage(orderId: string, file: Blob, prepared = false): Promise<string> {
  const user_id = await uid();
  const blob = prepared ? file : (await preparePhoto(file instanceof File ? file : new File([file], 'photo', { type: file.type }))).blob;
  const path = `${user_id}/${orderId}/${crypto.randomUUID()}.${mediaExtension(blob)}`;
  const { error } = await supabase.storage.from(isVideoPath(path) ? 'work-videos' : FILES).upload(path, blob, { contentType: blob.type });
  if (error) throw error;
  return path;
}
export async function orderImageUrl(path: string): Promise<string | null> {
  const { data } = await supabase.storage.from(isVideoPath(path) ? 'work-videos' : FILES).createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}
export async function removeOrderImage(path: string) { await supabase.storage.from(isVideoPath(path) ? 'work-videos' : FILES).remove([path]); }

/* ---------- step presets (shop's own list) ---------- */
const STEP_KEY = "sp_step_presets";
export const DEFAULT_STEP_PRESETS = ["ডিজাইন", "প্রুফ", "প্লেট", "ছাপা", "লেমিনেশন", "ফয়েল", "এমবস", "স্পট UV", "ডাই কাটিং", "বাইন্ডিং", "সেলাই", "কাটিং", "প্যাকিং", "ডেলিভারি"];
export function loadStepPresets(): string[] {
  try { const v = JSON.parse(localStorage.getItem(STEP_KEY) || "null"); if (Array.isArray(v)) return v; } catch { /* ignore */ }
  return [...DEFAULT_STEP_PRESETS];
}
export function saveStepPresets(list: string[]) { localStorage.setItem(STEP_KEY, JSON.stringify(list)); }

/* ---------- people notes ---------- */
export type PartyNote = { id: string; party_id: string; on_date: string; at_time?: string; details: string; images: string[]; created_at: string };
export async function listPartyNotes(partyId: string): Promise<PartyNote[]> {
  return (chk(await db.from("party_notes").select("*").eq("party_id", partyId).order("on_date", { ascending: false }).order("created_at", { ascending: false })) ?? [])
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((n: any) => ({ ...n, images: n.images ?? [] }));
}
export async function addPartyNote(n: Omit<PartyNote, "id" | "created_at">) { const user_id = await uid(); chk(await db.from("party_notes").insert({ ...n, user_id })); }
export async function updatePartyNote(id: string, patch: Partial<PartyNote>) { chk(await db.from("party_notes").update(patch).eq("id", id)); }
export async function deletePartyNote(id: string) { await requireDeletePin(); chk(await db.from("party_notes").delete().eq("id", id)); }
