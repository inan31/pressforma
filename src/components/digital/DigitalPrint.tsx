import { useEffect, useMemo, useState, useRef } from "react";
import UnitToggle from "@/components/UnitToggle";
import UnitInput from "@/components/UnitInput";
import { useUnit } from "@/lib/useUnit";
import { formatInWithUnit, UNIT_LABEL } from "@/lib/units";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, FileText, Copy, RotateCcw, AlertTriangle, Save, Download } from "lucide-react";
import { saveDigital } from "@/lib/digital/saves";
import { digitalSaveNamed } from "@/lib/digital/saveRules";
import { buildDigitalPDF } from "@/lib/digital/pdf";
import RollDrawing from "@/components/digital/RollDrawing";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StepBox } from "@/components/press/StepUI";
import { computeDigital, lenText, parseLength, parseNum, rollSqft, type DigitalItem, type DigitalWaste } from "@/lib/digital/compute";
import { loadMedia, loadWaste } from "@/lib/digital/media";
import { stashJobBridge } from "@/lib/quotation/fromJob";
import { taka } from "@/lib/press/engine";

const DRAFT = "digital-draft-v1";
type Extra = { id: string; label: string; amount: string };
type Draft = {
  jobName: string; customer: string; mediaId: string;
  widthFt: string; lengthFt: string; buyRate: string; sellRate: string;
  items: DigitalItem[]; extras: Extra[]; waste: DigitalWaste; status?: "draft" | "final"; savedId?: string | null;
};
const nid = () => Math.random().toString(36).slice(2, 10);
const blankItem = (unit: "in" | "ft" = "ft"): DigitalItem => ({ id: nid(), name: "", w: "", h: "", unit, qty: "1" });

function fresh(): Draft {
  const m = loadMedia()[0];
  return {
    jobName: "", customer: "", mediaId: m?.id ?? "",
    widthFt: String(m?.widthFt ?? 3.25), lengthFt: String(m?.lengthFt ?? 164),
    buyRate: m?.buyRate ? String(m.buyRate) : "", sellRate: m?.sellRate ? String(m.sellRate) : "",
    items: [blankItem()], extras: [], waste: loadWaste(),
  };
}
function loadDraft(): Draft {
  try { const d = JSON.parse(localStorage.getItem(DRAFT) || "null"); if (d && Array.isArray(d.items)) return { ...fresh(), ...d }; } catch { /* ignore */ }
  return fresh();
}

type DU = "ft" | "in" | "cm";
const DU_F: Record<DU, number> = { ft: 12, in: 1, cm: 1 / 2.54 };
const DU_LABEL: Record<DU, string> = { ft: "ফুট", in: "ইঞ্চি", cm: "সেমি" };
const r3 = (n: number) => String(Math.round(n * 1000) / 1000);
const fmtDU = (inch: number, u: DU) => `${r3(inch / DU_F[u])} ${u}`;
function LenInput({ du, inches, onChange }: { du: DU; inches: number | null; onChange: (inch: number | null) => void }) {
  const shown = inches === null ? "" : r3(inches / DU_F[du]);
  const [txt, setTxt] = useState(shown);
  const last = useRef(shown);
  if (last.current !== shown && parseFloat(txt) !== parseFloat(shown)) { last.current = shown; setTxt(shown); }
  return <Input inputMode="decimal" value={txt} className="mt-1 h-11 text-base" onChange={(e) => {
    const v = e.target.value.replace(/[^\d.]/g, ""); setTxt(v); last.current = v;
    onChange(v === "" || isNaN(parseFloat(v)) ? null : parseFloat(v) * DU_F[du]);
  }} />;
}

