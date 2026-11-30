import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowUp, Check, Circle, Clock, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { addTask, deleteTask, editTask, reorderTasks, listTasks, matches, taskState, KEEP_DONE_DAYS, type QuickFilter, type QuickTask } from "@/lib/quickTasks";
import { cn } from "@/lib/utils";
import Linkify from "@/components/Linkify";
import { useAuth } from "@/hooks/useAuth";
import { GuestStartCard } from "@/components/auth/GuestDialogs";

const pad = (n: number) => String(n).padStart(2, "0");
const toLocal = (iso: string | null) => { if (!iso) return ""; const d = new Date(iso); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const show = (iso: string) => { const d = new Date(iso); let h = d.getHours(); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} · ${h}:${pad(d.getMinutes())} ${ap}`; };
const FILTERS: { v: QuickFilter; t: string }[] = [{ v: "all", t: "সব" }, { v: "running", t: "চলমান কাজ" }, { v: "soon", t: "সময় বেশি নেই" }, { v: "late", t: "সময় শেষ" }];

export default function QuickTasks() {
  const { user, loading: authLoading } = useAuth();
  const [tasks, setTasks] = useState<QuickTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"open" | "done">("open");
  const [filter, setFilter] = useState<QuickFilter>("all");
  const [form, setForm] = useState<{ id?: string; title: string; details: string; due: string } | null>(null);
  const [now, setNow] = useState(Date.now());
  const refresh = useCallback(() => {
    if (!user) { setLoading(false); return; }
    return listTasks().then(setTasks).catch(() => toast.error("কাজ আনা গেল না")).finally(() => setLoading(false));
  }, [user]);
  useEffect(() => { void refresh(); const t = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(t); }, [refresh]);
  if (!authLoading && !user) {
    return <div className="container max-w-3xl py-8"><GuestStartCard titleBn="কুইক কাজ" titleEn="Quick Tasks" descBn="দোকানের জরুরি ছোট কাজ ও সময়সীমা সেভ করতে এক ক্লিকে গেস্ট হিসেবে শুরু করুন বা সাইন ইন করুন।" descEn="Start a 1-click guest account or sign in to save urgent tasks and deadlines." /></div>;
  }

  const open = useMemo(() => tasks.filter((t) => !t.done_at).sort((a, b) => ((a.sort_order || 0) - (b.sort_order || 0)) || (a.due_at ? +new Date(a.due_at) : Infinity) - (b.due_at ? +new Date(b.due_at) : Infinity)), [tasks]);
  const done = useMemo(() => tasks.filter((t) => t.done_at).sort((a, b) => +new Date(b.done_at!) - +new Date(a.done_at!)), [tasks]);
  const shown = tab === "open" ? open.filter((t) => matches(t, filter, now)) : done;
  const count = (f: QuickFilter) => open.filter((t) => matches(t, f, now)).length;

  const removeTask = async (t: QuickTask) => {
    if (!window.confirm(`"${t.title}" কাজটি একেবারে মুছে ফেলবেন? আর ফেরত আনা যাবে না।`)) return;
    setTasks((l) => l.filter((x) => x.id !== t.id));
    try { await deleteTask(t.id); toast.success("মুছে ফেলা হয়েছে"); } catch { toast.error("মোছা গেল না"); void refresh(); }
  };
  const toggle = async (t: QuickTask) => {
    const done_at = t.done_at ? null : new Date().toISOString();
    setTasks((l) => l.map((x) => (x.id === t.id ? { ...x, done_at } : x)));
    try { await editTask(t.id, { done_at }); if (done_at) toast.success("শেষ হওয়া কাজে গেল"); } catch { toast.error("সেভ হয়নি"); void refresh(); }
  };
  const move = async (t: QuickTask, dir: -1 | 1) => {
    const ids = open.map((x) => x.id); const i = ids.indexOf(t.id); const j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    setTasks((l) => l.map((x) => { const k = ids.indexOf(x.id); return k >= 0 ? { ...x, sort_order: k + 1 } : x; }));
    try { await reorderTasks(ids); } catch { toast.error("সেভ হয়নি"); void refresh(); }
  };
  const save = async () => {
    if (!form || !form.title.trim()) return toast.error("কাজের নাম লিখুন");
    const row = { title: form.title.trim(), details: form.details.trim(), due_at: form.due ? new Date(form.due).toISOString() : null };
    try { form.id ? await editTask(form.id, row) : await addTask(row); setForm(null); await refresh(); } catch { toast.error("সেভ হয়নি"); }
  };

  return <div className="container max-w-3xl py-6 pb-40 font-bn">
    <div className="mb-4 flex items-center gap-3">
      <Button size="icon" variant="outline" asChild><Link to="/books" aria-label="Back"><ArrowLeft className="h-4 w-4" /></Link></Button>
      <div className="min-w-0 flex-1"><h1 className="font-display text-xl font-bold">কুইক কাজ</h1><p className="text-xs text-muted-foreground">ছোট ছোট কাজ মনে রাখুন, গোল ঘরে চাপলে শেষ</p></div>
      <Button className="hidden md:inline-flex" size="lg" onClick={() => { setTab("open"); setForm({ title: "", details: "", due: "" }); }}><Plus className="h-5 w-5" />নতুন কুইক কাজ</Button>
    </div>
    <div className="mb-3 grid grid-cols-2 gap-2">
      {(["open", "done"] as const).map((k) => <button key={k} data-ro-ok onClick={() => setTab(k)} className={cn("rounded-xl border-2 px-3 py-3 text-sm font-bold", tab === k ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card")}>{k === "open" ? `চলমান কুইক কাজ (${open.length})` : `শেষ হওয়া কুইক কাজ (${done.length})`}</button>)}
    </div>
    {tab === "open" ? <select data-ro-ok value={filter} onChange={(e) => setFilter(e.target.value as QuickFilter)} className="mb-3 h-11 w-full rounded-lg border-2 border-input bg-background px-3 text-sm">
      {FILTERS.map((f) => <option key={f.v} value={f.v}>{f.t} ({count(f.v)})</option>)}
    </select> : <p className="mb-3 rounded-lg border-2 border-destructive/40 bg-destructive/5 p-2 text-xs font-semibold text-destructive">শেষ হওয়া কাজ {KEEP_DONE_DAYS} দিন পর নিজে নিজে মুছে যাবে।</p>}

    {loading ? <Loader2 className="mx-auto my-16 h-6 w-6 animate-spin" /> : shown.length === 0 ? <p className="py-14 text-center text-sm text-muted-foreground">{tab === "open" ? "কোনো কাজ নেই — \"নতুন কুইক কাজ\" বা + চেপে যোগ করুন" : "এখনো কোনো কাজ শেষ হয়নি"}</p> :
      <div className="divide-y divide-border overflow-hidden rounded-xl border-2 border-border bg-card">
        {shown.map((t) => { const s = taskState(t, now); return <div key={t.id} className="flex items-start gap-3 p-3">
          <button onClick={() => void toggle(t)} aria-label={t.done_at ? "আবার চালু" : "শেষ"} className={cn("mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border-2", t.done_at ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground text-transparent hover:text-muted-foreground")}>{t.done_at ? <Check className="h-4 w-4" /> : <Circle className="h-3 w-3" />}</button>
          <div className="min-w-0 flex-1">
            <p className={cn("break-words font-semibold", t.done_at && "text-muted-foreground line-through")}>{t.title}</p>
            {t.details && <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground"><Linkify text={t.details} /></p>}
            {t.due_at && <p className={cn("mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold", s === "late" ? "bg-destructive/10 text-destructive" : s === "soon" ? "bg-warning/15 text-warning" : "bg-muted text-muted-foreground")}><Clock className="h-3 w-3" />{show(t.due_at)}{s === "late" ? " · সময় শেষ" : s === "soon" ? " · সময় বেশি নেই" : ""}</p>}
          </div>
          {!t.done_at && filter === "all" && <div className="flex flex-col"><button className="grid h-7 w-8 place-items-center rounded-md hover:bg-muted disabled:opacity-30" aria-label="ওপরে নিন" disabled={open[0]?.id === t.id} onClick={() => void move(t, -1)}><ArrowUp className="h-4 w-4" /></button><button className="grid h-7 w-8 place-items-center rounded-md hover:bg-muted disabled:opacity-30" aria-label="নিচে নিন" disabled={open[open.length - 1]?.id === t.id} onClick={() => void move(t, 1)}><ArrowDown className="h-4 w-4" /></button></div>}
          {!t.done_at && <button className="grid h-8 w-8 place-items-center rounded-md hover:bg-muted" aria-label="Edit" onClick={() => setForm({ id: t.id, title: t.title, details: t.details, due: toLocal(t.due_at) })}><Pencil className="h-4 w-4" /></button>}
          <button className="grid h-8 w-8 place-items-center rounded-md text-destructive hover:bg-destructive/10" aria-label="মুছুন" onClick={() => void removeTask(t)}><Trash2 className="h-4 w-4" /></button>
        </div>; })}
      </div>}

    {tab === "open" && !form && <button onClick={() => setForm({ title: "", details: "", due: "" })} aria-label="নতুন কাজ" className="fixed bottom-24 right-5 z-30 grid h-14 w-14 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg md:hidden"><Plus className="h-7 w-7" /></button>}
    {form && <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 p-0 sm:items-center sm:p-4" onClick={() => setForm(null)}>
      <div className="w-full max-w-lg space-y-3 rounded-t-2xl bg-background p-4 sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between"><h2 className="font-bold">{form.id ? "কাজ বদলান" : "নতুন কুইক কাজ"}</h2><button onClick={() => setForm(null)} aria-label="Close"><X className="h-5 w-5" /></button></div>
        <Input data-no-tx autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="যেমন: জসিম ভাইয়ের সাথে কথা" />
        <Textarea data-no-tx rows={3} value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} placeholder="বিবরণ (যেমন: প্লেটের টাকা বাকি)" />
        <DuePicker value={form.due} onChange={(due) => setForm({ ...form, due })} />
        <Button className="w-full" onClick={() => void save()}>সেভ</Button>
      </div>
    </div>}
  </div>;
}

// Separate date + time boxes with clear buttons, so nobody has to tap outside to close a picker.
function DuePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [date, time] = value ? value.split("T") : ["", ""];
  const day = (add: number) => { const d = new Date(); d.setDate(d.getDate() + add); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const set = (d: string, t: string) => onChange(d ? `${d}T${t || "10:00"}` : "");
  const done = () => { (document.activeElement as HTMLElement | null)?.blur(); if (value) toast.success("সময় ঠিক হয়েছে"); };
  return <div className="space-y-2 rounded-lg border-2 border-border p-2">
    <div className="flex items-center justify-between gap-2">
      <span className="text-sm font-semibold">সময়</span>
      {value && <button type="button" className="text-xs font-semibold text-destructive underline" onClick={() => onChange("")}>সময় মুছুন</button>}
    </div>
    <div className="grid grid-cols-2 gap-2">
      <Input type="date" aria-label="তারিখ" value={date} onChange={(e) => set(e.target.value, time)} />
      <Input type="time" aria-label="ঘণ্টা-মিনিট" value={time} onChange={(e) => set(date || day(0), e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") done(); }} />
    </div>
  </div>;
}
