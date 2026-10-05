// Orders: list (running / due today / late / done) and one order's steps, bills, tasks + money ledger.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Plus, Trash2, Loader2, AlertTriangle, Check, MessageCircle, Phone, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  listOrders, getOrder, createOrder, updateOrder, deleteOrder,
  listPayments, addPayment, deletePayment, listParties, ensureParty,
  listBills, addBill, deleteBill, listTasks, addTask, updateTask, deleteTask,
  balance, todayStr, tk, parseNum, waLink,
  type ShopOrder, type Payment, type Party, type Bill, type Task,
} from "@/lib/orders/store";

function bucket(o: ShopOrder) {
  if (o.status === "done") return "done";
  const t = todayStr();
  if (o.due_date && o.due_date < t) return "late";
  if (o.due_date === t) return "today";
  return "running";
}

export const dateTone = (d?: string | null) => {
  if (!d) return "";
  const t = todayStr();
  return d < t ? "text-destructive font-semibold" : d === t ? "text-accent font-semibold" : "";
};

/** Name input with suggestions from the people list. */
export function PartyInput({ value, onChange, parties, kinds, placeholder, id }: {
  value: string; onChange: (v: string) => void; parties: Party[]; kinds: string[]; placeholder?: string; id: string;
}) {
  return (
    <>
      <Input list={id} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      <datalist id={id}>
        {parties.filter((p) => kinds.includes(p.kind)).map((p) => <option key={p.id} value={p.name}>{p.role}</option>)}
      </datalist>
    </>
  );
}

/* ============================ list ============================ */

