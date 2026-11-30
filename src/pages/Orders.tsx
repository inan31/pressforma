// Orders: running / done lists with name-phone search, and one order's products (note, photos, own work steps).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import WrittenNotes from "@/components/WrittenNotes";
import SectionBackupButton from '@/components/account/SectionBackupButton';
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Trash2, Loader2, Check, FileText, Search, X, Pencil } from "lucide-react";
import { loadQuotation, type SavedQuotation } from "@/lib/quotation/storage";
import { quotationTotals, lineAmount } from "@/lib/quotation";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/hooks/useAuth";
import { GuestStartCard } from "@/components/auth/GuestDialogs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { PhotoBox } from "@/components/orders/Photos";
import { ListRow, ListTable, ListToolbar, type Badge } from "@/components/ListTable";
import { LinksIn } from "@/components/Linkify";
import {
  listOrders, getOrder, createOrder, updateOrder, deleteOrder, removeOrderImage,
  loadStepPresets, saveStepPresets, newItem,
  type ShopOrder, type OrderItem,
} from "@/lib/orders/store";

const fmtDate = (d?: string | null) => (d ? new Date(d + "T00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "");
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/* ============================ list ============================ */

function OrderList({ bn }: { bn: boolean }) {
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [sec, setSec] = useState<"run" | "done">("run");
  const [q, setQ] = useState("");
  const navigate = useNavigate();

  const refresh = useCallback(() => listOrders().then(setOrders).catch(() => {}), []);
  useEffect(() => {
    listOrders().then(setOrders).catch(() => toast.error(bn ? "অর্ডার আনা গেল না" : "Could not load orders")).finally(() => setLoading(false));
  }, [bn]);

  const today = todayStr();
  const soonEnd = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
  const state = (o: ShopOrder) => o.status === "done" ? "done" : o.due_date && o.due_date < today ? "late" : o.due_date && o.due_date <= soonEnd ? "soon" : "open";
  const match: Record<string, (o: ShopOrder) => boolean> = {
    all: () => true, fav: (o) => !!o.favorite, open: (o) => o.status !== "done",
    soon: (o) => state(o) === "soon", late: (o) => state(o) === "late", done: (o) => o.status === "done",
  };
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return orders.filter((o) => (sec === "done") === (o.status === "done")).filter(match[filter] ?? match.all)
      .filter((o) => !s || o.customer.toLowerCase().includes(s) || o.items.some((i) => i.name.toLowerCase().includes(s)) || (o.phones?.length ? o.phones : [o.phone]).some((p) => p.replace(/\D/g, "").includes(s.replace(/\D/g, "") || "\u0000")));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, filter, q, sec]);
  const inSec = orders.filter((o) => (sec === "done") === (o.status === "done"));
  const cnt = (k: string) => inSec.filter(match[k]).length;
  const runN = orders.filter((o) => o.status !== "done").length, doneN = orders.length - runN;

  const addNew = async () => {
    try { const o = await createOrder({ customer: "", steps: [], items: [newItem("")], confirmed_on: todayStr() } as Partial<ShopOrder>); navigate(`/orders/${o.id}`); }
    catch { toast.error(bn ? "বানানো গেল না" : "Could not create"); }
  };

  return (
    <div className="container max-w-6xl py-6 space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-display text-2xl font-bold">{bn ? "অর্ডারের খাতা" : "Orders"}</h1>
          <p className="text-sm text-muted-foreground">{bn ? "কোটেশন পাতার \"অর্ডারে পাঠান\" চাপলে অর্ডার নিজে থেকে এখানে আসে।" : "Tap \"Send to orders\" on a quotation to bring it here."}</p>
        </div>
        <div className="flex flex-wrap gap-2"><SectionBackupButton sections={["orders"]} label="অর্ডারের ব্যাকআপ" /><Button onClick={addNew}><Plus className="h-4 w-4 mr-1" />{bn ? "নতুন অর্ডার" : "New order"}</Button></div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {([["run", bn ? "চলমান অর্ডার" : "Running orders", runN], ["done", bn ? "শেষ হওয়া অর্ডার" : "Completed orders", doneN]] as const).map(([k, l, n]) => (
          <button data-ro-ok key={k} onClick={() => { setSec(k); setFilter("all"); }} className={cn("rounded-xl border-[3px] px-3 py-3 text-base font-bold transition", sec === k ? (k === "done" ? "border-success bg-success text-primary-foreground" : "border-primary bg-primary text-primary-foreground") : "border-border bg-card hover:border-primary/60")}>{l} ({n})</button>
        ))}
      </div>
      <ListToolbar q={q} setQ={setQ} placeholder={bn ? "কাস্টমার, ফোন বা কাজের নাম দিয়ে খুঁজুন" : "Search customer, phone or job"}
        filter={filter} setFilter={setFilter} options={[
          { value: "all", label: bn ? "সব" : "All", count: cnt("all") },
          { value: "fav", label: bn ? "★ ফেভারিট" : "★ Favorite", count: cnt("fav") },
          ...(sec === "run" ? [
            { value: "soon", label: bn ? "শীঘ্রই ডেলিভারি" : "Due soon", count: cnt("soon") },
            { value: "late", label: bn ? "দেরি" : "Late", count: cnt("late") },
          ] : []),
        ]} />
      {loading ? <Loader2 className="h-6 w-6 animate-spin mx-auto" /> : (() => {
        const heads = bn ? ["ক্রম", "কাস্টমার", "কাজ", "ডেলিভারি", "স্ট্যাটাস", "অ্যাকশন"] : ["#", "Customer", "Work", "Delivery", "Status", "Actions"];
        const main = shown;
        const doneBox: ShopOrder[] = [];
        const move = async (o: ShopOrder, dir: -1 | 1) => {
          const same = orders.filter((x) => (x.status === "done") === (o.status === "done"));
          const i = same.findIndex((x) => x.id === o.id);
          if (!same[i + dir]) return;
          [same[i], same[i + dir]] = [same[i + dir], same[i]];
          await Promise.all(same.map((x, k) => (x.sort_order === k + 1 ? null : updateOrder(x.id, { sort_order: k + 1 } as never))));
          refresh();
        };
        const row = (o: ShopOrder, i: number) => {
            const st = state(o);
            const badges: Badge[] = [
              st === "done" ? { text: bn ? "শেষ" : "Done", tone: "ok" } : st === "late" ? { text: bn ? "দেরি" : "Late", tone: "danger" } : st === "soon" ? { text: bn ? "শীঘ্রই ডেলিভারি" : "Due soon", tone: "warn" } : { text: bn ? "চলছে" : "Running", tone: "info" },
              ...o.items.filter((it) => it.steps.length).map((it) => ({ text: `${(it.name || "—").slice(0, 18)} ${it.steps.filter((x) => x.done).length}/${it.steps.length}`, tone: (it.steps.every((x) => x.done) ? "ok" : "muted") as Badge["tone"] })),
            ];
            return (
              <ListRow key={o.id} rank={i + 1} to={`/orders/${o.id}`} icon={<FileText className="h-5 w-5" />}
                title={o.customer || (bn ? "নাম নেই" : "No name")} sub={(o.phones?.length ? o.phones : [o.phone]).filter(Boolean).join(", ")}
                col1={<span className="line-clamp-2">{o.items.map((it) => it.name || "—").join(", ")}<span className="block text-xs text-muted-foreground">{o.items.length} {bn ? "প্রোডাক্ট" : "items"}</span></span>}
                col2={o.due_date ? <span className={cn(st === "late" && "font-semibold text-destructive")}>{fmtDate(o.due_date)}</span> : <span className="text-muted-foreground">—</span>}
                badges={badges} favorite={!!o.favorite}
                onFav={async () => { await updateOrder(o.id, { favorite: !o.favorite } as never); refresh(); }}
                onUp={q.trim() ? undefined : () => move(o, -1)}
                onDown={q.trim() ? undefined : () => move(o, 1)}
                onEdit={() => navigate(`/orders/${o.id}`)}
                extra={<button className="grid h-8 w-8 place-items-center rounded-md hover:bg-muted text-success" aria-label={o.status !== "done" ? "Mark done" : "Reopen"} title={o.status !== "done" ? (bn ? "শেষে পাঠান" : "Mark done") : (bn ? "আবার চালু" : "Reopen")} onClick={async () => {
                  if (o.status !== "done") { if (window.confirm(bn ? "শেষ ভাগে পাঠাবেন?" : "Move to Done?")) { await updateOrder(o.id, { status: "done" }); refresh(); } }
                  else { await updateOrder(o.id, { status: "running" }); refresh(); }
                }}>{o.status !== "done" ? <Check className="h-4 w-4" /> : "↩"}</button>}
                onDelete={async () => {
                  if (!window.confirm(bn ? "এই অর্ডার মুছে যাবে। নিশ্চিত?" : "Delete this order?")) return;
                  (o.items || []).forEach((it) => it.images.forEach(removeOrderImage));
                  await deleteOrder(o.id); refresh();
                }} />
            );
        };
        return (<>
          {main.length === 0 ? <p className="text-center text-muted-foreground py-10">{bn ? "কোনো অর্ডার নেই" : "No orders"}</p> : <ListTable heads={heads}>{main.map(row)}</ListTable>}
          {doneBox.length > 0 && (
            <section className="rounded-2xl border-[3px] border-success/60 bg-success/5 p-3 space-y-2">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-success"><Check className="h-5 w-5" />{bn ? "শেষ হওয়া অর্ডার" : "Completed orders"} ({doneBox.length})</h2>
              <ListTable heads={heads}>{doneBox.map(row)}</ListTable>
            </section>
          )}
        </>);
      })()}
    </div>
  );
}

