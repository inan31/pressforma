import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, ClipboardPaste } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import GangSheet from "@/components/gang/GangSheet";
import { loadMachines, saveMachines, type Machine } from "@/lib/magazine/machines";
import { autoPlans, emptyAuto, newOrderItem, orderNeed, parseOrderText, type AutoState, type OrderItem } from "@/lib/gang/autoplan";
import { fmt, newItem, GANG_COLORS, type ItemRow } from "@/lib/gang/compute";

const KEY = "gang-auto-v1";
const tk = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");

export default function AutoGang() {
  const [s, setS] = useState<AutoState>(() => { try { return { ...emptyAuto(), ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return emptyAuto(); } });
  const [machines, setMachines] = useState<Machine[]>(loadMachines);
  const [fixed, setFixed] = useState("");
  const [pick, setPick] = useState(0);
  const [paste, setPaste] = useState<string | null>(null);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(s)); }, [s]);
  useEffect(() => { setPick(0); }, [s, fixed, machines]);

  const plans = useMemo(() => autoPlans(s, machines, fixed || undefined), [s, machines, fixed]);
  const plan = plans[pick];
  const single = plans.filter((p) => p.groups.length === 1 || new Set(p.groups.map((g) => g.machine.id)).size === 1)[0];

  const upd = (id: string, p: Partial<OrderItem>) => setS({ ...s, items: s.items.map((i) => (i.id === id ? { ...i, ...p } : i)) });
  const setM = (id: string, p: Partial<Machine>) => { const ms = machines.map((m) => (m.id === id ? { ...m, ...p } : m)); setMachines(ms); saveMachines(ms); };
  const rows: ItemRow[] = s.items.map((it) => ({ item: { ...newItem(), id: it.id, name: it.name }, w: 0, h: 0, need: 0, ups: 0, autoUps: true, get: 0, extra: 0, placed: 0 }));
  const idx = new Map(s.items.map((it, i) => [it.id, i]));

  return (
    <div className="space-y-5">
      {/* 1. Order */}
      <section className="rounded-xl border-2 border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="font-semibold">১. অর্ডার লিখুন</h2>
          <Button variant="outline" size="sm" onClick={() => setPaste("")}><ClipboardPaste className="h-4 w-4" /> লেখা পেস্ট করুন</Button>
        </div>
        {paste !== null && (
          <div className="mb-3 space-y-2">
            <textarea className="w-full min-h-40 rounded-md border border-input bg-background p-2 text-sm" placeholder={"1. Letterhead\nSize: A4\nQuantity: 10 Books\nPages: 1,000 Pages / Book"} value={paste} onChange={(e) => setPaste(e.target.value)} />
            <div className="flex gap-2">
              <Button size="sm" onClick={() => { const its = parseOrderText(paste); if (its.length) setS({ ...s, items: its }); setPaste(null); }}>তালিকায় বসান</Button>
              <Button size="sm" variant="ghost" onClick={() => setPaste(null)}>বাদ</Button>
            </div>
          </div>
        )}
        <div className="space-y-2">
          {s.items.map((it, i) => (
            <div key={it.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-2">
              <span className="h-4 w-4 rounded" style={{ background: GANG_COLORS[i % GANG_COLORS.length] }} />
              <Input className="w-44 h-9" placeholder="নাম" value={it.name} onChange={(e) => upd(it.id, { name: e.target.value })} />
              <Input className="w-24 h-9" placeholder="A4 / 5.5x8.5" value={it.size} onChange={(e) => upd(it.id, { size: e.target.value })} />
              <Input className="w-16 h-9" placeholder="বই" value={it.books} onChange={(e) => upd(it.id, { books: e.target.value })} />
              <span className="text-xs">×</span>
              <Input className="w-20 h-9" placeholder="পাতা/বই" value={it.pages} onChange={(e) => upd(it.id, { pages: e.target.value })} />
              <span className="text-xs text-muted-foreground">অথবা</span>
              <Input className="w-20 h-9" placeholder="মোট কপি" value={it.qty} disabled={!!it.books} onChange={(e) => upd(it.id, { qty: e.target.value })} />
              <Input className="w-14 h-9" placeholder="রং" value={it.colors} onChange={(e) => upd(it.id, { colors: e.target.value })} />
              <select className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={it.sides} onChange={(e) => upd(it.id, { sides: e.target.value as "1" | "2" })}>
                <option value="1">এক পাশ</option><option value="2">দুই পাশ</option>
              </select>
              <span className="text-sm font-semibold">= {orderNeed(it).toLocaleString("en-US")} পিস</span>
              <Button size="icon" variant="ghost" onClick={() => setS({ ...s, items: s.items.filter((x) => x.id !== it.id) })}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
        <Button className="mt-2" variant="outline" size="sm" onClick={() => setS({ ...s, items: [...s.items, newOrderItem()] })}><Plus className="h-4 w-4" /> কাজ যোগ</Button>
      </section>

      {/* 2. Paper & machines */}
      <section className="rounded-xl border-2 border-border bg-card p-4 space-y-3">
        <h2 className="font-semibold">২. কাগজ ও মেশিন</h2>
        <div className="flex flex-wrap gap-3 items-end text-sm">
          <label>কাগজ চওড়া<Input className="w-20 h-9" value={s.sheetW} onChange={(e) => setS({ ...s, sheetW: e.target.value })} /></label>
          <label>লম্বা<Input className="w-20 h-9" value={s.sheetH} onChange={(e) => setS({ ...s, sheetH: e.target.value })} /></label>
          <label>দাম / শিট<Input className="w-24 h-9" value={s.paperPrice} onChange={(e) => setS({ ...s, paperPrice: e.target.value })} /></label>
          <label>বাড়তি শিট<Input className="w-20 h-9" value={s.spare} onChange={(e) => setS({ ...s, spare: e.target.value })} /></label>
          <label>গ্রিপার<Input className="w-16 h-9" value={s.gripper} onChange={(e) => setS({ ...s, gripper: e.target.value })} /></label>
          <label>মেশিন<select className="block h-9 rounded-md border border-input bg-background px-2" value={fixed} onChange={(e) => setFixed(e.target.value)}>
            <option value="">নিজে বাছাই (সব তুলনা)</option>
            {machines.filter((m) => m.enabled).map((m) => <option key={m.id} value={m.id}>শুধু {m.name}</option>)}
          </select></label>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {machines.map((m) => (
            <div key={m.id} className="rounded-lg border border-border p-2 text-sm space-y-1">
              <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={m.enabled} onChange={(e) => setM(m.id, { enabled: e.target.checked })} /> {m.name} {m.w}×{m.h}</label>
              <div className="flex gap-2">
                <Input className="h-8" placeholder="প্লেট ৳" value={m.plateRate} onChange={(e) => setM(m.id, { plateRate: e.target.value })} />
                <Input className="h-8" placeholder="ছাপা ৳/১০০০" value={m.printRate} onChange={(e) => setM(m.id, { printRate: e.target.value })} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Result */}
      <section className="rounded-xl border-2 border-primary bg-card p-4 space-y-4">
        <h2 className="font-semibold">৩. সফটওয়্যারের সাজানো</h2>
        {!plans.length && <p className="text-destructive text-sm">সাজানো যাচ্ছে না — কাজের সাইজ, কপি আর কাগজের মাপ দিন। কোনো কাজ কোনো মেশিনেই না ধরলে মেশিন চালু করুন।</p>}
        {plans.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-3">
            {plans.map((p, i) => (
              <button key={i} onClick={() => setPick(i)} className={`rounded-lg border-2 p-2 text-left text-sm ${i === pick ? "border-primary bg-primary/10" : "border-border"}`}>
                <div className="font-semibold">{p.groups.length} দল — {p.label}</div>
                <div className="text-lg font-bold">{tk(p.total)}</div>
                <div className="text-xs text-muted-foreground">{i === 0 ? "সবচেয়ে সস্তা" : `সস্তার চেয়ে ${tk(p.total - plans[0].total)} বেশি`}</div>
              </button>
            ))}
          </div>
        )}
        {plan && single && plan !== single && single.total > plan.total && (
          <p className="text-sm font-semibold">এক মেশিনে সব করলে {tk(single.total - plan.total)} বেশি লাগত।</p>
        )}
        {plan?.groups.some((g) => g.rateMissing) && <p className="text-destructive text-sm">কিছু মেশিনের প্লেট/ছাপার রেট খালি — উপরে রেট দিন, নাহলে দাম ঠিক আসবে না।</p>}
        {plan?.groups.map((g, gi) => (
          <div key={gi} className="rounded-lg border-2 border-border p-3 grid gap-3 lg:grid-cols-[1fr_1.2fr]">
            <div className="space-y-2 text-sm">
              <div className="font-bold text-base">দল {gi + 1} — {g.machine.name} ({fmt(g.pieceW)}×{fmt(g.pieceH)})</div>
              <table className="w-full">
                <tbody>
                  {g.jobs.map((j) => (
                    <tr key={j.id} className="border-b border-border">
                      <td className="py-1"><span className="inline-block h-3 w-3 rounded mr-1" style={{ background: GANG_COLORS[(idx.get(j.id) ?? 0) % GANG_COLORS.length] }} />{j.name}</td>
                      <td>{g.ups[j.id]} ঘর</td>
                      <td>দরকার {j.need.toLocaleString("en-US")}</td>
                      <td>পাবেন {(g.ups[j.id] * g.runs).toLocaleString("en-US")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <ul className="space-y-0.5">
                <li>• মেশিনে ছাপা: {g.runs.toLocaleString("en-US")} বার ({g.colors} রং{g.sides === 2 ? ", দুই পাশ" : ""})</li>
                <li>• কাগজ: {g.fullSheets.toLocaleString("en-US")} ফুল শিট{g.parts > 1 ? ` (প্রতি শিট ${g.parts} ভাগ)` : ""} = {tk(g.paper)}</li>
                <li>• প্লেট: {g.plates} টা = {tk(g.plate)}</li>
                <li>• ছাপা: {tk(g.printing)}</li>
                <li className="font-bold">• এই দলের মোট: {tk(g.total)}</li>
              </ul>
            </div>
            <GangSheet sheetW={g.pieceW} sheetH={g.pieceH} gripper={Number(s.gripper) || 0} area={{ x: 0, y: Number(s.gripper) || 0, w: g.layout.areaW, h: g.layout.areaH }} layout={g.layout} rows={rows} />
          </div>
        ))}
        {plan && <div className="text-xl font-bold">সব মিলিয়ে মোট: {tk(plan.total)}</div>}
      </section>
    </div>
  );
}
