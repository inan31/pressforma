// Orders: list (running / due today / late / done) and one order's steps, bills, tasks + money ledger.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Plus, Trash2, Loader2, AlertTriangle, Check, FileText, Camera, X, ImageIcon, ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  listOrders, getOrder, createOrder, updateOrder, deleteOrder,
  listPayments, addPayment, deletePayment, listParties, ensureParty,
  listBills, deleteBill, updatePayment, uploadOrderImage, orderImageUrl, removeOrderImage,
  balance, todayStr, tk, parseNum,
  type ShopOrder, type Payment, type Party, type Bill,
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

function OrderImg({ path, onOpen }: { path: string; onOpen: (u: string) => void }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { let a = true; orderImageUrl(path).then((u) => a && setUrl(u)); return () => { a = false; }; }, [path]);
  return url
    ? <img src={url} alt="" onClick={() => onOpen(url)} className="h-16 w-16 rounded-md object-cover border-2 border-border cursor-zoom-in" />
    : <div className="h-16 w-16 rounded-md bg-muted grid place-items-center"><ImageIcon className="h-4 w-4 opacity-50" /></div>;
}

type Form = { id?: string; direction: "in" | "out"; amount: string; party: string; purpose: string; details: string; method: string; paid_on: string; images: string[] };
const blankForm = (direction: "in" | "out"): Form => ({ direction, amount: "", party: "", purpose: "", details: "", method: "", paid_on: todayStr(), images: [] });

