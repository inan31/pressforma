// People ledger: customers, suppliers, staff. Each person's page shows dues across all orders.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Trash2, Loader2, MessageCircle, Phone, Link2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  listParties, createParty, updateParty, deleteParty, listOrders, listPayments, listBills,
  addPayment, addBill, updatePayment, updateOrder, deletePayment, deleteBill,
  tk, parseNum, todayStr, waLink, normName, KIND_LABEL,
  type Party, type PartyKind, type ShopOrder, type Payment, type Bill,
} from "@/lib/orders/store";

type Data = { parties: Party[]; orders: ShopOrder[]; pays: Payment[]; bills: Bill[] };

function useLedger(bn: boolean) {
  const [d, setD] = useState<Data>({ parties: [], orders: [], pays: [], bills: [] });
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(() => {
    Promise.all([listParties(), listOrders(), listPayments(), listBills()])
      .then(([parties, orders, pays, bills]) => setD({ parties, orders, pays, bills }))
      .catch(() => toast.error(bn ? "আনা গেল না" : "Could not load"))
      .finally(() => setLoading(false));
  }, [bn]);
  useEffect(refresh, [refresh]);
  return { ...d, loading, refresh };
}

/** Totals for one person. customer: owes us. supplier: we owe. staff: money still with them. */
export function personSums(p: Party, d: Data) {
  const myPays = d.pays.filter((x) => x.party_id === p.id);
  const myBills = d.bills.filter((b) => b.party_id === p.id);
  const billed = myBills.reduce((s, b) => s + b.amount, 0);
  if (p.kind === "customer") {
    const myOrders = d.orders.filter((o) => o.customer_id === p.id);
    const price = myOrders.reduce((s, o) => s + o.price, 0);
    const got = d.pays.filter((x) => x.direction === "in" && myOrders.some((o) => o.id === x.order_id)).reduce((s, x) => s + x.amount, 0);
    return { orders: myOrders, price, got, billed: 0, out: 0, salary: 0, due: Math.max(0, price - got) };
  }
  const salary = myPays.filter((x) => x.direction === "out" && x.category === "salary").reduce((s, x) => s + x.amount, 0);
  const out = myPays.filter((x) => x.direction === "out" && x.category !== "salary").reduce((s, x) => s + x.amount, 0)
    - myPays.filter((x) => x.direction === "in").reduce((s, x) => s + x.amount, 0);
  const due = p.kind === "supplier" ? billed - out : out - billed;
  return { orders: [] as ShopOrder[], price: 0, got: 0, billed, out, salary, due };
}

const KINDS: PartyKind[] = ["customer", "supplier", "staff"];

/* ============================ list ============================ */

