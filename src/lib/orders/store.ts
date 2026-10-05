// Shop orders + per-order money ledger (cloud, per user). Balances are computed, never stored.
import { supabase } from "@/integrations/supabase/client";

export const DEFAULT_STEPS = ["ডিজাইন", "প্লেট", "ছাপা", "লেমিনেশন", "ডাই কাটিং", "বাইন্ডিং", "ডেলিভারি"];

export type OrderStep = { name: string; done: boolean };
export type ShopOrder = {
  id: string; customer: string; phone: string; title: string; price: number;
  due_date: string | null; status: string; steps: OrderStep[]; note: string; source: string;
  created_at: string;
};
export type Payment = {
  id: string; order_id: string; direction: "in" | "out"; amount: number; party: string;
  purpose: string; method: string; ref: string; paid_on: string;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

async function uid() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("not signed in");
  return data.user.id;
}

const norm = (o: any): ShopOrder => ({ ...o, price: Number(o.price) || 0, steps: Array.isArray(o.steps) ? o.steps : [] });

export async function listOrders(): Promise<ShopOrder[]> {
  const { data, error } = await db.from("shop_orders").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(norm);
}
export async function getOrder(id: string): Promise<ShopOrder | null> {
  const { data, error } = await db.from("shop_orders").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? norm(data) : null;
}
export async function createOrder(o: Partial<ShopOrder>): Promise<ShopOrder> {
  const user_id = await uid();
  const steps = o.steps ?? DEFAULT_STEPS.map((name) => ({ name, done: false }));
  const { data, error } = await db.from("shop_orders").insert({ ...o, steps, user_id }).select("*").single();
  if (error) throw error;
  return norm(data);
}
export async function updateOrder(id: string, patch: Partial<ShopOrder>) {
  const { error } = await db.from("shop_orders").update(patch).eq("id", id);
  if (error) throw error;
}
export async function deleteOrder(id: string) {
  const { error } = await db.from("shop_orders").delete().eq("id", id);
  if (error) throw error;
}

export async function listPayments(orderId?: string): Promise<Payment[]> {
  let q = db.from("order_payments").select("*").order("paid_on", { ascending: false });
  if (orderId) q = q.eq("order_id", orderId);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []).map((p: any) => ({ ...p, amount: Number(p.amount) || 0 }));
}
export async function addPayment(p: Omit<Payment, "id">) {
  const user_id = await uid();
  const { error } = await db.from("order_payments").insert({ ...p, user_id });
  if (error) throw error;
}
export async function deletePayment(id: string) {
  const { error } = await db.from("order_payments").delete().eq("id", id);
  if (error) throw error;
}

export function balance(order: ShopOrder, pays: Payment[]) {
  const got = pays.filter((p) => p.direction === "in").reduce((s, p) => s + p.amount, 0);
  const paid = pays.filter((p) => p.direction === "out").reduce((s, p) => s + p.amount, 0);
  return { got, paid, inHand: got - paid, customerDue: Math.max(0, order.price - got), profitSoFar: order.price - paid };
}

export const todayStr = () => new Date().toISOString().slice(0, 10);