function OrderList({ bn }: { bn: boolean }) {
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [pays, setPays] = useState<Payment[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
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
    Promise.all([listOrders(), listPayments(), listParties()])
      .then(([o, p, pt]) => { setOrders(o); setPays(p); setParties(pt); })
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

  const pickCustomer = (name: string) => {
    const p = parties.find((x) => x.name === name);
    setForm((f) => ({ ...f, customer: name, phone: p?.phone && !f.phone ? p.phone : f.phone }));
  };

  const save = async () => {
    if (!form.customer.trim() && !form.title.trim()) { toast.error(bn ? "কাস্টমার বা কাজের নাম দিন" : "Enter customer or job"); return; }
    try {
      const cust = await ensureParty(form.customer, "customer", [...parties], form.phone.trim());
      const o = await createOrder({
        customer: form.customer.trim(), customer_id: cust?.id ?? null, phone: form.phone.trim(), title: form.title.trim(),
        price: parseNum(form.price), due_date: form.due || null, source: params.get("from") ?? "",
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
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" asChild><Link to="/parties">{bn ? "লোকের খাতা" : "People"}</Link></Button>
          <Button onClick={() => setAdding((v) => !v)}><Plus className="h-4 w-4 mr-1" />{bn ? "নতুন অর্ডার" : "New order"}</Button>
        </div>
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
              <PartyInput id="cust-list" value={form.customer} onChange={pickCustomer} parties={parties} kinds={["customer"]} /></label>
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
  const [bills, setBills] = useState<Bill[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [newStep, setNewStep] = useState("");
  const [openStep, setOpenStep] = useState<number | null>(null);
  const [pf, setPf] = useState({ direction: "in" as "in" | "out", amount: "", party: "", purpose: "", method: "bkash", ref: "", paid_on: todayStr() });
  const [bf, setBf] = useState({ party: "", step: "", amount: "" });
  const [tf, setTf] = useState({ title: "", due: "" });
  const navigate = useNavigate();

  const refresh = useCallback(() => {
    Promise.all([getOrder(id), listPayments(id), listBills({ orderId: id }), listTasks(id), listParties()])
      .then(([o, p, bl, t, pt]) => { setOrder(o); setPays(p); setBills(bl); setTasks(t); setParties(pt); })
      .catch(() => toast.error(bn ? "আনা গেল না" : "Could not load"))
      .finally(() => setLoading(false));
  }, [id, bn]);
  useEffect(refresh, [refresh]);

  if (loading) return <Loader2 className="h-6 w-6 animate-spin mx-auto my-10" />;
  if (!order) return <p className="text-center py-10">{bn ? "অর্ডার পাওয়া যায়নি" : "Order not found"}</p>;

  const b = balance(order, pays, bills);
  const pName = (pid: string | null) => parties.find((p) => p.id === pid)?.name ?? "";
  const patch = async (p: Partial<ShopOrder>) => {
    setOrder({ ...order, ...p });
    try { await updateOrder(order.id, p); } catch { toast.error(bn ? "সেভ হলো না" : "Could not save"); }
  };
  const setStep = (i: number, s: Partial<ShopOrder["steps"][number]>) =>
    patch({ steps: order.steps.map((x, j) => (j === i ? { ...x, ...s } : x)) });

  const saveStepParty = async (i: number, name: string) => {
    try {
      const p = await ensureParty(name, "supplier", parties);
      setParties([...parties]);
      setStep(i, { party: name.trim(), party_id: p?.id ?? null });
    } catch { toast.error(bn ? "সেভ হলো না" : "Could not save"); }
  };

  const saveCustomer = async (name: string) => {
    try {
      const p = await ensureParty(name, "customer", parties, order.phone);
      patch({ customer: name.trim(), customer_id: p?.id ?? null });
    } catch { toast.error(bn ? "সেভ হলো না" : "Could not save"); }
  };

  const savePay = async () => {
    const amount = parseNum(pf.amount);
    if (amount <= 0) { toast.error(bn ? "টাকার পরিমাণ দিন" : "Enter amount"); return; }
    if (pf.direction === "out" && b.paid + amount > b.got) {
      if (!window.confirm(bn ? "এই টাকা দিলে এই অর্ডারে কাস্টমার থেকে যা পেয়েছেন তার চেয়ে বেশি দেওয়া হবে। তবুও দেবেন?" : "This pays out more than you received on this order. Continue?")) return;
    }
    try {
      let party = pf.party.trim(), party_id: string | null = null;
      if (pf.direction === "in") { party = order.customer; party_id = order.customer_id; }
      else if (party) { party_id = (await ensureParty(party, "supplier", parties))?.id ?? null; }
      await addPayment({ order_id: order.id, direction: pf.direction, amount, party, party_id, purpose: pf.purpose.trim(), method: pf.method, ref: pf.ref.trim(), paid_on: pf.paid_on });
      setPf({ ...pf, amount: "", party: "", purpose: "", ref: "" });
      refresh();
    } catch { toast.error(bn ? "সেভ হলো না" : "Could not save"); }
  };

  const saveBill = async () => {
    const amount = parseNum(bf.amount);
    if (amount <= 0 || !bf.party.trim()) { toast.error(bn ? "কার বিল আর কত টাকা দিন" : "Enter who and amount"); return; }
    try {
      const p = await ensureParty(bf.party, "supplier", parties);
      await addBill({ order_id: order.id, party_id: p?.id ?? null, step: bf.step, amount, billed_on: todayStr() });
      setBf({ party: "", step: "", amount: "" });
      refresh();
    } catch { toast.error(bn ? "সেভ হলো না" : "Could not save"); }
  };

  const saveTask = async () => {
    if (!tf.title.trim()) return;
    try { await addTask({ title: tf.title.trim(), order_id: order.id, due_date: tf.due || null }); setTf({ title: "", due: "" }); refresh(); }
    catch { toast.error(bn ? "সেভ হলো না" : "Could not save"); }
  };

  const methods = [["bkash", bn ? "বিকাশ" : "bKash"], ["nagad", bn ? "নগদ" : "Nagad"], ["cash", bn ? "ক্যাশ" : "Cash"], ["bank", bn ? "ব্যাংক" : "Bank"]];
  const mLabel = (m: string) => methods.find((x) => x[0] === m)?.[1] ?? m;
  const custPhone = order.phone || parties.find((p) => p.id === order.customer_id)?.phone || "";
  const job = order.title || (bn ? "আপনার কাজ" : "your job");
  const dueMsg = bn
    ? `আসসালামু আলাইকুম। "${job}" কাজের মোট দাম ${tk(order.price)}, পেয়েছি ${tk(b.got)}, বাকি ${tk(b.customerDue)}। ধন্যবাদ।`
    : `Hello. "${job}": total ${tk(order.price)}, received ${tk(b.got)}, due ${tk(b.customerDue)}. Thank you.`;
  const readyMsg = bn
    ? `আসসালামু আলাইকুম। আপনার "${job}" কাজ রেডি। বাকি ${tk(b.customerDue)}। কবে নেবেন জানাবেন।`
    : `Hello. Your "${job}" is ready. Due ${tk(b.customerDue)}. Please let us know when to deliver.`;

  return (
    <div className="container max-w-4xl py-6 space-y-5">
      <Button variant="outline" onClick={() => navigate("/orders")}><ArrowLeft className="h-4 w-4 mr-1" />{bn ? "সব অর্ডারে ফিরুন" : "Back to orders"}</Button>

      <div className="rounded-xl border-2 border-border p-4 bg-card grid sm:grid-cols-2 gap-3">
        <label className="text-sm space-y-1"><span>{bn ? "কাস্টমার" : "Customer"}</span>
          <Input list="od-cust" defaultValue={order.customer} onBlur={(e) => e.target.value !== order.customer && saveCustomer(e.target.value)} />
          <datalist id="od-cust">{parties.filter((p) => p.kind === "customer").map((p) => <option key={p.id} value={p.name} />)}</datalist></label>
        <label className="text-sm space-y-1"><span>{bn ? "ফোন" : "Phone"}</span>
          <Input defaultValue={order.phone} onBlur={(e) => patch({ phone: e.target.value })} /></label>
        <label className="text-sm space-y-1"><span>{bn ? "কাজের নাম" : "Job"}</span>
          <Input defaultValue={order.title} onBlur={(e) => patch({ title: e.target.value })} /></label>
        <label className="text-sm space-y-1"><span>{bn ? "ঠিক হওয়া দাম ৳" : "Agreed price ৳"}</span>
          <Input inputMode="decimal" defaultValue={String(order.price)} onBlur={(e) => patch({ price: parseNum(e.target.value) })} /></label>
        <label className="text-sm space-y-1"><span>{bn ? "ডেলিভারির তারিখ" : "Delivery date"}</span>
          <Input type="date" defaultValue={order.due_date ?? ""} onBlur={(e) => patch({ due_date: e.target.value || null })} /></label>
        <label className="text-sm space-y-1"><span>{bn ? "নোট" : "Note"}</span>
          <Input defaultValue={order.note} onBlur={(e) => patch({ note: e.target.value })} /></label>
        {order.customer_id && (
          <Link to={`/parties/${order.customer_id}`} className="text-sm text-primary underline sm:col-span-2">
            {bn ? "এই কাস্টমারের সব অর্ডার ও বাকি দেখুন" : "See all orders and dues of this customer"}
          </Link>
        )}
      </div>

      {custPhone && (
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" asChild><a href={waLink(custPhone, dueMsg)} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4 mr-1" />{bn ? "বাকি টাকার বার্তা" : "Due reminder"}</a></Button>
          <Button variant="outline" asChild><a href={waLink(custPhone, readyMsg)} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4 mr-1" />{bn ? "কাজ রেডি বার্তা" : "Ready message"}</a></Button>
          <Button variant="outline" asChild><a href={`tel:${custPhone}`}><Phone className="h-4 w-4 mr-1" />{bn ? "কল" : "Call"}</a></Button>
        </div>
      )}

      {/* money summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {[
          [bn ? "কাস্টমার থেকে পেলাম" : "Received", b.got, "text-primary"],
          [bn ? "বাইরে দিলাম" : "Paid out", b.paid, ""],
          [bn ? "হাতে আছে" : "In hand", b.inHand, b.inHand < 0 ? "text-destructive" : "text-primary"],
          [bn ? "কাস্টমারের বাকি" : "Customer owes", b.customerDue, "text-destructive"],
          [bn ? "সাপ্লায়ারকে দিতে বাকি" : "Owed to suppliers", b.supplierDue, b.supplierDue > 0 ? "text-destructive" : ""],
          [bn ? "আসল লাভ" : "Real profit", b.profit, b.profit < 0 ? "text-destructive" : "text-primary"],
        ].map(([l, v, c]) => (
          <div key={l as string} className="rounded-xl border-2 border-border p-3">
            <div className="text-xs text-muted-foreground">{l}</div>
            <div className={cn("text-lg font-bold", c as string)}>{tk(v as number)}</div>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        {bn ? `আসল খরচ ${tk(b.realCost)} — সব বিল ধরা হয়েছে, দেওয়া হোক বা না হোক।` : `Real cost ${tk(b.realCost)} — all bills counted, paid or not.`}
      </p>
      {b.inHand < 0 && (
        <div className="rounded-xl border-2 border-destructive bg-destructive/10 p-3 text-sm flex gap-2">
          <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
          {bn ? `এই অর্ডারে পাওয়ার চেয়ে ${tk(-b.inHand)} বেশি দিয়ে ফেলেছেন। কাস্টমার থেকে টাকা নিন।` : `You paid ${tk(-b.inHand)} more than received on this order.`}
        </div>
      )}

      {/* steps */}
      <div className="rounded-xl border-2 border-border p-4 bg-card space-y-3">
        <h2 className="font-semibold">{bn ? "কাজের ধাপ — কে করছে, কবে" : "Work steps — who, when"}</h2>
        <div className="space-y-2">
          {order.steps.map((s, i) => {
            const sp = parties.find((p) => p.id === s.party_id);
            return (
              <div key={i} className={cn("rounded-lg border-2", s.done ? "border-primary/60 bg-primary/5" : "border-border")}>
                <div className="flex items-center gap-2 p-2">
                  <button onClick={() => setStep(i, { done: !s.done })}
                    className={cn("h-6 w-6 shrink-0 rounded-md border-2 grid place-items-center", s.done ? "bg-primary border-primary text-primary-foreground" : "border-border")}
                    aria-label="done">{s.done && <Check className="h-4 w-4" />}</button>
                  <button className="flex-1 min-w-0 text-left" onClick={() => setOpenStep(openStep === i ? null : i)}>
                    <div className={cn("font-medium", s.done && "line-through opacity-70")}>{s.name}</div>
                    <div className="text-xs text-muted-foreground truncate">
                      {s.party || (bn ? "কে করছে লেখা নেই" : "No one set")}
                      {s.due_date && <span className={dateTone(s.done ? null : s.due_date)}> · {bn ? "হবে" : "due"} {s.due_date}</span>}
                      {s.call_on && !s.done && <span className={dateTone(s.call_on)}> · {bn ? "ফোন" : "call"} {s.call_on}</span>}
                    </div>
                  </button>
                  {sp?.phone && (
                    <a className="p-1" aria-label="whatsapp" target="_blank" rel="noreferrer"
                      href={waLink(sp.phone, bn ? `ভাই, "${job}" কাজের ${s.name} কতদূর?` : `Hi, how is the ${s.name} for "${job}"?`)}>
                      <MessageCircle className="h-4 w-4 text-primary" />
                    </a>
                  )}
                  <ChevronDown className={cn("h-4 w-4 transition", openStep === i && "rotate-180")} onClick={() => setOpenStep(openStep === i ? null : i)} />
                </div>
                {openStep === i && (
                  <div className="grid sm:grid-cols-3 gap-2 p-2 pt-0">
                    <label className="text-xs space-y-1"><span>{bn ? "কে করছে" : "Who"}</span>
                      <Input list="step-party" defaultValue={s.party ?? ""} onBlur={(e) => e.target.value !== (s.party ?? "") && saveStepParty(i, e.target.value)} />
                    </label>
                    <label className="text-xs space-y-1"><span>{bn ? "কবে হবে" : "Due"}</span>
                      <Input type="date" defaultValue={s.due_date ?? ""} onBlur={(e) => setStep(i, { due_date: e.target.value || null })} /></label>
                    <label className="text-xs space-y-1"><span>{bn ? "কবে ফোন দিব" : "Call on"}</span>
                      <Input type="date" defaultValue={s.call_on ?? ""} onBlur={(e) => setStep(i, { call_on: e.target.value || null })} /></label>
                    <button className="text-xs text-destructive text-left" onClick={() => patch({ steps: order.steps.filter((_, j) => j !== i) })}>
                      {bn ? "এই ধাপ বাদ দিন" : "Remove step"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          <datalist id="step-party">{parties.filter((p) => p.kind !== "customer").map((p) => <option key={p.id} value={p.name}>{p.role}</option>)}</datalist>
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

      {/* tasks */}
      <div className="rounded-xl border-2 border-border p-4 bg-card space-y-3">
        <h2 className="font-semibold">{bn ? "মনে রাখার কাজ" : "To-do"}</h2>
        {tasks.map((t) => (
          <div key={t.id} className="flex items-center gap-2">
            <button onClick={async () => { await updateTask(t.id, { done: !t.done }); refresh(); }}
              className={cn("h-6 w-6 shrink-0 rounded-md border-2 grid place-items-center", t.done ? "bg-primary border-primary text-primary-foreground" : "border-border")}>
              {t.done && <Check className="h-4 w-4" />}</button>
            <span className={cn("flex-1 text-sm", t.done && "line-through opacity-60")}>{t.title}
              {t.due_date && <span className={cn("ml-1 text-xs", !t.done && dateTone(t.due_date))}>· {t.due_date}</span>}</span>
            <button onClick={async () => { await deleteTask(t.id); refresh(); }} aria-label="delete"><Trash2 className="h-4 w-4 text-muted-foreground" /></button>
          </div>
        ))}
        <div className="grid sm:grid-cols-[1fr_auto_auto] gap-2">
          <Input placeholder={bn ? "যেমন: রহিমকে ডিজাইন পাঠাতে হবে" : "e.g. send design to printer"} value={tf.title} onChange={(e) => setTf({ ...tf, title: e.target.value })} />
          <Input type="date" value={tf.due} onChange={(e) => setTf({ ...tf, due: e.target.value })} />
          <Button variant="outline" onClick={saveTask}><Plus className="h-4 w-4" /></Button>
        </div>
      </div>

      {/* bills */}
      <div className="rounded-xl border-2 border-border p-4 bg-card space-y-3">
        <h2 className="font-semibold">{bn ? "সাপ্লায়ারের বিল (বাকিতে কাজ করলেও লিখুন)" : "Supplier bills"}</h2>
        {bills.map((bl) => (
          <div key={bl.id} className="flex justify-between items-center text-sm gap-2">
            <span className="min-w-0">{pName(bl.party_id) || "—"}{bl.step && <span className="text-muted-foreground"> · {bl.step}</span>} <span className="text-xs text-muted-foreground">· {bl.billed_on}</span></span>
            <span className="flex items-center gap-2"><b>{tk(bl.amount)}</b>
              <button aria-label="delete" onClick={async () => { if (window.confirm(bn ? "মুছবেন?" : "Delete?")) { await deleteBill(bl.id); refresh(); } }}><Trash2 className="h-4 w-4 text-muted-foreground" /></button></span>
          </div>
        ))}
        <div className="grid sm:grid-cols-4 gap-2">
          <PartyInput id="bill-party" value={bf.party} onChange={(v) => setBf({ ...bf, party: v })} parties={parties} kinds={["supplier", "staff"]} placeholder={bn ? "কার বিল" : "Who"} />
          <select className="h-10 rounded-md border border-input bg-background px-2" value={bf.step} onChange={(e) => setBf({ ...bf, step: e.target.value })}>
            <option value="">{bn ? "কোন কাজ" : "Step"}</option>
            {order.steps.map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}
          </select>
          <Input inputMode="decimal" placeholder={bn ? "বিল ৳" : "Bill ৳"} value={bf.amount} onChange={(e) => setBf({ ...bf, amount: e.target.value })} />
          <Button variant="outline" onClick={saveBill}>{bn ? "বিল লিখুন" : "Add bill"}</Button>
        </div>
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
                <PartyInput id="pay-party" value={pf.party} onChange={(v) => setPf({ ...pf, party: v })} parties={parties} kinds={["supplier", "staff"]} /></label>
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
                  {p.direction === "in" ? (bn ? "পেলাম" : "Received") : `${bn ? "দিলাম" : "Paid"}${(pName(p.party_id) || p.party) ? " — " + (pName(p.party_id) || p.party) : ""}`}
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