function OrderDetail({ id, bn }: { id: string; bn: boolean }) {
  const [order, setOrder] = useState<ShopOrder | null>(null);
  const [pays, setPays] = useState<Payment[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [newStep, setNewStep] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState<string | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const [editSteps, setEditSteps] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const navigate = useNavigate();

  const refresh = useCallback(() => {
    Promise.all([getOrder(id), listPayments(id), listBills({ orderId: id }), listParties()])
      .then(([o, p, bl, pt]) => { setOrder(o); setPays(p); setBills(bl); setParties(pt); })
      .catch(() => toast.error(bn ? "আনা গেল না" : "Could not load"))
      .finally(() => setLoading(false));
  }, [id, bn]);
  useEffect(refresh, [refresh]);

  // Paste a screenshot (Ctrl+V) while the form is open.
  useEffect(() => {
    if (!form) return;
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.items ?? []).filter((i) => i.type.startsWith("image/")).map((i) => i.getAsFile()).filter(Boolean) as File[];
      if (files.length) { e.preventDefault(); addFiles(files); }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form?.direction, form?.id, !!form]);

  if (loading) return <Loader2 className="h-6 w-6 animate-spin mx-auto my-10" />;
  if (!order) return <p className="text-center py-10">{bn ? "পাওয়া যায়নি" : "Not found"}</p>;

  const b = balance(order, pays, bills);
  const pName = (p: Payment) => parties.find((x) => x.id === p.party_id)?.name || p.party;
  const patch = async (p: Partial<ShopOrder>) => {
    setOrder({ ...order, ...p });
    try { await updateOrder(order.id, p); } catch { toast.error(bn ? "সেভ হলো না" : "Could not save"); }
  };

  async function addFiles(files: File[]) {
    setBusy(true);
    try {
      const paths = await Promise.all(files.map((f) => uploadOrderImage(id, f)));
      setForm((f) => f && { ...f, images: [...f.images, ...paths] });
    } catch { toast.error(bn ? "ছবি দেওয়া গেল না" : "Could not add photo"); }
    setBusy(false);
  }

  const saveForm = async () => {
    if (!form) return;
    const amount = parseNum(form.amount);
    if (amount <= 0) { toast.error(bn ? "টাকার পরিমাণ দিন" : "Enter amount"); return; }
    setBusy(true);
    try {
      let party = form.party.trim(), party_id: string | null = null;
      if (form.direction === "in") { party = order.customer; party_id = order.customer_id; }
      else if (party) party_id = (await ensureParty(party, "supplier", parties))?.id ?? null;
      const row = { direction: form.direction, amount, party, party_id, purpose: form.purpose, details: form.details, method: form.method, paid_on: form.paid_on, images: form.images };
      if (form.id) await updatePayment(form.id, row);
      else await addPayment({ ...row, order_id: order.id, ref: "" });
      setForm(null);
      refresh();
    } catch { toast.error(bn ? "সেভ হলো না" : "Could not save"); }
    setBusy(false);
  };

  const methods = [["bkash", bn ? "বিকাশ" : "bKash"], ["nagad", bn ? "নগদ" : "Nagad"], ["cash", bn ? "ক্যাশ" : "Cash"], ["bank", bn ? "ব্যাংক" : "Bank"]];
  const mLabel = (m: string) => methods.find((x) => x[0] === m)?.[1] ?? "";
  const chip = (on: boolean) => cn("rounded-full border-2 px-3 py-1.5 text-sm font-medium", on ? "border-primary bg-primary text-primary-foreground" : "border-border");

  const openForm = (f: Form) => { setForm(f); setShowMore(!!(f.party || f.method) || f.paid_on !== todayStr()); };
  const dateLabel = (d: string) => (d === todayStr() ? (bn ? "আজ" : "Today") : d);

  return (
    <div className="container max-w-3xl py-6 space-y-5">
      <div className="flex gap-2 flex-wrap">
        <Button variant="outline" onClick={() => navigate("/orders")}><ArrowLeft className="h-4 w-4 mr-1" />{bn ? "সব খাতা" : "All ledgers"}</Button>
        {order.quotation_id && (
          <Button variant="outline" asChild><Link to={`/quotation?id=${order.quotation_id}`}><FileText className="h-4 w-4 mr-1" />{bn ? "কোটেশন দেখুন" : "View quotation"}</Link></Button>
        )}
      </div>

      {/* top */}
      <div className="rounded-xl border-2 border-border p-4 bg-card space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-lg font-bold">{order.customer || "—"}</div>
            <div className="text-sm text-muted-foreground">{order.title || "—"}</div>
          </div>
          <button className="text-sm text-primary underline shrink-0" onClick={() => setShowInfo((v) => !v)}>{showInfo ? (bn ? "বন্ধ" : "Close") : (bn ? "বদলান" : "Edit")}</button>
        </div>
        {showInfo && (
          <div className="grid sm:grid-cols-2 gap-2">
            <Input defaultValue={order.customer} placeholder={bn ? "কাস্টমার" : "Customer"} onBlur={(e) => patch({ customer: e.target.value })} />
            <Input defaultValue={order.phone} placeholder={bn ? "ফোন" : "Phone"} onBlur={(e) => patch({ phone: e.target.value })} />
            <Input defaultValue={order.title} placeholder={bn ? "কাজ" : "Job"} onBlur={(e) => patch({ title: e.target.value })} />
            <Input inputMode="decimal" defaultValue={String(order.price)} placeholder={bn ? "দাম ৳" : "Price ৳"} onBlur={(e) => patch({ price: parseNum(e.target.value) })} />
          </div>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            [bn ? "দাম" : "Price", order.price, ""],
            [bn ? "পেলাম" : "Received", b.got, "text-primary"],
            [bn ? "দিলাম" : "Paid out", b.paid, ""],
            [bn ? "বাকি" : "Due", b.customerDue, b.customerDue > 0 ? "text-destructive" : "text-primary"],
          ].map(([l, v, c]) => (
            <div key={l as string} className="rounded-lg border-2 border-border p-2">
              <div className="text-xs text-muted-foreground">{l}</div>
              <div className={cn("text-lg font-bold", c as string)}>{tk(v as number)}</div>
            </div>
          ))}
        </div>
        <div className="text-xs text-muted-foreground">{bn ? "এই কাজে লাভ" : "Profit on this job"} <b className={b.profit < 0 ? "text-destructive" : "text-foreground"}>{tk(b.profit)}</b></div>
      </div>

      {/* steps */}
      <div className="rounded-xl border-2 border-border p-4 bg-card space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="font-semibold">{bn ? "কাজের ধাপ — হলে টিক দিন" : "Work steps — tick when done"}</h2>
          <div className="flex gap-3 text-sm">
            <button className="text-primary underline" onClick={() => setEditSteps((v) => !v)}>{editSteps ? (bn ? "ঠিক আছে" : "Done") : (bn ? "ধাপ বদলান" : "Edit steps")}</button>
            <button className={cn("underline", order.status === "done" ? "text-muted-foreground" : "text-primary")} onClick={() => patch({ status: order.status === "done" ? "running" : "done" })}>
              {order.status === "done" ? (bn ? "আবার চালু" : "Reopen") : (bn ? "পুরো কাজ শেষ" : "Job done")}
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {order.steps.map((s, i) => (
            <span key={i} className={cn("inline-flex items-center rounded-full border-2 text-sm", s.done ? "border-primary bg-primary text-primary-foreground" : "border-border")}>
              <button className="px-3 py-1.5 inline-flex items-center gap-1" onClick={() => patch({ steps: order.steps.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) })}>
                {s.done && <Check className="h-3.5 w-3.5" />}{s.name}
              </button>
              {editSteps && <button className="pr-2 opacity-70" aria-label="remove" onClick={() => patch({ steps: order.steps.filter((_, j) => j !== i) })}>×</button>}
            </span>
          ))}
        </div>
        {editSteps && (
          <div className="flex gap-2">
            <Input placeholder={bn ? "নতুন ধাপ (যেমন ফয়েল)" : "New step"} value={newStep} onChange={(e) => setNewStep(e.target.value)} />
            <Button variant="outline" onClick={() => { if (newStep.trim()) { patch({ steps: [...order.steps, { name: newStep.trim(), done: false }] }); setNewStep(""); } }}><Plus className="h-4 w-4" /></Button>
          </div>
        )}
      </div>

      {/* money */}
      <div className="grid grid-cols-2 gap-2">
        <Button size="lg" className="h-14 text-base whitespace-normal leading-tight" variant={form?.direction === "out" && !form.id ? "default" : "outline"} onClick={() => openForm(blankForm("out"))}>
          <ArrowUpRight className="h-5 w-5 mr-1" />{bn ? "টাকা দিলাম" : "I paid"}
        </Button>
        <Button size="lg" className="h-14 text-base whitespace-normal leading-tight" variant={form?.direction === "in" && !form.id ? "default" : "outline"} onClick={() => openForm(blankForm("in"))}>
          <ArrowDownLeft className="h-5 w-5 mr-1" />{bn ? "কাস্টমার দিল" : "Customer paid"}
        </Button>
      </div>

      {form && (
        <div className="rounded-xl border-2 border-primary p-4 bg-card space-y-3">
          <h3 className="font-semibold">{form.id ? (bn ? "লেখা ঠিক করুন" : "Edit entry") : form.direction === "out" ? (bn ? "টাকা দিলাম" : "I paid") : (bn ? "কাস্টমার দিল" : "Customer paid")}</h3>
          <Input autoFocus inputMode="decimal" className="h-14 text-2xl font-bold" placeholder="৳ 0" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          {form.direction === "out" && (
            <div className="space-y-1">
              <div className="text-sm text-muted-foreground">{bn ? "কোন কাজে (না দিলেও চলে)" : "For (optional)"}</div>
              <div className="flex flex-wrap gap-2">
                {[...order.steps.map((s) => s.name), bn ? "অন্যান্য" : "Other"].map((n) => (
                  <button key={n} type="button" className={chip(form.purpose === n)} onClick={() => setForm({ ...form, purpose: form.purpose === n ? "" : n })}>{n}</button>
                ))}
              </div>
            </div>
          )}
          <div className="space-y-1">
            <div className="text-sm text-muted-foreground">{bn ? "বিস্তারিত — যা খুশি লিখুন" : "Details — write anything"}</div>
            <Textarea rows={5} value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })}
              placeholder={bn ? "যেমন: করিম প্লেট হাউস, ৩টা প্লেট, ১টা আবার করতে হয়েছে" : "e.g. Karim plates, 3 plates, one redone"} />
          </div>
          <div className="space-y-2">
            {form.images.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {form.images.map((p) => (
                  <div key={p} className="relative">
                    <OrderImg path={p} onOpen={setZoom} />
                    <button className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-destructive text-destructive-foreground grid place-items-center" aria-label="remove"
                      onClick={() => { removeOrderImage(p); setForm({ ...form, images: form.images.filter((x) => x !== p) }); }}><X className="h-3.5 w-3.5" /></button>
                  </div>
                ))}
              </div>
            )}
            <label className={cn("flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-primary px-3 py-3 text-base font-medium text-primary cursor-pointer", busy && "opacity-50")}>
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}{bn ? "ছবি / স্ক্রিনশট দিন" : "Add photo / screenshot"}
              <input type="file" accept="image/*" multiple className="hidden" disabled={busy}
                onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ""; if (f.length) addFiles(f); }} />
            </label>
            <p className="text-xs text-muted-foreground hidden md:block">{bn ? "কম্পিউটারে স্ক্রিনশট কপি করে এখানে Ctrl+V দিলেও বসবে।" : "On computer, paste a copied screenshot with Ctrl+V."}</p>
          </div>
          <button type="button" className="text-sm text-primary underline" onClick={() => setShowMore((v) => !v)}>
            {showMore ? (bn ? "কম দেখান" : "Less") : (bn ? "আরও (কাকে, বিকাশ/ক্যাশ, তারিখ)" : "More (to whom, method, date)")}
          </button>
          {showMore && (
            <div className="space-y-3 rounded-lg border-2 border-border p-3">
              {form.direction === "out" && (
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground">{bn ? "কাকে" : "To whom"}</div>
                  <PartyInput id="pay-party" value={form.party} onChange={(v) => setForm({ ...form, party: v })} parties={parties} kinds={["supplier", "staff"]} />
                </div>
              )}
              <div className="flex flex-wrap gap-2 items-center">
                {methods.map(([v, l]) => <button key={v} type="button" className={chip(form.method === v)} onClick={() => setForm({ ...form, method: form.method === v ? "" : v })}>{l}</button>)}
                <Input type="date" className="w-auto" value={form.paid_on} onChange={(e) => setForm({ ...form, paid_on: e.target.value })} />
              </div>
            </div>
          )}
          <div className="flex gap-2">
            <Button size="lg" className="flex-1" onClick={saveForm} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : (bn ? "লিখে রাখুন" : "Save")}</Button>
            <Button size="lg" variant="ghost" onClick={() => setForm(null)}>{bn ? "বাতিল" : "Cancel"}</Button>
          </div>
        </div>
      )}

      {/* entries */}
      <div className="space-y-2">
        {pays.length === 0 && bills.length === 0 && <p className="text-center text-sm text-muted-foreground py-6">{bn ? "এখনো কিছু লেখা হয়নি" : "Nothing recorded yet"}</p>}
        {pays.map((p) => {
          const open = openId === p.id;
          return (
            <div key={p.id} className={cn("rounded-xl border-2 bg-card p-3 space-y-2", open ? "border-primary" : "border-border")}>
              <button className="w-full text-left flex justify-between gap-2" onClick={() => setOpenId(open ? null : p.id)}>
                <div className="min-w-0">
                  <div className="font-semibold flex flex-wrap items-center gap-1">
                    <span>{p.direction === "in" ? (bn ? "কাস্টমার দিল" : "Customer paid") : (bn ? "দিলাম" : "Paid")}</span>
                    {p.direction === "out" && pName(p) && <span>— {pName(p)}</span>}
                    {p.purpose && <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{p.purpose}</span>}
                  </div>
                  <div className="text-xs text-muted-foreground">{dateLabel(p.paid_on)}{mLabel(p.method) && ` · ${mLabel(p.method)}`}</div>
                </div>
                <b className={cn("text-lg whitespace-nowrap", p.direction === "in" ? "text-primary" : "text-destructive")}>{p.direction === "in" ? "+" : "−"}{tk(p.amount)}</b>
              </button>
              {p.details && <p className={cn("text-sm whitespace-pre-line", !open && "line-clamp-2")}>{p.details}</p>}
              {p.images.length > 0 && <div className="flex flex-wrap gap-2">{p.images.map((x) => <OrderImg key={x} path={x} onOpen={setZoom} />)}</div>}
              {open && (
                <div className="flex gap-2 pt-1">
                  <Button size="sm" variant="outline" onClick={() => { openForm({ id: p.id, direction: p.direction, amount: String(p.amount), party: pName(p), purpose: p.purpose, details: p.details, method: p.method, paid_on: p.paid_on, images: p.images }); setOpenId(null); window.scrollTo({ top: 0, behavior: "smooth" }); }}>{bn ? "ঠিক করুন / ছবি দিন" : "Edit / add photo"}</Button>
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={async () => { if (window.confirm(bn ? "মুছবেন?" : "Delete?")) { await deletePayment(p.id); p.images.forEach(removeOrderImage); refresh(); } }}><Trash2 className="h-4 w-4 mr-1" />{bn ? "মুছুন" : "Delete"}</Button>
                </div>
              )}
            </div>
          );
        })}
        {bills.length > 0 && (
          <div className="rounded-xl border-2 border-dashed border-border p-3 text-sm space-y-1">
            <div className="text-xs text-muted-foreground">{bn ? "আগের বিল (লাভের হিসাবে ধরা আছে)" : "Older bills (counted in profit)"}</div>
            {bills.map((x) => (
              <div key={x.id} className="flex justify-between"><span>{x.step || "—"} · {x.billed_on}</span>
                <span className="flex gap-2"><b>{tk(x.amount)}</b><button aria-label="delete" onClick={async () => { if (window.confirm(bn ? "মুছবেন?" : "Delete?")) { await deleteBill(x.id); refresh(); } }}><Trash2 className="h-4 w-4 text-muted-foreground" /></button></span></div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-6 text-center">
        <button className="text-xs text-muted-foreground underline" onClick={async () => {
          if (!window.confirm(bn ? "এই খাতা আর এর সব টাকার লেখা মুছে যাবে। কোটেশন থাকবে। নিশ্চিত?" : "Delete this ledger and its entries? The quotation stays.")) return;
          pays.forEach((p) => p.images.forEach(removeOrderImage));
          await deleteOrder(order.id); navigate("/orders", { replace: true });
        }}>{bn ? "খাতা মুছুন" : "Delete ledger"}</button>
      </div>

      {zoom && (
        <div className="fixed inset-0 z-50 bg-background/95 grid place-items-center p-4" onClick={() => setZoom(null)}>
          <img src={zoom} alt="" className="max-h-full max-w-full rounded-lg" />
        </div>
      )}
    </div>
  );
}

export default function Orders() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const { orderId } = useParams();
  return orderId ? <OrderDetail id={orderId} bn={bn} /> : <OrderList bn={bn} />;
}