function PartyList({ bn }: { bn: boolean }) {
  const d = useLedger(bn);
  const [kind, setKind] = useState<PartyKind>("customer");
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ name: "", phone: "", role: "" });

  const rows = useMemo(() => d.parties
    .filter((p) => p.kind === kind && (!q || normName(p.name + " " + p.role + " " + p.phone).includes(normName(q))))
    .map((p) => ({ p, s: personSums(p, d) }))
    .sort((a, b) => b.s.due - a.s.due), [d, kind, q]);

  const total = rows.reduce((s, r) => s + Math.max(0, r.s.due), 0);

  const save = async () => {
    if (!f.name.trim()) return;
    if (d.parties.some((p) => normName(p.name) === normName(f.name))) { toast.error(bn ? "এই নাম আগেই আছে" : "Name already exists"); return; }
    try { await createParty({ ...f, name: f.name.trim(), kind }); setF({ name: "", phone: "", role: "" }); setAdding(false); d.refresh(); }
    catch { toast.error(bn ? "সেভ হলো না" : "Could not save"); }
  };

  const totalLabel = kind === "customer" ? (bn ? "কাস্টমারদের কাছে মোট বাকি" : "Customers owe")
    : kind === "supplier" ? (bn ? "সাপ্লায়ারদের দিতে মোট বাকি" : "We owe suppliers")
    : (bn ? "কর্মচারীদের হাতে কাজের টাকা" : "Work money with staff");

  return (
    <div className="container max-w-4xl py-6 space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="font-display text-2xl font-bold">{bn ? "লোকের খাতা" : "People"}</h1>
        <div className="flex gap-2">
          <Button variant="outline" asChild><Link to="/orders">{bn ? "অর্ডার" : "Orders"}</Link></Button>
          <Button onClick={() => setAdding((v) => !v)}><Plus className="h-4 w-4 mr-1" />{bn ? "নতুন লোক" : "Add person"}</Button>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        {KINDS.map((k) => (
          <button key={k} onClick={() => setKind(k)}
            className={cn("rounded-full border-2 px-3 py-1 text-sm font-medium", kind === k ? "border-primary bg-primary text-primary-foreground" : "border-border")}>
            {KIND_LABEL[k][bn ? 0 : 1]} <span className="opacity-80">{d.parties.filter((p) => p.kind === k).length}</span>
          </button>
        ))}
      </div>

      <div className="rounded-xl border-2 border-border p-3">
        <div className="text-xs text-muted-foreground">{totalLabel}</div>
        <div className="text-xl font-bold text-destructive">{tk(total)}</div>
      </div>

      {adding && (
        <div className="rounded-xl border-2 border-primary/40 p-4 bg-card grid sm:grid-cols-4 gap-2">
          <Input placeholder={bn ? "নাম" : "Name"} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <Input placeholder={bn ? "ফোন" : "Phone"} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          <Input placeholder={bn ? "কী কাজ (যেমন প্লেট, লেমিনেশন)" : "Work (e.g. plates)"} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} />
          <Button onClick={save}>{bn ? `${KIND_LABEL[kind][0]} যোগ করুন` : "Add"}</Button>
        </div>
      )}

      <Input placeholder={bn ? "নাম বা ফোন দিয়ে খুঁজুন" : "Search"} value={q} onChange={(e) => setQ(e.target.value)} />

      {d.loading ? <Loader2 className="h-6 w-6 animate-spin mx-auto" /> : rows.length === 0 ? (
        <p className="text-center text-muted-foreground py-10">{bn ? "এখনো কেউ নেই। অর্ডারে নাম লিখলেও এখানে নিজে থেকে চলে আসবে।" : "No one yet. Names typed in orders appear here automatically."}</p>
      ) : (
        <div className="space-y-2">
          {rows.map(({ p, s }) => (
            <Link key={p.id} to={`/parties/${p.id}`} className="flex justify-between gap-2 rounded-xl border-2 border-border p-3 bg-card hover:border-primary/50">
              <div className="min-w-0">
                <div className="font-semibold truncate">{p.name}</div>
                <div className="text-xs text-muted-foreground">{[p.role, p.phone].filter(Boolean).join(" · ") || "—"}</div>
              </div>
              <div className="text-right text-sm">
                <div className="text-xs text-muted-foreground">
                  {p.kind === "customer" ? (bn ? "বাকি" : "Owes") : p.kind === "supplier" ? (bn ? "দিতে বাকি" : "We owe") : (bn ? "হাতে আছে" : "With them")}
                </div>
                <b className={s.due > 0 ? "text-destructive" : ""}>{tk(s.due)}</b>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================ detail ============================ */

function PartyDetail({ id, bn }: { id: string; bn: boolean }) {
  const d = useLedger(bn);
  const navigate = useNavigate();
  const [mf, setMf] = useState({ type: "pay", amount: "", note: "", method: "cash", date: todayStr() });
  const p = d.parties.find((x) => x.id === id);
  if (d.loading) return <Loader2 className="h-6 w-6 animate-spin mx-auto my-10" />;
  if (!p) return <p className="text-center py-10">{bn ? "পাওয়া যায়নি" : "Not found"}</p>;

  const s = personSums(p, d);
  const orderName = (oid: string | null) => { const o = d.orders.find((x) => x.id === oid); return o ? `${o.customer} · ${o.title}` : ""; };

  // Unlinked records whose typed name matches this person (for one-tap merge).
  const n = normName(p.name);
  const loosePays = d.pays.filter((x) => !x.party_id && x.party && normName(x.party) === n);
  const looseOrders = p.kind === "customer" ? d.orders.filter((o) => !o.customer_id && normName(o.customer) === n) : [];
  const merge = async () => {
    try {
      await Promise.all([
        ...loosePays.map((x) => updatePayment(x.id, { party_id: p.id })),
        ...looseOrders.map((o) => updateOrder(o.id, { customer_id: p.id })),
      ]);
      toast.success(bn ? "মিলিয়ে দেওয়া হলো" : "Linked");
      d.refresh();
    } catch { toast.error(bn ? "হলো না" : "Failed"); }
  };

  const saveMoney = async () => {
    const amount = parseNum(mf.amount);
    if (amount <= 0) { toast.error(bn ? "টাকার পরিমাণ দিন" : "Enter amount"); return; }
    try {
      if (mf.type === "bill" || mf.type === "spent") {
        await addBill({ party_id: p.id, amount, note: mf.note, step: mf.note, billed_on: mf.date });
      } else {
        await addPayment({
          order_id: null, party_id: p.id, party: p.name, amount, method: mf.method, paid_on: mf.date, purpose: mf.note,
          direction: mf.type === "back" ? "in" : "out", category: mf.type === "salary" ? "salary" : mf.type === "advance" ? "advance" : "",
        });
      }
      setMf({ ...mf, amount: "", note: "" });
      d.refresh();
    } catch { toast.error(bn ? "সেভ হলো না" : "Could not save"); }
  };

  const types: [string, string][] = p.kind === "supplier"
    ? [["pay", bn ? "টাকা দিলাম" : "Paid"], ["bill", bn ? "বিল এলো" : "Bill"]]
    : p.kind === "staff"
    ? [["advance", bn ? "কাজের/অগ্রিম টাকা দিলাম" : "Gave work money"], ["spent", bn ? "সে খরচ করল" : "They spent"], ["back", bn ? "ফেরত দিল" : "Returned"], ["salary", bn ? "বেতন দিলাম" : "Salary"]]
    : [];

  const history = [
    ...d.pays.filter((x) => x.party_id === p.id).map((x) => ({ id: x.id, date: x.paid_on, kind: "pay" as const, x })),
    ...d.bills.filter((b) => b.party_id === p.id).map((b) => ({ id: b.id, date: b.billed_on, kind: "bill" as const, b })),
  ].sort((a, b) => (a.date < b.date ? 1 : -1));

  const custMsg = bn ? `আসসালামু আলাইকুম। আপনার মোট বাকি ${tk(s.due)}। ধন্যবাদ।` : `Hello. Your total due is ${tk(s.due)}. Thank you.`;

  return (
    <div className="container max-w-4xl py-6 space-y-5">
      <Button variant="outline" onClick={() => navigate("/parties")}><ArrowLeft className="h-4 w-4 mr-1" />{bn ? "লোকের খাতায় ফিরুন" : "Back to people"}</Button>

      <div className="rounded-xl border-2 border-border p-4 bg-card grid sm:grid-cols-2 gap-3">
        <label className="text-sm space-y-1"><span>{bn ? "নাম" : "Name"}</span>
          <Input defaultValue={p.name} onBlur={async (e) => { if (e.target.value.trim() && e.target.value !== p.name) { await updateParty(p.id, { name: e.target.value.trim() }); d.refresh(); } }} /></label>
        <label className="text-sm space-y-1"><span>{bn ? "ফোন" : "Phone"}</span>
          <Input defaultValue={p.phone} onBlur={async (e) => { await updateParty(p.id, { phone: e.target.value }); d.refresh(); }} /></label>
        <label className="text-sm space-y-1"><span>{bn ? "কী কাজ করে" : "Work"}</span>
          <Input defaultValue={p.role} onBlur={(e) => updateParty(p.id, { role: e.target.value })} /></label>
        <label className="text-sm space-y-1"><span>{bn ? "ধরন" : "Type"}</span>
          <select className="w-full h-10 rounded-md border border-input bg-background px-2" value={p.kind}
            onChange={async (e) => { await updateParty(p.id, { kind: e.target.value as PartyKind }); d.refresh(); }}>
            {KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k][bn ? 0 : 1]}</option>)}
          </select></label>
        <label className="text-sm space-y-1 sm:col-span-2"><span>{bn ? "নোট" : "Note"}</span>
          <Input defaultValue={p.note} onBlur={(e) => updateParty(p.id, { note: e.target.value })} /></label>
      </div>

      {p.phone && (
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" asChild><a href={`tel:${p.phone}`}><Phone className="h-4 w-4 mr-1" />{bn ? "কল" : "Call"}</a></Button>
          <Button variant="outline" asChild><a href={waLink(p.phone, p.kind === "customer" ? custMsg : "")} target="_blank" rel="noreferrer">
            <MessageCircle className="h-4 w-4 mr-1" />{p.kind === "customer" ? (bn ? "বাকির বার্তা" : "Due reminder") : "WhatsApp"}</a></Button>
        </div>
      )}

      {(loosePays.length > 0 || looseOrders.length > 0) && (
        <div className="rounded-xl border-2 border-accent bg-accent/10 p-3 text-sm space-y-2">
          <p>{bn ? `হাতে লেখা "${p.name}" নামে ${loosePays.length + looseOrders.length}টা পুরোনো লেখা পাওয়া গেছে, যেগুলো এই খাতায় জোড়া নেই।` : `${loosePays.length + looseOrders.length} older entries typed as "${p.name}" are not linked.`}</p>
          <Button size="sm" onClick={merge}><Link2 className="h-4 w-4 mr-1" />{bn ? "মিলিয়ে দিন" : "Link them"}</Button>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {(p.kind === "customer"
          ? [[bn ? "মোট অর্ডার" : "Orders", s.orders.length, true], [bn ? "মোট দাম" : "Total", s.price], [bn ? "পেলাম" : "Received", s.got], [bn ? "মোট বাকি" : "Owes", s.due]]
          : p.kind === "supplier"
          ? [[bn ? "মোট বিল" : "Billed", s.billed], [bn ? "দিলাম" : "Paid", s.out], [bn ? "দিতে বাকি" : "We owe", s.due]]
          : [[bn ? "কাজের টাকা দিলাম" : "Work money given", s.out], [bn ? "খরচ করল" : "Spent", s.billed], [bn ? "তার হাতে আছে" : "With them", s.due], [bn ? "মোট বেতন" : "Salary paid", s.salary]]
        ).map(([l, v, plain]) => (
          <div key={l as string} className="rounded-xl border-2 border-border p-3">
            <div className="text-xs text-muted-foreground">{l}</div>
            <div className="text-lg font-bold">{plain ? String(v) : tk(v as number)}</div>
          </div>
        ))}
      </div>
      {p.kind === "staff" && s.due < 0 && (
        <p className="text-sm text-destructive">{bn ? `সে নিজের পকেট থেকে ${tk(-s.due)} বেশি খরচ করেছে — তাকে দিতে হবে।` : `They spent ${tk(-s.due)} of their own — you owe them.`}</p>
      )}

      {p.kind === "customer" && (
        <div className="space-y-2">
          <h2 className="font-semibold">{bn ? "এই কাস্টমারের অর্ডার" : "Orders"}</h2>
          {s.orders.map((o) => {
            const got = d.pays.filter((x) => x.order_id === o.id && x.direction === "in").reduce((a, x) => a + x.amount, 0);
            return (
              <Link key={o.id} to={`/orders/${o.id}`} className="flex justify-between rounded-xl border-2 border-border p-3 bg-card text-sm">
                <span>{o.title || "—"} <span className="text-xs text-muted-foreground">· {o.created_at.slice(0, 10)}</span></span>
                <span>{tk(o.price)} · {bn ? "বাকি" : "due"} <b className="text-destructive">{tk(Math.max(0, o.price - got))}</b></span>
              </Link>
            );
          })}
          <p className="text-xs text-muted-foreground">{bn ? "কাস্টমারের টাকা অর্ডারের পাতায় লিখুন।" : "Record customer payments on the order page."}</p>
        </div>
      )}

      {types.length > 0 && (
        <div className="rounded-xl border-2 border-border p-4 bg-card space-y-3">
          <h2 className="font-semibold">{bn ? "লিখুন" : "Record"}</h2>
          <div className="flex gap-2 flex-wrap">
            {types.map(([k, l]) => <Button key={k} size="sm" variant={mf.type === k ? "default" : "outline"} onClick={() => setMf({ ...mf, type: k })}>{l}</Button>)}
          </div>
          <div className="grid sm:grid-cols-4 gap-2">
            <Input inputMode="decimal" placeholder={bn ? "টাকা ৳" : "Amount ৳"} value={mf.amount} onChange={(e) => setMf({ ...mf, amount: e.target.value })} />
            <Input placeholder={bn ? "কী জন্য" : "For what"} value={mf.note} onChange={(e) => setMf({ ...mf, note: e.target.value })} />
            <Input type="date" value={mf.date} onChange={(e) => setMf({ ...mf, date: e.target.value })} />
            <Button onClick={saveMoney}>{bn ? "লিখে রাখুন" : "Save"}</Button>
          </div>
          <p className="text-xs text-muted-foreground">{bn ? "কোনো অর্ডারের কাজের বিল হলে অর্ডারের পাতা থেকে লিখলে অর্ডারের লাভেও ধরা পড়বে।" : "Bills for a specific order are best added on that order's page."}</p>
        </div>
      )}

      {p.kind !== "customer" && (
        <div className="rounded-xl border-2 border-border bg-card divide-y-2 divide-border">
          {history.length === 0 ? <p className="p-4 text-sm text-muted-foreground">{bn ? "এখনো কিছু লেখা নেই" : "Nothing yet"}</p> : history.map((h) => (
            <div key={h.id} className="p-3 flex justify-between gap-2 items-center text-sm">
              <div className="min-w-0">
                {h.kind === "bill"
                  ? <div className="font-medium">{p.kind === "staff" ? (bn ? "খরচ করল" : "Spent") : (bn ? "বিল" : "Bill")}{h.b.step && <span className="text-muted-foreground"> · {h.b.step}</span>}</div>
                  : <div className="font-medium">{h.x.direction === "in" ? (bn ? "ফেরত দিল" : "Returned") : h.x.category === "salary" ? (bn ? "বেতন" : "Salary") : (bn ? "দিলাম" : "Paid")}{h.x.purpose && <span className="text-muted-foreground"> · {h.x.purpose}</span>}</div>}
                <div className="text-xs text-muted-foreground">{h.date}{(h.kind === "bill" ? h.b.order_id : h.x.order_id) && ` · ${orderName(h.kind === "bill" ? h.b.order_id : h.x.order_id)}`}</div>
              </div>
              <div className="flex items-center gap-2">
                <b>{tk(h.kind === "bill" ? h.b.amount : h.x.amount)}</b>
                <button aria-label="delete" onClick={async () => { if (!window.confirm(bn ? "মুছবেন?" : "Delete?")) return; if (h.kind === "bill") await deleteBill(h.id); else await deletePayment(h.id); d.refresh(); }}>
                  <Trash2 className="h-4 w-4 text-muted-foreground" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Button variant="ghost" className="text-destructive" onClick={async () => {
        if (!window.confirm(bn ? "এই লোককে তালিকা থেকে মুছবেন? তার টাকার লেখা থাকবে, শুধু নাম জোড়া খুলে যাবে।" : "Remove this person? Money records stay.")) return;
        await deleteParty(p.id); navigate("/parties", { replace: true });
      }}><Trash2 className="h-4 w-4 mr-1" />{bn ? "লোক মুছুন" : "Delete person"}</Button>
    </div>
  );
}

export default function Parties() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const { partyId } = useParams();
  return partyId ? <PartyDetail id={partyId} bn={bn} /> : <PartyList bn={bn} />;
}