export default function DigitalPrint({ onDraft, onOpenSaved, onReset }: { onDraft?: () => void; onOpenSaved?: (data: unknown, id: string) => void; onReset?: () => void }) {
  const [du, setDu] = useState<DU>("ft");
  const openingSaved = useRef(false);
  const draftCallback = useRef(onDraft); draftCallback.current = onDraft;
  const navigate = useNavigate();
  const [d, setD] = useState<Draft>(loadDraft);
  const [media, setMedia] = useState(loadMedia);
  const [showWaste, setShowWaste] = useState(false);
  const [busy, setBusy] = useState(false);
  // opened from the "সেভ করা কাজ" page
  useEffect(() => {
    const raw = sessionStorage.getItem("pf-open-digital");
    if (!raw) return;
    sessionStorage.removeItem("pf-open-digital");
    try { const o = JSON.parse(raw) as { id: string; data: Draft }; if (onOpenSaved) { openingSaved.current = true; onOpenSaved(o.data, o.id); } else setD({ ...fresh(), ...o.data, savedId: o.id }); toast.success("হিসাব খোলা হয়েছে"); } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (openingSaved.current) return; localStorage.setItem(DRAFT, JSON.stringify(d)); draftCallback.current?.(); }, [d]);
  useEffect(() => { const on = () => setMedia(loadMedia()); window.addEventListener("pf-digital-media", on); return () => window.removeEventListener("pf-digital-media", on); }, []);
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const setItem = (id: string, p: Partial<DigitalItem>) => set({ items: d.items.map((i) => (i.id === id ? { ...i, ...p } : i)) });
  const pickMedia = (id: string) => {
    const m = media.find((x) => x.id === id);
    if (!m) return set({ mediaId: "" });
    set({ mediaId: id, widthFt: String(m.widthFt), lengthFt: String(m.lengthFt), buyRate: m.buyRate ? String(m.buyRate) : d.buyRate, sellRate: m.sellRate ? String(m.sellRate) : d.sellRate });
  };

  const roll = { widthFt: parseNum(d.widthFt), lengthFt: parseNum(d.lengthFt) || 164, buyRate: parseNum(d.buyRate) };
  const sellRate = parseNum(d.sellRate);
  const r = useMemo(() => computeDigital(d.items, roll, sellRate, d.waste), [d.items, roll.widthFt, roll.lengthFt, roll.buyRate, sellRate, d.waste]); // eslint-disable-line react-hooks/exhaustive-deps
  const extrasTotal = d.extras.reduce((s, e) => s + parseNum(e.amount), 0);
  const grand = Math.round((r.sell + extrasTotal) * 100) / 100;
  const mediaName = media.find((m) => m.id === d.mediaId)?.name || `${roll.widthFt} ফুট মিডিয়া`;

  // Compare every roll width of the same media family (name without the width part).
  const family = mediaName.replace(/\s*[\d.]+\s*ফুট\s*$/, "").trim();
  const compare = useMemo(() => {
    const widths = Array.from(new Set(media.filter((m) => m.name.replace(/\s*[\d.]+\s*ফুট\s*$/, "").trim() === family).map((m) => m.widthFt).concat(roll.widthFt))).filter((w) => w > 0).sort((a, b) => a - b);
    return widths.map((w) => ({ w, res: computeDigital(d.items, { ...roll, widthFt: w }, sellRate, d.waste) }));
  }, [media, family, d.items, roll.widthFt, roll.lengthFt, roll.buyRate, sellRate, d.waste]); // eslint-disable-line react-hooks/exhaustive-deps
  const fitting = compare.filter((c) => c.res.items.length && c.res.items.every((i) => i.fits));
  // Joint-free rolls are preferred; joined layouts only win when nothing else fits.
  const okCompare = fitting.some((c) => !c.res.joints) ? fitting.filter((c) => !c.res.joints) : fitting;
  const bestW = okCompare.length ? okCompare.reduce((a, b) => (b.res.mediaSqft < a.res.mediaSqft ? b : a)).w : 0;

  const summaryText = () => {
    const lines = [
      d.jobName ? `কাজ: ${d.jobName}` : "", d.customer ? `কাস্টমার: ${d.customer}` : "",
      `মিডিয়া: ${mediaName}`,
      ...r.items.map((i, k) => `${k + 1}. ${i.name || "কাজ"} ${lenText(i.wIn, true)} × ${lenText(i.hIn, true)} × ${i.qty} = ${i.sqft} sq ft${sellRate ? ` = ${taka(i.sell)}` : ""}`),
      ...d.extras.filter((e) => parseNum(e.amount)).map((e) => `${e.label || "অন্যান্য"}: ${taka(parseNum(e.amount))}`),
      `মোট: ${r.totalSqft} sq ft · ${taka(grand)}`,
    ];
    return lines.filter(Boolean).join("\n");
  };

  const toQuotation = () => {
    if (!r.items.length) return toast.error("আগে কাজের মাপ ও সংখ্যা লিখুন");
    if (r.needsJoin) return toast.error("কাজ রোলের চেয়ে লম্বা — আগে জোড়া লাগানোর অনুমতি দিন বা মাপ বদলান");
    const lines = [
      ...r.items.map((i) => ({ id: nid(), description: `${i.name || "ডিজিটাল প্রিন্ট"} — ${mediaName} — ${lenText(i.wIn, true)} × ${lenText(i.hIn, true)} (${i.sqftEach} sq ft)`, qty: i.qty, unitPrice: Math.round(i.sqftEach * sellRate * 100) / 100, total: i.sell })),
      ...d.extras.filter((e) => parseNum(e.amount)).map((e) => ({ id: nid(), description: e.label || "অন্যান্য", qty: 1, unitPrice: parseNum(e.amount) })),
    ];
    stashJobBridge({ source: "job", jobName: d.jobName.trim(), paperLabel: "", variantLabel: "", lines, customer: d.customer ? { name: d.customer } : undefined });
    navigate("/quotation?from=job");
  };

  const save = async (status: "draft" | "final") => {
    if (!digitalSaveNamed(d.jobName, d.customer)) return toast.error("কাজের নাম বা কাস্টমারের নাম লিখুন");
    if (!r.items.length) return toast.error("আগে কাজের মাপ ও সংখ্যা লিখুন");
    setBusy(true);
    try {
      const id = await saveDigital(d.savedId ?? null, d.jobName.trim(), d.customer.trim(), { ...d, status, savedId: undefined }, grand);
      set({ savedId: id, status }); toast.success("হিসাব সেভ হয়েছে"); 
    } catch { toast.error("সেভ হয়নি — ইন্টারনেট বা সদস্যপদ দেখুন"); } finally { setBusy(false); }
  };
  const pdf = async () => {
    if (!r.items.length) return toast.error("আগে কাজের মাপ ও সংখ্যা লিখুন");
    if (r.needsJoin) return toast.error("কাজ রোলের চেয়ে লম্বা — আগে জোড়া লাগানোর অনুমতি দিন বা মাপ বদলান");
    if (!digitalSaveNamed(d.jobName, d.customer)) return toast.error("কাজের নাম বা কাস্টমারের নাম লিখুন");
    setBusy(true);
    try {
    const doc = await buildDigitalPDF({ jobName: d.jobName, customer: d.customer, mediaName, widthFt: roll.widthFt, sellRate, r,
      extras: d.extras.filter((e) => parseNum(e.amount)).map((e) => ({ label: e.label, amount: parseNum(e.amount) })), grand, showCost: false, mediaCost: r.mediaCost });
    const id = await saveDigital(d.savedId ?? null, d.jobName.trim(), d.customer.trim(), { ...d, status: "final", savedId: undefined }, grand);
    set({ savedId: id, status: "final" });
    doc.save(`Digital-${(d.jobName || d.customer || "quote").replace(/[^\w\u0980-\u09FF-]+/g, "_")}-${new Date().toISOString().slice(0, 10)}.pdf`);
    toast.success("PDF ডাউনলোড — হিসাব সেভ হয়েছে");
    } catch { toast.error("PDF বা সেভ হয়নি — ইন্টারনেট ও সদস্যপদ দেখুন"); }
    finally { setBusy(false); }
  };

  return (
    <div className="container space-y-6 py-6 font-bn">
      <div className="flex flex-wrap items-start justify-between gap-3"><div>
        <h1 className="font-display text-2xl font-bold">ডিজিটাল প্রিন্ট — ব্যানার / স্টিকার</h1>
        <p className="text-sm text-muted-foreground">স্কয়ার ফিট হিসাব</p>
      </div><Button variant="outline" size="sm" onClick={() => { if (confirm("এই অর্ডারের সব লেখা মুছে নতুন করে শুরু করবেন?")) setD(fresh()); }}><RotateCcw className="h-4 w-4" /> রিসেট</Button></div>
      <div role="group" aria-label="মাপের একক" className="inline-flex gap-1 rounded-lg border-2 border-primary/30 bg-card p-1">
        {(["ft", "in", "cm"] as DU[]).map((u) => (
          <button key={u} type="button" onClick={() => setDu(u)} aria-pressed={du === u}
            className={`rounded-md px-4 py-1.5 text-sm font-bold uppercase ${du === u ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}>{u === "ft" ? "Foot" : u === "in" ? "Inch" : "CM"}</button>
        ))}
      </div>
      <StepBox n={1} title="কাস্টমারের জন্য — কাজের নাম ও কাস্টমার">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input value={d.jobName} onChange={(e) => set({ jobName: e.target.value })} placeholder="কাজের নাম (যেমন দোকানের ব্যানার)" className="h-11" />
          <Input value={d.customer} onChange={(e) => set({ customer: e.target.value })} placeholder="কাস্টমারের নাম" className="h-11" />
        </div>
      </StepBox>

      <StepBox n={2} title="মিডিয়া ও রেট">
        <div className="space-y-3">
          <select value={d.mediaId} onChange={(e) => pickMedia(e.target.value)} aria-label="মিডিয়া বাছুন"
            className="h-11 w-full rounded-md border-2 border-input bg-background px-3 text-base">
            <option value="">নিজের মাপ / দাম</option>
            {media.map((m) => <option key={m.id} value={m.id}>{m.name}{m.name.includes(String(m.widthFt)) ? "" : ` · ${m.widthFt} ফুট`}{m.buyRate ? ` · ৳${m.buyRate}/sq ft` : ""}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label className="text-xs font-semibold text-muted-foreground">রোলের চওড়া (ফুট)<Input inputMode="decimal" value={d.widthFt} onChange={(e) => set({ widthFt: e.target.value, mediaId: "" })} className="mt-1 h-11 text-base" /></label>
            <label className="text-xs font-semibold text-muted-foreground">রোলের লম্বা (ফুট)<Input inputMode="decimal" value={d.lengthFt} onChange={(e) => set({ lengthFt: e.target.value })} className="mt-1 h-11 text-base" /></label>
            <label className="text-xs font-semibold text-muted-foreground">মিডিয়া কেনা ৳ / sq ft<Input inputMode="decimal" value={d.buyRate} onChange={(e) => set({ buyRate: e.target.value })} placeholder="যেমন 7.20" className="mt-1 h-11 text-base" /></label>
            <label className="text-xs font-bold text-primary">কাস্টমারের রেট ৳ / sq ft<Input inputMode="decimal" value={d.sellRate} onChange={(e) => set({ sellRate: e.target.value })} placeholder="যেমন 18" className="mt-1 h-11 border-primary text-base" /></label>
          </div>
          {!(roll.widthFt > 0) && <p className="text-sm font-semibold text-destructive">রোলের চওড়া লিখুন — তাহলে রোলে সাজানোর হিসাব আসবে</p>}
          {roll.widthFt > 0 && <p className="text-xs text-muted-foreground">পুরো রোল: {roll.widthFt} × {roll.lengthFt} = {rollSqft(roll)} sq ft{roll.buyRate ? ` · রোলের দাম প্রায় ${taka(Math.round(rollSqft(roll) * roll.buyRate))}` : ""}</p>}
          <button type="button" onClick={() => setShowWaste((v) => !v)} className="text-sm font-semibold text-primary hover:underline">
            {showWaste ? "নষ্টের হিসাব লুকান" : `নষ্টের হিসাব: শুরুতে ${d.waste.startFt} ফুট · কিনারা ${d.waste.sideIn}" · ফাঁক ${d.waste.gapIn}" · জোড়া ${d.waste.overlapIn}" (বদলাতে চাপুন)`}
          </button>
          {showWaste && (
            <div className="grid grid-cols-2 gap-2 rounded-xl border-2 border-foreground/15 p-3 sm:grid-cols-4">
              {([["startFt", "শুরুতে নষ্ট (ফুট)"], ["sideIn", "দুই পাশে কিনারা (ইঞ্চি)"], ["gapIn", "দুই কাজের ফাঁক (ইঞ্চি)"], ["overlapIn", "জোড়ায় বাড়তি (ইঞ্চি)"]] as const).map(([k, l]) => (
                <label key={k} className="text-xs font-semibold text-muted-foreground">{l}
                  <Input inputMode="decimal" value={String(d.waste[k])} onChange={(e) => set({ waste: { ...d.waste, [k]: parseNum(e.target.value) } })} className="mt-1 h-10" />
                </label>
              ))}
            </div>
          )}
        </div>
      </StepBox>

      <StepBox n={3} title="কাজের তালিকা">
        <div className="space-y-3">
          {d.items.map((it, k) => {
            const p = r.items.find((x) => x.id === it.id);
            return (
              <div key={it.id} className="rounded-xl border-2 border-foreground/20 p-3">
                <div className="mb-2 flex items-center gap-2">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{k + 1}</span>
                  <Input value={it.name} onChange={(e) => setItem(it.id, { name: e.target.value })} placeholder="নাম (যেমন ব্যানার, লোগো স্টিকার)" className="h-10" />
                  <Button size="icon" variant="ghost" className="text-destructive" aria-label="মুছুন" disabled={d.items.length === 1} onClick={() => set({ items: d.items.filter((x) => x.id !== it.id) })}><Trash2 className="h-4 w-4" /></Button>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <label className="text-xs font-semibold text-muted-foreground">চওড়া ({DU_LABEL[du]})<LenInput du={du} inches={it.w === "" ? null : parseLength(it.w, it.unit)} onChange={(inch) => setItem(it.id, { w: inch === null ? "" : String(inch / (it.unit === "ft" ? 12 : 1)) })} /></label>
                  <label className="text-xs font-semibold text-muted-foreground">লম্বা ({DU_LABEL[du]})<LenInput du={du} inches={it.h === "" ? null : parseLength(it.h, it.unit)} onChange={(inch) => setItem(it.id, { h: inch === null ? "" : String(inch / (it.unit === "ft" ? 12 : 1)) })} /></label>
                  <label className="text-xs font-semibold text-muted-foreground">কয়টা<Input inputMode="numeric" value={it.qty} onChange={(e) => setItem(it.id, { qty: e.target.value })} className="mt-1 h-11 text-base" /></label>
                </div>
                {p && (
                  <div className="mt-2 space-y-1 rounded-lg bg-muted/50 p-2 text-sm">
                    <p><b>{fmtDU(p.wIn, du)} × {fmtDU(p.hIn, du)}</b> = {p.sqftEach} sq ft প্রতি পিস · × {p.qty} = <b>{p.sqft} sq ft</b>{sellRate ? <> · <b className="text-primary">{taka(p.sell)}</b></> : null}</p>
                    {p.needsJoin ? (
                      <div className="mt-1 space-y-2 rounded-lg border-2 border-destructive bg-destructive/10 p-3">
                        <p className="flex items-start gap-1 text-sm font-bold text-destructive"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />এক টুকরায় কাজ হবে না — রোলের চেয়ে লম্বা</p>
                        <p className="text-sm">রোল লম্বা {roll.lengthFt} ফুট, শুরুর নষ্ট বাদে এক টুকরায় সর্বোচ্চ {lenText(p.maxDownIn, true)} ছাপা যায়। এই কাজ {lenText(Math.max(p.wIn, p.hIn), true)} — তাই লে-আউট বন্ধ আছে।</p>
                        <p className="text-sm font-semibold">জোড়া লাগিয়ে দিতে চান? তাহলে প্রতি পিস লম্বায় {p.segs} ভাগে জোড়া হবে, প্রতি জোড়ায় {d.waste.overlapIn} ইঞ্চি মিডিয়া বেশি লাগবে।</p>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" onClick={() => setItem(it.id, { joinLong: true })}>হ্যাঁ, জোড়া লাগান</Button>
                          <Button size="sm" variant="outline" onClick={() => toast("ঠিক আছে — মাপ বা রোলের লম্বা বদলে নিন")}>না, মাপ বদলাব</Button>
                        </div>
                      </div>
                    ) : p.fits ? (
                      <p className="text-xs text-muted-foreground">
                        রোলে: পাশাপাশি {p.across} টা{p.turned ? " (ঘুরিয়ে)" : ""} · {p.rows} সারি · মিডিয়া লাগবে {lenText(p.lengthIn, true)}
                      </p>
                    ) : null}
                    {p.panels > 1 && (
                      <p className="flex items-center gap-1 text-xs font-semibold text-destructive"><AlertTriangle className="h-3.5 w-3.5" />রোলের চেয়ে চওড়া — প্রতি পিস {p.panels} টুকরায় জোড়া লাগবে (প্রতি জোড়ায় {d.waste.overlapIn}" বাড়তি)</p>
                    )}
                    {p.segs > 1 && !p.needsJoin && (
                      <p className="flex flex-wrap items-center gap-1 text-xs font-semibold text-destructive"><AlertTriangle className="h-3.5 w-3.5" />রোলের চেয়ে লম্বা — লম্বায় {p.segs} টুকরা জোড়া লাগবে (প্রতি জোড়ায় {d.waste.overlapIn}" বাড়তি)
                        <button type="button" className="ml-1 text-primary underline" onClick={() => setItem(it.id, { joinLong: false })}>জোড়া বাতিল</button>
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          <Button variant="outline" className="h-12 w-full border-2 border-dashed text-base font-bold" onClick={() => set({ items: [...d.items, blankItem(d.items[d.items.length - 1]?.unit ?? "ft")] })}><Plus className="h-5 w-5" /> আরেকটা কাজ যোগ করুন</Button>
        </div>
      </StepBox>

      <StepBox n={4} title="রোলে সাজানোর ছবি">{r.items.length ? <div className="space-y-4">
            <div>
              <p className="mb-2 text-sm font-bold">রোলে কাজগুলো কীভাবে বসবে (লে-আউট)</p>
              {r.needsJoin ? (
                <div className="space-y-2 rounded-xl border-[3px] border-destructive bg-destructive/10 p-4">
                  <p className="flex items-center gap-1 font-bold text-destructive"><AlertTriangle className="h-5 w-5" />লে-আউট বন্ধ — কিছু কাজ রোলের ({roll.lengthFt} ফুট) চেয়ে লম্বা, এক টুকরায় হবে না</p>
                  <p className="text-sm">জোড়া লাগিয়ে দিতে চান? না চাইলে কাজের মাপ বা রোলের লম্বা বদলে নিন।</p>
                  <Button size="sm" onClick={() => set({ items: d.items.map((i) => (r.items.some((x) => x.id === i.id && x.needsJoin) ? { ...i, joinLong: true } : i)) })}>হ্যাঁ, সবগুলো জোড়া লাগান</Button>
                </div>
              ) : <RollDrawing r={r} widthFt={roll.widthFt} waste={d.waste} rollFt={roll.lengthFt} />}
            </div>
            {compare.length > 1 && (
              <div>
                <p className="mb-2 text-sm font-bold">কোন চওড়ার রোলে ছাপলে কম নষ্ট? ({family})</p>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[480px] border-collapse text-sm">
                    <thead><tr className="border-b-2 border-foreground/20 text-left"><th className="p-2">রোল</th><th className="p-2">লম্বা লাগবে</th><th className="p-2">মিডিয়া</th><th className="p-2">নষ্ট</th><th className="p-2">খরচ</th></tr></thead>
                    <tbody>
                      {compare.map(({ w, res }) => (
                        <tr key={w} className={`border-b border-foreground/10 ${w === bestW ? "bg-primary/10 font-bold" : ""} ${w === roll.widthFt ? "outline outline-2 outline-primary/40" : ""}`}>
                          <td className="p-2">{w} ফুট{w === bestW ? " ★ কম নষ্ট" : ""}{res.joints ? " (জোড়া)" : ""}</td>
                          <td className="p-2">{res.usedLengthFt} ফুট</td>
                          <td className="p-2">{res.mediaSqft} sq ft</td>
                          <td className="p-2">{res.wastePct}%</td>
                          <td className="p-2">{roll.buyRate ? taka(res.mediaCost) : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

      </div> : <p className="text-sm text-muted-foreground">কাজের মাপ ও সংখ্যা লিখুন।</p>}</StepBox>

      <StepBox n={5} title="অন্যান্য খরচ" hint="আইলেট/রিং, স্ট্যান্ড, ল্যামিনেশন, কাটিং, ডিজাইন…">
        <div className="space-y-2">
          {d.extras.map((e, li) => (
            <div key={e.id} className="flex items-center gap-2 relative mt-3 rounded-lg border-2 border-l-[8px] p-2 pt-4" style={{ borderColor: `hsl(var(--${["piece", "combo", "work-blue", "rough", "accent", "home-icon-red"][li % 6]}))` }}>
              <span className="absolute -top-3 left-2 rounded-full px-2.5 py-0.5 text-xs font-bold shadow" style={{ background: `hsl(var(--${["piece", "combo", "work-blue", "rough", "accent", "home-icon-red"][li % 6]}))`, color: "hsl(var(--primary-foreground))" }}>খরচ {li + 1}</span>
              <Input value={e.label} onChange={(v) => set({ extras: d.extras.map((x) => (x.id === e.id ? { ...x, label: v.target.value } : x)) })} placeholder="নাম" className="h-10" />
              <Input inputMode="decimal" value={e.amount} onChange={(v) => set({ extras: d.extras.map((x) => (x.id === e.id ? { ...x, amount: v.target.value } : x)) })} placeholder="৳" className="h-10 w-32" />
              <Button size="icon" variant="ghost" className="text-destructive" aria-label="মুছুন" onClick={() => set({ extras: d.extras.filter((x) => x.id !== e.id) })}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          <Button variant="outline" onClick={() => set({ extras: [...d.extras, { id: nid(), label: "", amount: "" }] })}><Plus className="h-4 w-4" /> খরচ যোগ</Button>
        </div>
      </StepBox>

      <StepBox n={6} title="খরচ ও দাম" tone="price">
        {r.items.length ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border-[3px] border-primary bg-primary/10 p-4">
                <p className="text-sm font-bold">কাস্টমারের দাম</p>
                <p className="text-3xl font-bold text-primary">{taka(grand)}</p>
                <p className="text-sm">মোট {r.totalSqft} sq ft × ৳{sellRate || 0}{extrasTotal ? ` + অন্যান্য ${taka(extrasTotal)}` : ""}</p>
                {!sellRate && <p className="mt-1 text-xs font-semibold text-destructive">কাস্টমারের রেট লিখুন</p>}
              </div>
              <div className="rounded-xl border-2 border-foreground/25 p-4">
                <p className="text-sm font-bold">আমার মিডিয়া খরচ</p>
                <p className="text-2xl font-bold">{roll.buyRate ? taka(r.mediaCost) : "—"}</p>
                <p className="text-sm">রোল থেকে লাগবে {lenText(r.usedLengthIn, true)} ({r.usedLengthFt} ফুট) × {roll.widthFt} ফুট = {r.mediaSqft} sq ft</p>
                <p className="text-sm text-muted-foreground">নষ্ট {r.wasteSqft} sq ft ({r.wastePct}%) · {r.rolls > 1 ? `${r.rolls} টা রোল লাগবে` : "এক রোলেই হবে"}</p>
                {roll.buyRate && sellRate ? <p className="mt-1 text-sm font-semibold">মিডিয়া বাদে থাকে: {taka(Math.round((grand - r.mediaCost) * 100) / 100)}</p> : null}
              </div>
            </div>

          </div>
        ) : <p className="text-sm text-muted-foreground">কাজের মাপ ও সংখ্যা লিখলে এখানে স্কয়ার ফিট ও দাম দেখাবে।</p>}
      </StepBox>
      <StepBox n={7} title="মোট দাম ও সেভ" tone="price">{r.items.length ? <p className="mb-4 text-3xl font-bold text-primary">{taka(grand)}</p> : <p className="mb-4 text-sm font-semibold text-muted-foreground">আগে কাজের মাপ লিখুন, তারপর সেভ বা PDF করুন</p>}
            <div className="grid gap-2 sm:grid-cols-2">
              <Button variant="outline" onClick={() => save("draft")} disabled={busy || !r.items.length}><Save /> সেভ কোটেশন (ড্রাফট)</Button>
              <Button variant="outline" className="border-success text-success" onClick={() => save("final")} disabled={busy || !r.items.length}><Save /> সেভ কোটেশন (ফাইনাল)</Button>
              <Button className="sm:col-span-2" disabled={busy || !r.items.length} onClick={pdf}><Download /> PDF ডাউনলোড করুন</Button>
            </div>
      </StepBox>
    </div>
  );
}