/* ============================ detail ============================ */

function StepPicker({ bn, have, onAdd, onClose }: { bn: boolean; have: string[]; onAdd: (n: string) => void; onClose: () => void }) {
  const [list, setList] = useState(loadStepPresets);
  const [txt, setTxt] = useState("");
  const [edit, setEdit] = useState(false);
  const save = (l: string[]) => { setList(l); saveStepPresets(l); };
  const make = () => {
    const n = txt.trim(); if (!n) return;
    if (!list.includes(n)) save([...list, n]);
    onAdd(n); setTxt("");
  };
  return (
    <div className="rounded-lg border-2 border-primary/50 bg-muted/40 p-3 space-y-2">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{bn ? "যেটা লাগবে চাপুন" : "Tap to add"}</span>
        <span className="flex gap-3">
          <button className="text-primary underline" onClick={() => setEdit((v) => !v)}>{edit ? (bn ? "ঠিক আছে" : "Done") : (bn ? "তালিকা বদলান" : "Edit list")}</button>
          <button aria-label="close" onClick={onClose}><X className="h-4 w-4" /></button>
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {list.map((n) => (
          <span key={n} className={cn("inline-flex items-center rounded-full border-2 text-sm", have.includes(n) ? "border-primary/40 opacity-50" : "border-border bg-card")}>
            <button className="px-2.5 py-1" disabled={have.includes(n) || edit} onClick={() => onAdd(n)}>{n}</button>
            {edit && <button className="pr-2 text-destructive" aria-label="remove" onClick={() => save(list.filter((x) => x !== n))}>×</button>}
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <Input value={txt} onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => e.key === "Enter" && make()} placeholder={bn ? "নতুন ধাপ নিজে লিখুন" : "Type a new step"} />
        <Button variant="outline" onClick={make}><Plus className="h-4 w-4" /></Button>
      </div>
    </div>
  );
}

function QuickSteps({ bn, have, onAdd }: { bn: boolean; have: string[]; onAdd: (n: string) => void }) {
  const left = loadStepPresets().filter((n) => !have.includes(n));
  if (!left.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {left.map((n) => <button key={n} className="rounded-full border border-dashed border-primary/60 px-2.5 py-1 text-xs text-primary hover:bg-primary/10" onClick={() => onAdd(n)}>+ {n}</button>)}
    </div>
  );
}

const CARD_TONES = ["border-primary", "border-rough", "border-foreground/80"];
const NUM_TONES = ["bg-primary text-primary-foreground", "bg-rough text-rough-foreground", "bg-foreground text-background"];
function ItemCard({ item, idx = 0, bn, folder, onChange, onRemove }: { item: OrderItem; idx?: number; bn: boolean; folder: string; onChange: (p: Partial<OrderItem>) => void; onRemove: () => void }) {
  const [pick, setPick] = useState(false);
  const [note, setNote] = useState(item.note);
  const [focus, setFocus] = useState(false);
  const t = useRef<number>();
  const setNoteLater = (v: string) => {
    setNote(v);
    window.clearTimeout(t.current);
    t.current = window.setTimeout(() => onChange({ note: v }), 700);
  };
  return (
    <div className={`relative mt-6 rounded-xl border-[3px] border-l-[10px] bg-card p-4 pt-5 space-y-3 shadow-md ${CARD_TONES[idx % 3]}`} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}>
      <span className={`absolute -top-3.5 left-3 rounded-full px-3 py-0.5 text-sm font-bold ${NUM_TONES[idx % 3]}`}>{bn ? "প্রোডাক্ট" : "Product"} {idx + 1}</span>
      <div className="flex gap-2 items-center">
        <Input className="font-semibold text-base border-0 border-b-2 rounded-none px-0 focus-visible:ring-0" defaultValue={item.name}
          placeholder={bn ? "প্রোডাক্টের নাম" : "Product name"} onBlur={(e) => e.target.value !== item.name && onChange({ name: e.target.value })} />
        <button aria-label="delete" onClick={onRemove}><Trash2 className="h-4 w-4 text-muted-foreground" /></button>
      </div>

      <div className="space-y-2">
        <div className="text-sm text-muted-foreground">{bn ? "কাজের ধাপ" : "Work steps"}</div>
        <div className="flex flex-wrap gap-2">
          {item.steps.map((s, i) => (
            <span key={i} className={cn("inline-flex items-center rounded-full border-2 text-sm", s.done ? "border-primary bg-primary/10 text-primary" : "border-border")}>
              <button className={cn("px-3 py-1.5 inline-flex items-center gap-1", s.done && "line-through")}
                onClick={() => onChange({ steps: item.steps.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) })}>
                {s.done && <Check className="h-4 w-4 no-underline" />}{s.name}
              </button>
              <button className="pr-2 opacity-50" aria-label="remove" onClick={() => onChange({ steps: item.steps.filter((_, j) => j !== i) })}>×</button>
            </span>
          ))}
          {!pick && <button className="rounded-full border-2 border-dashed border-primary px-3 py-1.5 text-sm text-primary" onClick={() => setPick(true)}>+ {bn ? "ধাপ" : "Step"}</button>}
        </div>
        {pick && <StepPicker bn={bn} have={item.steps.map((s) => s.name)} onClose={() => setPick(false)}
          onAdd={(n) => onChange({ steps: [...item.steps, { name: n, done: false }] })} />}
      </div>

      <div className="space-y-1">
        <div className="text-sm text-muted-foreground">{bn ? "বিবরণ — যা খুশি লিখুন" : "Details — write anything"}</div>
        <Textarea rows={5} value={note} onChange={(e) => setNoteLater(e.target.value)} onBlur={() => { window.clearTimeout(t.current); if (note !== item.note) onChange({ note }); }}
          placeholder={bn ? "যেমন: কাগজ এসেছে, প্লেট করিমের কাছে, কাস্টমার রং বদলাতে বলেছে..." : "Anything about this product..."} />
        <LinksIn text={note} />
      </div>
      <PhotoBox images={item.images} folder={folder} bn={bn} pasteActive={focus} onChange={(images) => onChange({ images })} />
    </div>
  );
}

