// Orders: list (running / due today / late / done) and one order's steps + money ledger.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Plus, Trash2, Loader2, AlertTriangle, Check } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  listOrders, getOrder, createOrder, updateOrder, deleteOrder,
  listPayments, addPayment, deletePayment, balance, todayStr,
  type ShopOrder, type Payment,
} from "@/lib/orders/store";

const tk = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");
const num = (s: string) => Number(String(s).replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/,/g, "")) || 0;

function bucket(o: ShopOrder) {
  if (o.status === "done") return "done";
  const t = todayStr();
  if (o.due_date && o.due_date < t) return "late";
  if (o.due_date === t) return "today";
  return "running";
}

/* ============================ list ============================ */

function OrderList({ bn }: { bn: boolean }) {
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [pays, setPays] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("open");
  const [params] = useSearchParams();
  const [form, setForm] = useState({
    customer: params.get("customer") ?? "", phone: params.get("phone") ?? "",
    title: params.get("title") ?? "", price: params.get("price") ?? "", due: "",
  });
  const [adding, setAdding] = useState(params.has("new"));
  const navigate = useNavigate();

  const refresh = useCallback(() => {
    setLoading(true);
    Promise.all([listOrders(), listPayments()])
      .then(([o, p]) => { setOrders(o); setPays(p); })
      .catch(() => toast.error(bn ? "অর্ডার আনা গেল না" : "Could not load orders"))
      .finally(() => setLoading(false));
  }, [bn]);
  useEffect(refresh, [refresh]);

  const counts = useMemo(() => {
    const c = { running: 0, today: 0, late: 0, done: 0 } as Record<string, number>;
    orders.forEach((o) => c[bucket(o)]++);
    return c;
  }, [orders]);

  const totals = useMemo(() => {
    let due = 0, hand = 0;
    orders.forEach((o) => { const b = balance(o, pays.filter((p) => p.order_id === o.id)); due += b.customerDue; hand += b.inHand; });
    return { due, hand };
  }, [orders, pays]);

  const shown = orders.filter((o) => {
    const b = bucket(o);
    return filter === "open" ? b !== "done" : b === filter;
  });

  const save = async () => {
    if (!form.customer.trim() && !form.title.trim()) { toast.error(bn ? "কাস্টমার বা কাজের নাম দিন" : "Enter customer or job"); return; }
    try {
      const o = await createOrder({
        customer: form.customer.trim(), phone: form.phone.trim(), title: form.title.trim(),
        price: num(form.price), due_date: form.due || null, source: params.get("from") ?? "",
      });
      navigate(`/orders/${o.id}`, { replace: true });
    } catch { toast.error(bn ? "সেভ হলো না" : "Could not save"); }
  };

  const tabs = [
    ["open", bn ? "সব চলমান" : "All open", counts.running + counts.today + counts.late],
    ["today", bn ? "আজ ডেলিভারি" : "Due today", counts.today],
    ["late", bn ? "দেরি হচ্ছে" : "Late", counts.late],
    ["done", bn ? "শেষ" : "Done", counts.done],
  ] as const;

  return (
    <div className="container max-w-4xl py-6 space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="font-display text-2xl font-bold">{bn ? "অর্ডার ও টাকার খাতা" : "Orders & money"}</h1>
        <Button onClick={() => setAdding((v) => !v)}><Plus className="h-4 w-4 mr-1" />{bn ? "নতুন অর্ডার" : "New order"}</Button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border-2 border-border p-3">
          <div className="text-xs text-muted-foreground">{bn ? "কাস্টমারদের কাছে মোট বাকি" : "Customers owe"}</div>
          <div className="text-xl font-bold text-destructive">{tk(totals.due)}</div>
        </div>
        <div className="rounded-xl border-2 border-border p-3">
          <div className="text-xs text-muted-foreground">{bn ? "চলমান কাজে হাতে আছে" : "In hand on orders"}</div>
          <div className={cn("text-xl font-bold", totals.hand < 0 ? "text-destructive" : "text-primary")}>{tk(totals.hand)}</div>
        </div>
      </div>

      {adding && (
        <div className="rounded-xl border-2 border-primary/40 p-4 space-y-3 bg-card">
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="text-sm space-y-1"><span>{bn ? "কাস্টমার" : "Customer"}</span>
              <Input value={form.customer} onChange={(e) => setForm({ ...form, customer: e.target.value })} /></label>
            <label className="text-sm space-y-1"><span>{bn ? "ফোন" : "Phone"}</span>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
            <label className="text-sm space-y-1"><span>{bn ? "কাজের নাম" : "Job"}</span>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
            <label className="text-sm space-y-1"><span>{bn ? "কাস্টমারের সাথে ঠিক হওয়া দাম ৳" : "Agreed price ৳"}</span>
              <Input inputMode="decimal" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></label>
            <label className="text-sm space-y-1"><span>{bn ? "ডেলিভারির তারিখ" : "Delivery date"}</span>
              <Input type="date" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} /></label>
          </div>
          <Button onClick={save}>{bn ? "অর্ডার সেভ করুন" : "Save order"}</Button>
        </div>
      )}

      <div className="flex gap-2 flex-wrap">
        {tabs.map(([k, label, n]) => (
          <button key={k} onClick={() => setFilter(k)}
            className={cn("rounded-full border-2 px-3 py-1 text-sm font-medium",
              filter === k ? "border-primary bg-primary text-primary-foreground" : "border-border")}>
            {label} <span className="ml-1 opacity-80">{n}</span>
          </button>
        ))}
      </div>

      {loading ? <Loader2 className="h-6 w-6 animate-spin mx-auto" /> : shown.length === 0 ? (
        <p className="text-center text-muted-foreground py-10">{bn ? "এখানে কোনো অর্ডার নেই" : "No orders here"}</p>
      ) : (
        <div className="space-y-2">
          {shown.map((o) => {
            const b = balance(o, pays.filter((p) => p.order_id === o.id));
            const done = o.steps.filter((s) => s.done).length;
            const bk = bucket(o);
            return (
              <Link key={o.id} to={`/orders/${o.id}`} className="block rounded-xl border-2 border-border p-3 hover:border-primary/50 bg-card">
                <div className="flex justify-between gap-2 flex-wrap">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{o.customer || "—"} · {o.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {bn ? "ধাপ" : "Steps"} {done}/{o.steps.length}
                      {o.due_date && <> · {bn ? "ডেলিভারি" : "Due"} {o.due_date}</>}
                      {bk === "late" && <span className="text-destructive font-semibold"> · {bn ? "দেরি" : "Late"}</span>}
                      {bk === "today" && <span className="text-accent font-semibold"> · {bn ? "আজ" : "Today"}</span>}
                    </div>
                  </div>
                  <div className="text-right text-sm">
                    <div>{bn ? "বাকি" : "Due"} <b className="text-destructive">{tk(b.customerDue)}</b></div>
                    <div className={cn("text-xs", b.inHand < 0 && "text-destructive font-semibold")}>{bn ? "হাতে" : "In hand"} {tk(b.inHand)}</div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================ detail ============================ */

function OrderDetail({ id, bn }: { id: string; bn: boolean }) {
  const [order, setOrder] = useState<ShopOrder | null>(null);
  const [pays, setPays] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [newStep, setNewStep] = useState("");
  const [pf, setPf] = useState({ direction: "in" as "in" | "out", amount: "", party: "", purpose: "", method: "bkash", ref: "", paid_on: todayStr() });
  const navigate = useNavigate();

  const refresh = useCallback(() => {
    Promise.all([getOrder(id), listPayments(id)])
      .then(([o, p]) => { setOrder(o); setPays(p); })
      .catch(() => toast.error(bn ? "আনা গেল না" : "Could not load"))
      .finally(() => setLoading(false));
  }, [id, bn]);
  useEffect(refresh, [refresh]);

  if (loading) return <Loader2 className="h-6 w-6 animate-spin mx-auto my-10" />;
  if (!order) return <p className="text-center py-10">{bn ? "অর্ডার পাওয়া যায়নি" : "Order not found"}</p>;

  const b = balance(order, pays);
  const patch = async (p: Partial<ShopOrder>) => {
    setOrder({ ...order, ...p });
    try { await updateOrder(order.id, p); } catch { toast.error(bn ? "সেভ হলো না" : "Could not save"); }
  };
  const toggleStep = (i: number) => patch({ steps: order.steps.map((s, j) => (j === i ? { ...s, done: !s.done } : s)) });

  const savePay = async () => {
    const amount = num(pf.amount);
    if (amount <= 0) { toast.error(bn ? "টাকার পরিমাণ দিন" : "Enter amount"); return; }
    if (pf.direction === "out" && b.paid + amount > b.got) {
      if (!window.confirm(bn ? "এই টাকা দিলে এই অর্ডারে কাস্টমার থেকে যা পেয়েছেন তার চেয়ে বেশি দেওয়া হবে। তবুও দেবেন?" : "This pays out more than you received on this order. Continue?")) return;
    }
    try {
      await addPayment({ order_id: order.id, direction: pf.direction, amount, party: pf.party.trim(), purpose: pf.purpose.trim(), method: pf.method, ref: pf.ref.trim(), paid_on: pf.paid_on });
      setPf({ ...pf, amount: "", party: "", purpose: "", ref: "" });
      refresh();
    } catch { toast.error(bn ? "সেভ হলো না" : "Could not save"); }
  };

  const methods = [["bkash", bn ? "বিকাশ" : "bKash"], ["nagad", bn ? "নগদ" : "Nagad"], ["cash", bn ? "ক্যাশ" : "Cash"], ["bank", bn ? "ব্যাংক" : "Bank"]];
  const mLabel = (m: string) => methods.find((x) => x[0] === m)?.[1] ?? m;

  return (
    <div className="container max-w-4xl py-6 space-y-5">
      <Button variant="outline" onClick={() => navigate("/orders")}><ArrowLeft className="h-4 w-4 mr-1" />{bn ? "সব অর্ডারে ফিরুন" : "Back to orders"}</Button>

      <div className="rounded-xl border-2 border-border p-4 bg-card grid sm:grid-cols-2 gap-3">
        <label className="text-sm space-y-1"><span>{bn ? "কাস্টমার" : "Customer"}</span>
          <Input defaultValue={order.customer} onBlur={(e) => patch({ customer: e.target.value })} /></label>
        <label className="text-sm space-y-1"><span>{bn ? "ফোন" : "Phone"}</span>
          <Input defaultValue={order.phone} onBlur={(e) => patch({ phone: e.target.value })} /></label>
        <label className="text-sm space-y-1"><span>{bn ? "কাজের নাম" : "Job"}</span>
          <Input defaultValue={order.title} onBlur={(e) => patch({ title: e.target.value })} /></label>
        <label className="text-sm space-y-1"><span>{bn ? "ঠিক হওয়া দাম ৳" : "Agreed price ৳"}</span>
          <Input inputMode="decimal" defaultValue={String(order.price)} onBlur={(e) => patch({ price: num(e.target.value) })} /></label>
        <label className="text-sm space-y-1"><span>{bn ? "ডেলিভারির তারিখ" : "Delivery date"}</span>
          <Input type="date" defaultValue={order.due_date ?? ""} onBlur={(e) => patch({ due_date: e.target.value || null })} /></label>
        <label className="text-sm space-y-1"><span>{bn ? "নোট" : "Note"}</span>
          <Input defaultValue={order.note} onBlur={(e) => patch({ note: e.target.value })} /></label>
      </div>

      {/* money summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          [bn ? "কাস্টমার থেকে পেলাম" : "Received", b.got, "text-primary"],
          [bn ? "বাইরে দিলাম" : "Paid out", b.paid, ""],
          [bn ? "হাতে আছে" : "In hand", b.inHand, b.inHand < 0 ? "text-destructive" : "text-primary"],
          [bn ? "কাস্টমারের বাকি" : "Customer owes", b.customerDue, "text-destructive"],
        ].map(([l, v, c]) => (
          <div key={l as string} className="rounded-xl border-2 border-border p-3">
            <div className="text-xs text-muted-foreground">{l}</div>
            <div className={cn("text-lg font-bold", c as string)}>{tk(v as number)}</div>
          </div>
        ))}
      </div>
      {b.inHand < 0 && (
        <div className="rounded-xl border-2 border-destructive bg-destructive/10 p-3 text-sm flex gap-2">
          <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
          {bn ? `এই অর্ডারে পাওয়ার চেয়ে ${tk(-b.inHand)} বেশি দিয়ে ফেলেছেন। কাস্টমার থেকে টাকা নিন।` : `You paid ${tk(-b.inHand)} more than received on this order.`}
        </div>
      )}
      <p className="text-sm text-muted-foreground">{bn ? "এখন পর্যন্ত লাভ (দাম − বাইরে দেওয়া)" : "Profit so far (price − paid out)"}: <b className="text-foreground">{tk(b.profitSoFar)}</b></p>

      {/* steps */}
      <div className="rounded-xl border-2 border-border p-4 bg-card space-y-3">
        <h2 className="font-semibold">{bn ? "কাজের ধাপ" : "Work steps"}</h2>
        <div className="flex flex-wrap gap-2">
          {order.steps.map((s, i) => (
            <span key={i} className={cn("inline-flex items-center rounded-full border-2 text-sm", s.done ? "border-primary bg-primary text-primary-foreground" : "border-border")}>
              <button className="px-3 py-1 inline-flex items-center gap-1" onClick={() => toggleStep(i)}>
                {s.done && <Check className="h-3.5 w-3.5" />}{s.name}
              </button>
              <button className="pr-2 opacity-60" aria-label="remove" onClick={() => patch({ steps: order.steps.filter((_, j) => j !== i) })}>×</button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <Input placeholder={bn ? "নতুন ধাপ (যেমন ফয়েল)" : "New step"} value={newStep} onChange={(e) => setNewStep(e.target.value)} />
          <Button variant="outline" onClick={() => { if (newStep.trim()) { patch({ steps: [...order.steps, { name: newStep.trim(), done: false }] }); setNewStep(""); } }}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <Button variant={order.status === "done" ? "outline" : "default"} onClick={() => patch({ status: order.status === "done" ? "running" : "done" })}>
          {order.status === "done" ? (bn ? "আবার চালু করুন" : "Reopen") : (bn ? "অর্ডার শেষ হিসেবে রাখুন" : "Mark order done")}
        </Button>
      </div>

      {/* add payment */}
      <div className="rounded-xl border-2 border-border p-4 bg-card space-y-3">
        <h2 className="font-semibold">{bn ? "টাকা লিখুন" : "Record money"}</h2>
        <div className="grid grid-cols-2 gap-2">
          <Button variant={pf.direction === "in" ? "default" : "outline"} onClick={() => setPf({ ...pf, direction: "in" })}>{bn ? "কাস্টমার থেকে পেলাম" : "Received from customer"}</Button>
          <Button variant={pf.direction === "out" ? "default" : "outline"} onClick={() => setPf({ ...pf, direction: "out" })}>{bn ? "কাউকে দিলাম" : "Paid someone"}</Button>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="text-sm space-y-1"><span>{bn ? "টাকা ৳" : "Amount ৳"}</span>
            <Input inputMode="decimal" value={pf.amount} onChange={(e) => setPf({ ...pf, amount: e.target.value })} /></label>
          {pf.direction === "out" && (
            <>
              <label className="text-sm space-y-1"><span>{bn ? "কাকে (যেমন প্লেট-ওয়ালা, ডিজাইনার)" : "To whom"}</span>
                <Input value={pf.party} onChange={(e) => setPf({ ...pf, party: e.target.value })} /></label>
              <label className="text-sm space-y-1"><span>{bn ? "কোন কাজে" : "For"}</span>
                <select className="w-full h-10 rounded-md border border-input bg-background px-2" value={pf.purpose} onChange={(e) => setPf({ ...pf, purpose: e.target.value })}>
                  <option value="">—</option>
                  {order.steps.map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}
                  <option value={bn ? "অন্যান্য" : "Other"}>{bn ? "অন্যান্য" : "Other"}</option>
                </select></label>
            </>
          )}
          <label className="text-sm space-y-1"><span>{bn ? "কীভাবে" : "Method"}</span>
            <select className="w-full h-10 rounded-md border border-input bg-background px-2" value={pf.method} onChange={(e) => setPf({ ...pf, method: e.target.value })}>
              {methods.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select></label>
          <label className="text-sm space-y-1"><span>{bn ? "রেফারেন্স / TrxID" : "Reference"}</span>
            <Input value={pf.ref} onChange={(e) => setPf({ ...pf, ref: e.target.value })} /></label>
          <label className="text-sm space-y-1"><span>{bn ? "তারিখ" : "Date"}</span>
            <Input type="date" value={pf.paid_on} onChange={(e) => setPf({ ...pf, paid_on: e.target.value })} /></label>
        </div>
        <Button onClick={savePay}>{bn ? "লিখে রাখুন" : "Save"}</Button>
      </div>

      {/* ledger */}
      <div className="rounded-xl border-2 border-border bg-card divide-y-2 divide-border">
        {pays.length === 0 ? <p className="p-4 text-sm text-muted-foreground">{bn ? "এখনো কোনো টাকা লেখা হয়নি" : "No money recorded yet"}</p> :
          pays.map((p) => (
            <div key={p.id} className="p-3 flex justify-between gap-2 items-center">
              <div className="min-w-0 text-sm">
                <div className="font-medium">
                  {p.direction === "in" ? (bn ? "পেলাম" : "Received") : `${bn ? "দিলাম" : "Paid"}${p.party ? " — " + p.party : ""}`}
                  {p.purpose && <span className="text-muted-foreground"> · {p.purpose}</span>}
                </div>
                <div className="text-xs text-muted-foreground">{p.paid_on} · {mLabel(p.method)}{p.ref && ` · ${p.ref}`}</div>
              </div>
              <div className="flex items-center gap-2">
                <b className={p.direction === "in" ? "text-primary" : "text-destructive"}>{p.direction === "in" ? "+" : "−"}{tk(p.amount)}</b>
                <button aria-label="delete" onClick={async () => { if (window.confirm(bn ? "মুছবেন?" : "Delete?")) { await deletePayment(p.id); refresh(); } }}>
                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>
            </div>
          ))}
      </div>

      <Button variant="ghost" className="text-destructive" onClick={async () => {
        if (!window.confirm(bn ? "পুরো অর্ডার আর এর সব টাকার হিসাব মুছে যাবে। নিশ্চিত?" : "Delete this order and its money records?")) return;
        await deleteOrder(order.id); navigate("/orders", { replace: true });
      }}><Trash2 className="h-4 w-4 mr-1" />{bn ? "অর্ডার মুছুন" : "Delete order"}</Button>
    </div>
  );
}

export default function Orders() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const { orderId } = useParams();
  return orderId ? <OrderDetail id={orderId} bn={bn} /> : <OrderList bn={bn} />;
}
