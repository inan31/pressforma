// "Today" summary: deliveries, late orders, calls/tasks due, today's cash, dues; plus shop expenses (full view only).
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Truck, AlertTriangle, PhoneCall, Wallet, Check, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import {
  listOrders, listPayments, listBills, listTasks, listParties, addPayment, deletePayment, updateTask,
  balance, todayStr, tk, parseNum,
  type ShopOrder, type Payment, type Bill, type Task, type Party,
} from "@/lib/orders/store";

export default function TodayPanel({ bn, full = false }: { bn: boolean; full?: boolean }) {
  const { user } = useAuth();
  const [d, setD] = useState<{ orders: ShopOrder[]; pays: Payment[]; bills: Bill[]; tasks: Task[]; parties: Party[] } | null>(null);
  const [ef, setEf] = useState({ category: "", amount: "", note: "", date: todayStr() });

  const refresh = useCallback(() => {
    Promise.all([listOrders(), listPayments(), listBills(), listTasks(), listParties()])
      .then(([orders, pays, bills, tasks, parties]) => setD({ orders, pays, bills, tasks, parties }))
      .catch(() => setD({ orders: [], pays: [], bills: [], tasks: [], parties: [] }));
  }, []);
  useEffect(() => { if (user) refresh(); }, [user, refresh]);

  const t = todayStr();
  const v = useMemo(() => {
    if (!d) return null;
    const open = d.orders.filter((o) => o.status !== "done");
    const today = open.filter((o) => o.due_date === t);
    const late = open.filter((o) => o.due_date && o.due_date < t);
    const calls: { key: string; label: string; to: string; date: string }[] = [];
    open.forEach((o) => o.steps.forEach((s, i) => {
      if (s.done) return;
      const date = s.call_on && s.call_on <= t ? s.call_on : s.due_date && s.due_date <= t ? s.due_date : null;
      if (date) calls.push({ key: o.id + i, label: `${s.name}${s.party ? " — " + s.party : ""} (${o.title || o.customer})`, to: `/orders/${o.id}`, date });
    }));
    const tasks = d.tasks.filter((x) => !x.done && x.due_date && x.due_date <= t);
    const inToday = d.pays.filter((p) => p.paid_on === t && p.direction === "in").reduce((s, p) => s + p.amount, 0);
    const outToday = d.pays.filter((p) => p.paid_on === t && p.direction === "out").reduce((s, p) => s + p.amount, 0);
    let custDue = 0;
    d.orders.forEach((o) => { custDue += balance(o, d.pays.filter((p) => p.order_id === o.id)).customerDue; });
    let supDue = 0;
    d.parties.filter((p) => p.kind === "supplier").forEach((p) => {
      const billed = d.bills.filter((b) => b.party_id === p.id).reduce((s, b) => s + b.amount, 0);
      const paid = d.pays.filter((x) => x.party_id === p.id && x.direction === "out").reduce((s, x) => s + x.amount, 0);
      supDue += Math.max(0, billed - paid);
    });
    const month = t.slice(0, 7);
    const expenses = d.pays.filter((p) => !p.order_id && !p.party_id && p.direction === "out");
    const monthExp = expenses.filter((p) => p.paid_on.startsWith(month)).reduce((s, p) => s + p.amount, 0);
    return { today, late, calls, tasks, inToday, outToday, custDue, supDue, expenses, monthExp };
  }, [d, t]);

  if (!user) return null;
  if (!v) return <div className="container py-6"><Loader2 className="h-5 w-5 animate-spin" /></div>;
  const empty = !d!.orders.length && !d!.tasks.length && !full;
  if (empty) return null;

  const cats = bn ? ["দোকান ভাড়া", "বিদ্যুৎ", "বেতন", "চা-নাস্তা", "যাতায়াত", "অন্যান্য"] : ["Rent", "Electricity", "Salary", "Tea/snacks", "Transport", "Other"];
  const saveExp = async () => {
    const amount = parseNum(ef.amount);
    if (amount <= 0) { toast.error(bn ? "টাকার পরিমাণ দিন" : "Enter amount"); return; }
    try {
      await addPayment({ order_id: null, party_id: null, direction: "out", amount, category: ef.category || cats[cats.length - 1], purpose: ef.note, paid_on: ef.date, method: "cash" });
      setEf({ ...ef, amount: "", note: "" }); refresh();
    } catch { toast.error(bn ? "সেভ হলো না" : "Could not save"); }
  };

  const Box = ({ icon: I, label, children, tone }: { icon: typeof Truck; label: string; children: React.ReactNode; tone?: string }) => (
    <div className={cn("rounded-xl border-2 p-3 bg-card space-y-1", tone ?? "border-border")}>
      <div className="flex items-center gap-1.5 text-sm font-semibold"><I className="h-4 w-4" />{label}</div>
      {children}
    </div>
  );
  const OrderLinks = ({ list }: { list: ShopOrder[] }) => list.length === 0
    ? <p className="text-xs text-muted-foreground">{bn ? "নেই" : "None"}</p>
    : <ul className="text-sm space-y-0.5">{list.slice(0, 5).map((o) => <li key={o.id}><Link className="underline" to={`/orders/${o.id}`}>{o.customer || "—"} · {o.title}</Link></li>)}</ul>;

  return (
    <section className="container py-6 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-bold">{bn ? "আজ" : "Today"} <span className="text-sm font-normal text-muted-foreground">{t}</span></h2>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" asChild><Link to="/orders">{bn ? "সব অর্ডার" : "All orders"}</Link></Button>
          {!full && <Button size="sm" variant="outline" asChild><Link to="/today">{bn ? "বিস্তারিত" : "More"}</Link></Button>}
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <Box icon={Truck} label={`${bn ? "আজ ডেলিভারি" : "Due today"} (${v.today.length})`} tone={v.today.length ? "border-accent" : undefined}><OrderLinks list={v.today} /></Box>
        <Box icon={AlertTriangle} label={`${bn ? "দেরি হচ্ছে" : "Late"} (${v.late.length})`} tone={v.late.length ? "border-destructive" : undefined}><OrderLinks list={v.late} /></Box>
        <Box icon={PhoneCall} label={`${bn ? "আজ যাকে ফোন / যা করতে হবে" : "Calls & to-dos"} (${v.calls.length + v.tasks.length})`}>
          {v.calls.length + v.tasks.length === 0 ? <p className="text-xs text-muted-foreground">{bn ? "নেই" : "None"}</p> : (
            <ul className="text-sm space-y-1">
              {v.calls.slice(0, 6).map((c) => <li key={c.key}><Link className={cn("underline", c.date < t && "text-destructive")} to={c.to}>{c.label}</Link></li>)}
              {v.tasks.slice(0, 6).map((x) => (
                <li key={x.id} className="flex items-center gap-2">
                  <button aria-label="done" className="h-5 w-5 rounded border-2 border-border grid place-items-center" onClick={async () => { await updateTask(x.id, { done: true }); refresh(); }}><Check className="h-3 w-3 opacity-40" /></button>
                  {x.order_id ? <Link className={cn("underline", x.due_date! < t && "text-destructive")} to={`/orders/${x.order_id}`}>{x.title}</Link> : <span>{x.title}</span>}
                </li>
              ))}
            </ul>
          )}
        </Box>
        <Box icon={Wallet} label={bn ? "টাকা" : "Money"}>
          <div className="text-sm grid grid-cols-2 gap-x-3 gap-y-1">
            <span>{bn ? "আজ এলো" : "In today"}</span><b className="text-primary">{tk(v.inToday)}</b>
            <span>{bn ? "আজ গেল" : "Out today"}</span><b>{tk(v.outToday)}</b>
            <Link to="/parties" className="underline">{bn ? "কাস্টমারদের কাছে বাকি" : "Customers owe"}</Link><b className="text-destructive">{tk(v.custDue)}</b>
            <Link to="/parties" className="underline">{bn ? "সাপ্লায়ারকে দিতে বাকি" : "We owe suppliers"}</Link><b className="text-destructive">{tk(v.supDue)}</b>
          </div>
        </Box>
      </div>

      {full && (
        <div className="rounded-xl border-2 border-border p-4 bg-card space-y-3">
          <h3 className="font-semibold">{bn ? "দোকানের খরচ (অর্ডারের বাইরে)" : "Shop expenses"} <span className="text-sm font-normal text-muted-foreground">— {bn ? "এই মাসে" : "this month"} {tk(v.monthExp)}</span></h3>
          <div className="grid sm:grid-cols-5 gap-2">
            <select className="h-10 rounded-md border border-input bg-background px-2" value={ef.category} onChange={(e) => setEf({ ...ef, category: e.target.value })}>
              <option value="">{bn ? "কী খরচ" : "Type"}</option>
              {cats.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <Input inputMode="decimal" placeholder={bn ? "টাকা ৳" : "Amount ৳"} value={ef.amount} onChange={(e) => setEf({ ...ef, amount: e.target.value })} />
            <Input placeholder={bn ? "নোট" : "Note"} value={ef.note} onChange={(e) => setEf({ ...ef, note: e.target.value })} />
            <Input type="date" value={ef.date} onChange={(e) => setEf({ ...ef, date: e.target.value })} />
            <Button onClick={saveExp}>{bn ? "লিখুন" : "Save"}</Button>
          </div>
          <div className="divide-y-2 divide-border">
            {v.expenses.slice(0, 30).map((p) => (
              <div key={p.id} className="py-2 flex justify-between text-sm gap-2">
                <span>{p.category}{p.purpose && <span className="text-muted-foreground"> · {p.purpose}</span>} <span className="text-xs text-muted-foreground">· {p.paid_on}</span></span>
                <span className="flex items-center gap-2"><b>{tk(p.amount)}</b>
                  <button aria-label="delete" onClick={async () => { if (window.confirm(bn ? "মুছবেন?" : "Delete?")) { await deletePayment(p.id); refresh(); } }}><Trash2 className="h-4 w-4 text-muted-foreground" /></button></span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