const tk = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");

function QuoteSummary({ qid, orderId, bn }: { qid: string; orderId: string; bn: boolean }) {
  const [sq, setSq] = useState<SavedQuotation | null | undefined>(undefined);
  useEffect(() => { loadQuotation(qid).then(setSq).catch(() => setSq(null)); }, [qid]);
  const edit = (
    <Button asChild className="w-full sm:w-auto"><Link to={`/quotation?id=${qid}&back=/orders/${orderId}`}><Pencil className="h-4 w-4 mr-1" />{bn ? "কোটেশন বদলান" : "Edit quotation"}</Link></Button>
  );
  if (sq === undefined) return <Loader2 className="h-5 w-5 animate-spin mx-auto" />;
  if (!sq) return <div className="rounded-xl border-2 p-4 text-sm text-muted-foreground">{bn ? "কোটেশন পাওয়া যায়নি" : "Quotation not found"}</div>;
  const q = sq.data;
  const t = quotationTotals(q);
  const paid = Math.max(0, Number(q.paidAmount) || 0);
  const due = t.grand - paid;
  const c = q.client ?? { name: "", company: "", phone: "", email: "", address: "" };
  const row = (label: string, v?: string) => v ? (
    <div className="flex gap-2 text-sm"><span className="w-20 shrink-0 text-muted-foreground">{label}</span><span className="font-medium break-words min-w-0">{v}</span></div>
  ) : null;
  return (
    <div className="rounded-xl border-2 border-primary/40 bg-card p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs text-muted-foreground">{bn ? "কাস্টমার ও কোটেশন" : "Customer & quotation"}</div>
          <div className="font-bold">{bn ? "কোটেশন নং" : "Quotation No"} {q.number}</div>
          <div className="text-xs text-muted-foreground">
            {q.date && `${bn ? "তারিখ" : "Date"}: ${fmtDate(q.date.slice(0, 10))}`}
            {q.deliveryDate && ` · ${bn ? "ডেলিভারি" : "Delivery"}: ${fmtDate(q.deliveryDate)}`}
          </div>
        </div>
        {edit}
      </div>
      <div className="space-y-1">
        {row(bn ? "নাম" : "Name", c.name)}
        {row(bn ? "কোম্পানি" : "Company", c.company)}
        {row(bn ? "ফোন" : "Phone", c.phone)}
        {row(bn ? "ইমেইল" : "Email", c.email)}
        {row(bn ? "ঠিকানা" : "Address", c.address)}
      </div>
      <div className="rounded-lg border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/60 text-xs text-muted-foreground">
            <tr><th className="text-left p-2">{bn ? "প্রোডাক্ট" : "Product"}</th><th className="text-right p-2">{bn ? "পরিমাণ" : "Qty"}</th><th className="text-right p-2">{bn ? "রেট" : "Rate"}</th><th className="text-right p-2">{bn ? "মোট" : "Total"}</th></tr>
          </thead>
          <tbody>
            {q.lines.map((l) => (
              <tr key={l.id} className="border-t">
                <td className="p-2 whitespace-pre-line">{l.description}{l.weight?.trim() ? <span className="block text-xs text-muted-foreground">ওজন: {l.weight}</span> : null}</td>
                <td className="p-2 text-right">{Number(l.qty || 0).toLocaleString("en-US")}</td>
                <td className="p-2 text-right">{tk(l.unitPrice || 0)}</td>
                <td className="p-2 text-right font-semibold">{tk(lineAmount(l))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="ml-auto max-w-xs space-y-1 text-sm">
        <div className="flex justify-between"><span>{bn ? "সাবটোটাল" : "Subtotal"}</span><span>{tk(t.subtotal)}</span></div>
        {t.vat > 0 && <div className="flex justify-between"><span>{bn ? "ভ্যাট" : "VAT"} ({q.vatPct}%)</span><span>{tk(t.vat)}</span></div>}
        <div className="flex justify-between font-bold text-base border-t pt-1"><span>{bn ? "মোট দাম" : "Grand total"}</span><span>{tk(t.grand)}</span></div>
        <div className="flex justify-between rounded-md bg-primary/10 px-2 py-1 font-semibold text-primary"><span>{bn ? "অগ্রিম পেয়েছি" : "Paid (advance)"}</span><span>{tk(paid)}</span></div>
        <div className={cn("flex justify-between rounded-md px-2 py-1.5 font-bold text-base", due > 0 ? "bg-destructive/10 text-destructive" : "bg-muted")}><span>{bn ? "বাকি" : "Due"}</span><span>{tk(due)}</span></div>
      </div>
    </div>
  );
}

function PhoneList({ bn, phones, onSave }: { bn: boolean; phones: string[]; onSave: (p: string[]) => void }) {
  const [list, setList] = useState<string[]>(phones.length ? phones : [""]);
  const commit = (l: string[]) => onSave(l.map((x) => x.trim()).filter(Boolean));
  return (
    <div className="space-y-1.5">
      {list.map((p, i) => (
        <div key={i} className="flex gap-1">
          <Input inputMode="tel" value={p} placeholder={bn ? "ফোন" : "Phone"} onChange={(e) => setList(list.map((x, j) => (j === i ? e.target.value : x)))} onBlur={() => commit(list)} />
          {list.length > 1 && <button aria-label="remove" className="px-2 text-muted-foreground" onClick={() => { const l = list.filter((_, j) => j !== i); setList(l); commit(l); }}><X className="h-4 w-4" /></button>}
        </div>
      ))}
      <button className="text-sm text-primary underline" onClick={() => setList([...list, ""])}>+ {bn ? "আরেকটা নম্বর" : "Another number"}</button>
    </div>
  );
}

function OrderDetail({ id, bn }: { id: string; bn: boolean }) {
  const [order, setOrder] = useState<ShopOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const ref = useRef<ShopOrder | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    getOrder(id).then((o) => { setOrder(o); ref.current = o; }).catch(() => toast.error(bn ? "আনা গেল না" : "Could not load")).finally(() => setLoading(false));
  }, [id, bn]);

  const patch = useCallback(async (p: Partial<ShopOrder>) => {
    if (!ref.current) return;
    const next = { ...ref.current, ...p };
    ref.current = next; setOrder(next);
    queue.current = queue.current.then(() => updateOrder(id, p)).catch(() => { toast.error(bn ? "সেভ হলো না" : "Could not save"); });
    await queue.current;
  }, [id, bn]);
  const setItem = (itemId: string, p: Partial<OrderItem>) => patch({ items: ref.current!.items.map((x) => (x.id === itemId ? { ...x, ...p } : x)) });

  if (loading) return <Loader2 className="h-6 w-6 animate-spin mx-auto my-10" />;
  if (!order) return <p className="text-center py-10">{bn ? "পাওয়া যায়নি" : "Not found"}</p>;
  const done = order.status === "done";

  return (
    <div className="container max-w-3xl py-6 space-y-4">
      <div className="flex gap-2 flex-wrap">
        <Button variant="outline" onClick={() => navigate("/orders")}><ArrowLeft className="h-4 w-4 mr-1" />{bn ? "সব অর্ডার" : "All orders"}</Button>
      </div>
      {order.quotation_id && <QuoteSummary qid={order.quotation_id} orderId={order.id} bn={bn} />}

      <div className={cn("rounded-xl border-2 p-4 bg-card space-y-2", done ? "border-primary" : "border-border")}>
        <div className="text-xs text-muted-foreground">{done ? (bn ? "শেষ হওয়া অর্ডার" : "Completed order") : (bn ? "অর্ডার" : "Order")}</div>
        <div className="grid sm:grid-cols-2 gap-2">
          <Input className="text-lg font-bold" defaultValue={order.customer} placeholder={bn ? "কাস্টমারের নাম" : "Customer name"} onBlur={(e) => patch({ customer: e.target.value })} />
          <PhoneList bn={bn} phones={order.phones ?? []} onSave={(phones) => patch({ phones, phone: phones[0] ?? "" })} />
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <label className="flex items-center gap-2 text-sm">
            <span className="shrink-0">{bn ? "অর্ডার নেওয়ার তারিখ:" : "Order date:"}</span>
            <Input type="date" className="w-auto" defaultValue={order.confirmed_on ?? ""} onChange={(e) => patch({ confirmed_on: e.target.value || null })} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <span className="shrink-0">{bn ? "ডেলিভারি:" : "Delivery:"}</span>
            <Input type="date" className="w-auto" defaultValue={order.due_date ?? ""} onChange={(e) => patch({ due_date: e.target.value || null })} />
          </label>
        </div>
        <div className="space-y-1">
          <div className="text-sm text-muted-foreground">{bn ? "অর্ডারের বিবরণ — কাস্টমার, কবে কত টাকা দিল, অন্যান্য তথ্য" : "Order details — customer, payments, anything else"}</div>
          <WrittenNotes bn={bn} value={order.note ?? ""} onChange={(note) => patch({ note })} title={bn ? "অর্ডারের নোট" : "Order notes"} />
        </div>
        <PhotoBox images={order.images ?? []} folder={order.id} bn={bn} onChange={(images) => patch({ images })} />
      </div>

      {order.items.map((it, i) => (
        <ItemCard key={it.id} idx={i} item={it} bn={bn} folder={order.id} onChange={(p) => setItem(it.id, p)}
          onRemove={() => { if (window.confirm(bn ? "এই প্রোডাক্ট মুছবেন?" : "Remove this product?")) { it.images.forEach(removeOrderImage); patch({ items: ref.current!.items.filter((x) => x.id !== it.id) }); } }} />
      ))}
      <Button variant="outline" className="w-full border-dashed border-2" onClick={() => patch({ items: [...ref.current!.items, newItem("")] })}>
        <Plus className="h-4 w-4 mr-1" />{bn ? "আরেকটা প্রোডাক্ট" : "Add product"}
      </Button>

      <div className="pt-10 space-y-2">
      <div className="grid grid-cols-2 gap-3">
        <Button size="lg" variant="outline" className="h-auto min-h-14 whitespace-normal px-3 py-3 text-base leading-snug border-2" onClick={async () => {
            (document.activeElement as HTMLElement | null)?.blur();
            await new Promise((r) => setTimeout(r, 50));
            await queue.current;
            toast.success(bn ? "সেভ হয়েছে" : "Saved");
          }}>{bn ? "সেভ করুন" : "Save"}</Button>
          <Button size="lg" variant={done ? "outline" : "destructive"} className="h-auto min-h-14 px-3 py-3 text-base whitespace-normal leading-snug text-center" onClick={() => { patch({ status: done ? "running" : "done" }); toast.success(done ? (bn ? "আবার চলমানে গেল" : "Back to running") : (bn ? "অর্ডার শেষ — \"শেষ\" ভাগে গেল" : "Order done")); }}>
          {done ? (bn ? "আবার চালু করুন" : "Reopen") : <><Check className="h-5 w-5 mr-1 shrink-0" /><span className="text-sm font-semibold leading-snug">{bn ? "এই অর্ডারের সব কাজ শেষ টিক দিলে শেষ হওয়া কাজের বক্সে যাবে" : "Tick when all work in this order is done — it moves to the Done box"}</span></>}
        </Button>
      </div>
      </div>
    </div>
  );
}

export default function Orders() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const { user, loading } = useAuth();
  const { orderId } = useParams();
  if (loading) return null;
  if (!loading && !user) {
    return <div className="container max-w-3xl py-8"><GuestStartCard titleBn="অর্ডারের খাতা" titleEn="Order Book" descBn="কাস্টমারের অর্ডার, ছবি ও কাজের ধাপ অনলাইনে জমা রাখতে এক ক্লিকে গেস্ট পরিচয় শুরু করুন বা সাইন ইন করুন।" descEn="Start a 1-click guest account or sign in to save customer orders, photos, and production steps." /></div>;
  }
  return orderId ? <OrderDetail id={orderId} bn={bn} /> : <OrderList bn={bn} />;
}
