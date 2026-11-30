// Digital roll printing page: an order is a list of parts (each its own media, item list and optional
// PVC/foam board pasting) + order-level extras + profit/VAT. Old single-part drafts/saves open as one part
// with identical numbers (profit/VAT empty).
import { useEffect, useMemo, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, RotateCcw, AlertTriangle, Save, Download, X } from "lucide-react";
import { saveDigital } from "@/lib/digital/saves";
import { digitalSaveNamed } from "@/lib/digital/saveRules";
import { buildDigitalPDF } from "@/lib/digital/pdf";
import RollDrawing from "@/components/digital/RollDrawing";
import { toneVar } from "@/components/laser/LaserLayout";
import PerPieceAsk from "@/components/press/PerPieceAsk";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StepBox } from "@/components/press/StepUI";
import { computeDigital, lenText, parseLength, parseNum, rollSqft, type DigitalItem, type DigitalWaste, type DigitalResult } from "@/lib/digital/compute";
import { planBoards, type BoardPlan } from "@/lib/digital/board";
import { loadMedia, loadWaste, loadBoards } from "@/lib/digital/media";
import { sellingPrice } from "@/lib/press/selling";
import { taka } from "@/lib/press/engine";
import { consumeAiDigitalBridge } from "@/lib/ai/estimator/apply";
import { useAuth } from "@/hooks/useAuth";
import { useRequireAccount } from "@/components/auth/GuestDialogs";

const DRAFT = "digital-draft-v1";
type Extra = { id: string; label: string; amount: string };
type Board = { on: boolean; size: string; wFt: string; hFt: string; label: string; price: string; gapIn: string; pasteRate: string };
type Part = {
  id: string; name: string; mediaId: string;
  widthFt: string; lengthFt: string; buyRate: string; sellRate: string;
  items: DigitalItem[]; waste: DigitalWaste; board: Board;
};
type Draft = {
  jobName: string; customer: string; parts: Part[]; active: string;
  extras: Extra[]; profit: string; vat: string; status?: "draft" | "final"; savedId?: string | null;
};
const nid = () => Math.random().toString(36).slice(2, 10);
const blankItem = (unit: "in" | "ft" = "ft"): DigitalItem => ({ id: nid(), name: "", w: "", h: "", unit, qty: "" });
const blankBoard = (): Board => ({ on: false, size: "custom", wFt: "", hFt: "", label: "", price: "", gapIn: "0.25", pasteRate: "" });

/** New parts start blank: the user picks media/rates themselves (no pre-filled choice). */
function freshPart(): Part {
  return {
    id: nid(), name: "", mediaId: "",
    widthFt: "", lengthFt: "",
    buyRate: "", sellRate: "",
    items: [blankItem()], waste: loadWaste(), board: blankBoard(),
  };
}
function fresh(): Draft { const p = freshPart(); return { jobName: "", customer: "", parts: [p], active: p.id, extras: [], profit: "", vat: "" }; }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeDraft(raw: any): Draft {
  const base = fresh();
  if (!raw || typeof raw !== "object") return base;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fix = (p: any): Part => ({ ...freshPart(), ...p, id: p?.id || nid(), items: Array.isArray(p?.items) && p.items.length ? p.items : [blankItem()], board: { ...blankBoard(), ...(p?.board ?? {}) } });
  const parts = Array.isArray(raw.parts) && raw.parts.length ? raw.parts.map(fix)
    : [fix({ mediaId: raw.mediaId, widthFt: raw.widthFt, lengthFt: raw.lengthFt, buyRate: raw.buyRate, sellRate: raw.sellRate, items: raw.items, waste: raw.waste })];
  for (const p of parts) for (const k of ["mediaId", "widthFt", "lengthFt", "buyRate", "sellRate"] as const) if (p[k] === undefined) p[k] = base.parts[0][k];
  if (!p0waste(parts)) parts.forEach((p: Part) => { if (!p.waste) p.waste = loadWaste(); });
  return {
    jobName: raw.jobName ?? "", customer: raw.customer ?? "", parts,
    active: parts.some((p: Part) => p.id === raw.active) ? raw.active : parts[0].id,
    extras: Array.isArray(raw.extras) ? raw.extras : [], profit: raw.profit ?? "", vat: raw.vat ?? "",
    status: raw.status, savedId: raw.savedId ?? null,
  };
}
const p0waste = (parts: Part[]) => parts.every((p) => !!p.waste);
function loadDraft(): Draft { try { return normalizeDraft(JSON.parse(localStorage.getItem(DRAFT) || "null")); } catch { return fresh(); } }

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

type Calc = { r: DigitalResult; roll: { widthFt: number; lengthFt: number; buyRate: number }; sellRate: number; mediaName: string; plan: BoardPlan | null; boardCost: number; paste: number; boardLabel: string; total: number };
function calc(p: Part, media: ReturnType<typeof loadMedia>): Calc {
  const roll = { widthFt: parseNum(p.widthFt), lengthFt: parseNum(p.lengthFt) || 164, buyRate: parseNum(p.buyRate) };
  const sellRate = parseNum(p.sellRate);
  const r = computeDigital(p.items, roll, sellRate, p.waste);
  const mediaName = media.find((m) => m.id === p.mediaId)?.name || `${roll.widthFt} ফুট মিডিয়া`;
  const b = p.board;
  const plan = b.on ? planBoards(r.items.map((i) => ({ id: i.id, name: i.name, wIn: i.wIn, hIn: i.hIn, qty: i.qty })), parseNum(b.wFt) * 12, parseNum(b.hFt) * 12, parseNum(b.gapIn)) : null;
  const boardCost = plan ? Math.round(plan.boards * parseNum(b.price) * 100) / 100 : 0;
  const paste = plan ? Math.round(r.totalSqft * parseNum(b.pasteRate) * 100) / 100 : 0;
  const boardLabel = `${parseNum(b.wFt)} × ${parseNum(b.hFt)} ফুট বোর্ড${b.label.trim() ? ` ${b.label.trim()}` : ""}`;
  return { r, roll, sellRate, mediaName, plan, boardCost, paste, boardLabel, total: Math.round((r.sell + boardCost + paste) * 100) / 100 };
}

function BoardDrawing({ plan, du, pieces }: { plan: BoardPlan; du: DU; pieces: { wIn: number; hIn: number }[] }) {
  // Identical boards are drawn once with a count, so huge jobs never draw thousands of boards.
  const groups: { sheet: BoardPlan["sheets"][number]; count: number; first: number }[] = [];
  const sig = (s: BoardPlan["sheets"][number]) => s.places.map((p) => `${p.item}:${p.x},${p.y},${p.w},${p.h}`).join("|");
  const seen = new Map<string, number>();
  plan.sheets.forEach((s, i) => { const k = sig(s); const g = seen.get(k); if (g === undefined) { seen.set(k, groups.length); groups.push({ sheet: s, count: 1, first: i }); } else groups[g].count++; });
  const show = groups.slice(0, 6);
  const sw = Math.max(plan.bw, plan.bh);
  const W = plan.bw, H = plan.bh;
  const joins = plan.perItem.map((it, i) => ({ it, i })).filter(({ it }) => it.joinBoards > 0);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {show.map((g, gi) => (
        <figure key={gi} className="rounded-lg border-2 border-foreground/20 p-2">
          <figcaption className="mb-1 text-xs font-bold">{g.count > 1 ? `এই রকম ${g.count} টা বোর্ড` : `বোর্ড ${g.first + 1}`} · প্রতিটায় {g.sheet.places.length} টা কাজ</figcaption>
          <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block max-h-72 w-full" role="img" aria-label={`বোর্ড ${g.first + 1}`}>
            <rect x={0} y={0} width={W} height={H} fill="hsl(var(--muted))" stroke="hsl(var(--foreground))" strokeWidth={sw / 200} />
            {g.sheet.places.map((pl, k) => <rect key={k} x={pl.x} y={pl.y} width={pl.w} height={pl.h} fill={toneVar(pl.item)} fillOpacity={0.75} stroke="hsl(var(--background))" strokeWidth={sw / 300} />)}
          </svg>
          <p className="mt-1 text-center text-xs text-muted-foreground">{fmtDU(W, du)} × {fmtDU(H, du)}</p>
        </figure>
      ))}
      {groups.length > show.length && <p className="text-sm text-muted-foreground">আরও {groups.slice(show.length).reduce((s, g) => s + g.count, 0)} টা বোর্ড</p>}
      {joins.map(({ it, i }) => {
        const pc = pieces[i]; if (!pc) return null;
        const a = { c: Math.ceil(pc.wIn / W), r: Math.ceil(pc.hIn / H) }, b2 = { c: Math.ceil(pc.wIn / H), r: Math.ceil(pc.hIn / W) };
        const turn = b2.c * b2.r < a.c * a.r;
        const bw = turn ? H : W, bh = turn ? W : H, g = turn ? b2 : a;
        const tw = g.c * bw, th = g.r * bh, s2 = Math.max(tw, th);
        return (
          <figure key={it.id} className="rounded-lg border-2 border-destructive/40 p-2">
            <figcaption className="mb-1 text-xs font-bold">{it.name || "কাজ"} — একটা পিসে {g.c} × {g.r} = {g.c * g.r} টা বোর্ড জোড়া · মোট {it.joinBoards} টা বোর্ড</figcaption>
            <svg viewBox={`0 0 ${tw} ${th}`} className="mx-auto block max-h-72 w-full" role="img" aria-label={`${it.name} জোড়া বোর্ড`}>
              <rect x={0} y={0} width={pc.wIn} height={pc.hIn} fill={toneVar(i)} fillOpacity={0.75} />
              {Array.from({ length: g.c * g.r }, (_, k) => <rect key={k} x={(k % g.c) * bw} y={Math.floor(k / g.c) * bh} width={bw} height={bh} fill="none" stroke="hsl(var(--foreground))" strokeWidth={s2 / 200} strokeDasharray={`${s2 / 60} ${s2 / 90}`} />)}
            </svg>
            <p className="mt-1 text-center text-xs text-muted-foreground">কাজ {fmtDU(pc.wIn, du)} × {fmtDU(pc.hIn, du)} · দাগ = বোর্ডের জোড়া</p>
          </figure>
        );
      })}
    </div>
  );
}

export default function DigitalPrint({ onDraft, onOpenSaved }: { onDraft?: () => void; onOpenSaved?: (data: unknown, id: string) => void; onReset?: () => void }) {
  const [du, setDu] = useState<DU>("ft");
  const openingSaved = useRef(false);
  const draftCallback = useRef(onDraft); draftCallback.current = onDraft;
  const navigate = useNavigate();
  const [d, setD] = useState<Draft>(loadDraft);
  const [media, setMedia] = useState(loadMedia);
  const [showWaste, setShowWaste] = useState(false);
  const [busy, setBusy] = useState(false);
  const { user } = useAuth();
  const { requireAccount } = useRequireAccount();
  useEffect(() => {
    const raw = sessionStorage.getItem("pf-open-digital");
    if (!raw) return;
    sessionStorage.removeItem("pf-open-digital");
    try { const o = JSON.parse(raw) as { id: string; data: unknown }; if (onOpenSaved) { openingSaved.current = true; onOpenSaved(o.data, o.id); } else setD({ ...normalizeDraft(o.data), savedId: o.id }); toast.success("হিসাব খোলা হয়েছে"); } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const b = consumeAiDigitalBridge();
    if (!b) return;
    const p = freshPart();
    p.name = b.jobName;
    p.items = [{ id: nid(), name: b.jobName, w: b.w, h: b.h, unit: b.unit, qty: b.qty }];
    setDu(b.unit);
    setD({ jobName: b.jobName, customer: "", parts: [p], active: p.id, extras: [], profit: "", vat: "" });
    toast.success("AI Smart Estimator values applied — pick roll media & rates");
  }, []);
  useEffect(() => { if (openingSaved.current) return; localStorage.setItem(DRAFT, JSON.stringify(d)); draftCallback.current?.(); }, [d]);
  useEffect(() => {
    const on = () => setMedia(loadMedia());
    window.addEventListener("pf-digital-media", on); window.addEventListener("pf:settings-changed", on); window.addEventListener("storage", on);
    return () => { window.removeEventListener("pf-digital-media", on); window.removeEventListener("pf:settings-changed", on); window.removeEventListener("storage", on); };
  }, []);
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const ci = Math.max(0, d.parts.findIndex((p) => p.id === d.active));
  const cur = d.parts[ci];
  const setPart = (p: Partial<Part>) => setD((x) => ({ ...x, parts: x.parts.map((q) => (q.id === cur.id ? { ...q, ...p } : q)) }));
  const setBoard = (p: Partial<Board>) => setPart({ board: { ...cur.board, ...p } });
  const setItem = (id: string, p: Partial<DigitalItem>) => setPart({ items: cur.items.map((i) => (i.id === id ? { ...i, ...p } : i)) });
  const addPart = () => { const p = freshPart(); setD((x) => ({ ...x, parts: [...x.parts, p], active: p.id })); };
  const removePart = (id: string) => { if (!confirm("এই অংশটা মুছে ফেলবেন?")) return; setD((x) => { const parts = x.parts.filter((p) => p.id !== id); return { ...x, parts, active: x.active === id ? parts[0].id : x.active }; }); };
  const partTitle = (p: Part, i: number) => `অংশ ${i + 1}${p.name.trim() ? ` · ${p.name.trim()}` : ""}`;
  const pickMedia = (id: string) => {
    const m = media.find((x) => x.id === id);
    if (!m) return setPart({ mediaId: "" });
    setPart({ mediaId: id, widthFt: String(m.widthFt), lengthFt: String(m.lengthFt), buyRate: m.buyRate ? String(m.buyRate) : cur.buyRate, sellRate: m.sellRate ? String(m.sellRate) : cur.sellRate });
  };
  const boardList = loadBoards();
  const pickBoard = (id: string) => {
    const s = boardList.find((x) => x.id === id);
    if (!s) return setBoard({ size: "custom", wFt: "", hFt: "", price: "", label: "" });
    setBoard({ size: id, wFt: s.wFt ? String(s.wFt) : "", hFt: s.hFt ? String(s.hFt) : "", price: s.price ? String(s.price) : "", label: s.name });
  };
  const setBoardPrice = (v: string) => setBoard({ price: v });

  const results = useMemo(() => d.parts.map((p) => calc(p, media)), [d.parts, media]);
  const c = results[ci];
  const { r, roll, sellRate, mediaName } = c;
  const extrasTotal = d.extras.reduce((s, e) => s + parseNum(e.amount), 0);
  const production = Math.round((results.reduce((s, x) => s + x.total, 0) + extrasTotal) * 100) / 100;
  const grand = sellingPrice(production, d.profit, d.vat);
  const ready = results.every((x) => x.r.items.length);
  const anyJoin = results.some((x) => x.r.needsJoin);

  const family = mediaName.replace(/\s*[\d.]+\s*ফুট\s*$/, "").trim();
  const compare = useMemo(() => {
    const widths = Array.from(new Set(media.filter((m) => m.name.replace(/\s*[\d.]+\s*ফুট\s*$/, "").trim() === family).map((m) => m.widthFt).concat(roll.widthFt))).filter((w) => w > 0).sort((a, b) => a - b);
    return widths.map((w) => ({ w, res: computeDigital(cur.items, { ...roll, widthFt: w }, sellRate, cur.waste) }));
  }, [media, family, cur.items, roll.widthFt, roll.lengthFt, roll.buyRate, sellRate, cur.waste]); // eslint-disable-line react-hooks/exhaustive-deps
  const fitting = compare.filter((x) => x.res.items.length && x.res.items.every((i) => i.fits));
  const okCompare = fitting.some((x) => !x.res.joints) ? fitting.filter((x) => !x.res.joints) : fitting;
  const bestW = okCompare.length ? okCompare.reduce((a, b) => (b.res.mediaSqft < a.res.mediaSqft ? b : a)).w : 0;
  void bestW;
  const mediaHint = useMemo(() => [3, 4, 5, 6, 7, 8, 9, 10].map((w) => {
    const res = computeDigital(cur.items, { widthFt: w, lengthFt: roll.lengthFt, buyRate: 0 }, 0, cur.waste);
    return { w, res, ok: res.items.length > 0 && !res.joints };
  }), [cur.items, cur.waste, roll.lengthFt]);
  const hintOk = mediaHint.filter((x) => x.ok);
  const hintBest = hintOk.length ? hintOk.reduce((a, b) => (b.res.mediaSqft < a.res.mediaSqft ? b : a)).w : 0;

  const check = () => {
    if (!ready) { toast.error("প্রতিটা অংশে কাজের মাপ ও সংখ্যা লিখুন"); return false; }
    if (anyJoin) { toast.error("কোনো কাজ রোলের চেয়ে লম্বা — আগে জোড়া লাগানোর অনুমতি দিন বা মাপ বদলান"); return false; }
    return true;
  };
  const save = async (status: "draft" | "final") => {
    if (!digitalSaveNamed(d.jobName, d.customer)) return toast.error("কাজের নাম বা কাস্টমারের নাম লিখুন");
    if (!ready) return toast.error("প্রতিটা অংশে কাজের মাপ ও সংখ্যা লিখুন");
    if (!(await requireAccount())) return;
    setBusy(true);
    try {
      const id = await saveDigital(d.savedId ?? null, d.jobName.trim(), d.customer.trim(), { ...d, status, savedId: undefined }, grand);
      set({ savedId: id, status }); toast.success("হিসাব সেভ হয়েছে");
    } catch { toast.error("সেভ হয়নি — ইন্টারনেট বা সদস্যপদ দেখুন"); } finally { setBusy(false); }
  };
  const pdf = async () => {
    if (!check()) return;
    if (!digitalSaveNamed(d.jobName, d.customer)) return toast.error("কাজের নাম বা কাস্টমারের নাম লিখুন");
    setBusy(true);
    try {
      const doc = await buildDigitalPDF({
        jobName: d.jobName, customer: d.customer,
        parts: d.parts.map((p, i) => { const x = results[i]; return { title: partTitle(p, i), mediaName: x.mediaName, widthFt: x.roll.widthFt, sellRate: x.sellRate, r: x.r, total: x.total, board: x.plan ? { label: x.boardLabel, boards: x.plan.boards, cost: x.boardCost, paste: x.paste } : null }; }),
        extras: d.extras.filter((e) => parseNum(e.amount)).map((e) => ({ label: e.label, amount: parseNum(e.amount) })), production, profit: d.profit, vat: d.vat, grand,
      });
      if (user) {
        const id = await saveDigital(d.savedId ?? null, d.jobName.trim(), d.customer.trim(), { ...d, status: "final", savedId: undefined }, grand);
        set({ savedId: id, status: "final" });
      }
      doc.save(`Digital-${(d.jobName || d.customer || "quote").replace(/[^\w\u0980-\u09FF-]+/g, "_")}-${new Date().toISOString().slice(0, 10)}.pdf`);
      toast.success(user ? "PDF ডাউনলোড — হিসাব সেভ হয়েছে" : "PDF ডাউনলোড হয়েছে");
    } catch { toast.error("PDF বা সেভ হয়নি — ইন্টারনেট ও সদস্যপদ দেখুন"); } finally { setBusy(false); }
  };

  const b = cur.board, plan = c.plan;
  return (
    <div className="container space-y-6 py-6 font-bn">
      <div className="flex flex-wrap items-start justify-between gap-3"><div>
        <h1 className="font-display text-2xl font-bold">ডিজিটাল প্রিন্ট — ব্যানার / স্টিকার</h1>
        <p className="text-sm text-muted-foreground">স্কয়ার ফিট হিসাব · দরকার হলে PVC বোর্ডে লাগানো</p>
      </div><Button variant="outline" size="sm" onClick={() => { if (confirm("এই অর্ডারের সব লেখা মুছে নতুন করে শুরু করবেন?")) setD(fresh()); }}><RotateCcw className="h-4 w-4" /> রিসেট</Button></div>
      <div role="group" aria-label="মাপের একক" className="inline-flex gap-1 rounded-lg border-2 border-primary/30 bg-card p-1">
        {(["ft", "in", "cm"] as DU[]).map((u) => (
          <button key={u} type="button" onClick={() => setDu(u)} aria-pressed={du === u}
            className={`rounded-md px-4 py-1.5 text-sm font-bold uppercase ${du === u ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}>{u === "ft" ? "Foot" : u === "in" ? "Inch" : "CM"}</button>
        ))}
      </div>
      <StepBox n={1} title="কাস্টমারের জন্য — কাস্টমার ও কাজের নাম">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input value={d.customer} onChange={(e) => set({ customer: e.target.value })} placeholder="কাস্টমারের নাম" className="h-11" />
          <Input value={d.jobName} onChange={(e) => set({ jobName: e.target.value })} placeholder="কাজের নাম (যেমন দোকানের ব্যানার)" className="h-11" />
        </div>
        <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="অংশ">
          {d.parts.map((p, i) => (
            <div key={p.id} className="relative">
              <button type="button" role="tab" aria-selected={p.id === cur.id} data-ro-ok onClick={() => set({ active: p.id })}
                className={`min-h-12 rounded-lg border-2 border-l-[8px] py-2 pl-3 text-left text-sm ${d.parts.length > 1 ? "pr-8" : "pr-3"} ${p.id === cur.id ? "bg-primary/10 font-bold" : "bg-background"}`} style={{ borderColor: toneVar(i) }}>
                <span className="block">{partTitle(p, i)}</span>
                <span className="block text-xs text-muted-foreground">{results[i].r.items.length ? taka(results[i].total) : "তথ্য দিন"}</span>
              </button>
              {d.parts.length > 1 && <button type="button" aria-label="অংশ মুছুন" className="absolute right-1 top-1 rounded p-1 text-destructive hover:bg-destructive/10" onClick={() => removePart(p.id)}><X className="h-4 w-4" /></button>}
            </div>
          ))}
          <Button variant="outline" className="min-h-12 border-dashed" onClick={addPart}><Plus className="h-4 w-4" /> অংশ বাড়ান</Button>
        </div>
        <label className="mt-3 flex flex-col gap-1 text-xs text-muted-foreground">{partTitle(cur, ci)} — নাম (ইচ্ছা হলে)<Input className="h-9 max-w-xs" value={cur.name} onChange={(e) => setPart({ name: e.target.value })} placeholder="যেমন দোকানের সাইনবোর্ড" /></label>
      </StepBox>

      <StepBox n={2} title={`${partTitle(cur, ci)} — কাস্টমারের রেট`}>
        <div className="space-y-3">
          <label className="block rounded-xl border-[3px] border-primary bg-primary/10 p-3 text-base font-bold text-primary">কাস্টমারের রেট ৳ / sq ft
            <Input inputMode="decimal" value={cur.sellRate} onChange={(e) => setPart({ sellRate: e.target.value })} placeholder="যেমন 18" className="mt-2 h-14 border-2 border-primary bg-background text-xl font-normal placeholder:font-normal placeholder:text-muted-foreground/60" />
            <span className="mt-1 block text-xs font-normal text-muted-foreground">এই রেট দিয়েই কাস্টমারের দাম হিসাব হবে। নিচের মিডিয়ার ঘর ইচ্ছা হলে।</span>
          </label>
          <details className="rounded-xl border-2 border-foreground/15 p-3" open={!!(cur.widthFt || cur.mediaId)}>
            <summary className="cursor-pointer text-sm font-semibold">মিডিয়া ও রোল (ইচ্ছা হলে — যাদের মেশিন আছে)</summary>
            <div className="mt-3 space-y-3">
          <select value={cur.mediaId} onChange={(e) => pickMedia(e.target.value)} aria-label="মিডিয়া বাছুন"
            className="h-11 w-full rounded-md border-2 border-input bg-background px-3 text-base">
            <option value="">নিজের মাপ / দাম</option>
            {media.map((m) => <option key={m.id} value={m.id}>{m.name}{m.name.includes(String(m.widthFt)) ? "" : ` · ${m.widthFt} ফুট`}{m.buyRate ? ` · ৳${m.buyRate}/sq ft` : ""}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="text-xs font-semibold text-muted-foreground">রোলের চওড়া (ফুট)<Input inputMode="decimal" value={cur.widthFt} onChange={(e) => setPart({ widthFt: e.target.value, mediaId: "" })} placeholder="যেমন 3, 6, 10" className="mt-1 h-11 text-base font-normal placeholder:text-muted-foreground/60" /></label>
            <label className="text-xs font-semibold text-muted-foreground">রোলের লম্বা (ফুট)<Input inputMode="decimal" value={cur.lengthFt} onChange={(e) => setPart({ lengthFt: e.target.value })} className="mt-1 h-11 text-base font-normal" /></label>
            <label className="text-xs font-semibold text-muted-foreground">মিডিয়া কেনা ৳ / sq ft<Input inputMode="decimal" value={cur.buyRate} onChange={(e) => setPart({ buyRate: e.target.value })} placeholder="যেমন 7.20" className="mt-1 h-11 text-base font-normal placeholder:text-muted-foreground/60" /></label>
          </div>
          {!(roll.widthFt > 0) && <p className="text-xs text-muted-foreground">রোলের চওড়া না দিলেও চলবে — তখন শুধু স্কয়ার ফুট × কাস্টমারের রেট দিয়ে আনুমানিক দাম হবে।</p>}
          {roll.widthFt > 0 && <p className="text-xs text-muted-foreground">পুরো রোল: {roll.widthFt} × {roll.lengthFt} = {rollSqft(roll)} sq ft{roll.buyRate ? ` · রোলের দাম প্রায় ${taka(Math.round(rollSqft(roll) * roll.buyRate))}` : ""}</p>}
          {roll.widthFt > 0 && <Button type="button" variant="outline" onClick={() => setShowWaste((v) => !v)} className="h-auto min-h-11 w-full flex-col items-start gap-0.5 whitespace-normal border-2 py-2 text-left sm:w-auto" aria-expanded={showWaste}>
            <span>রোলের নষ্ট ও ফাঁক সেটিং</span>
            <span className="text-xs font-normal text-muted-foreground">{showWaste ? "বন্ধ করুন" : `শুরু ${cur.waste.startFt || 0} ফুট · কিনারা ${cur.waste.sideIn || 0}" · ফাঁক ${cur.waste.gapIn || 0}" · জোড়া ${cur.waste.overlapIn || 0}"`}</span>
          </Button>}
          {roll.widthFt > 0 && showWaste && (
            <div className="grid grid-cols-2 gap-2 rounded-xl border-2 border-foreground/15 p-3 sm:grid-cols-4">
              {([["startFt", "রোল শুরুতে বাদ (ফুট)"], ["sideIn", "রোলের দুই ধারে খালি (ইঞ্চি)"], ["gapIn", "কাজের মাঝে কাটার জায়গা (ইঞ্চি)"], ["overlapIn", "জোড়া লাগাতে বাড়তি (ইঞ্চি)"]] as const).map(([k, l]) => (
                <label key={k} className="text-xs font-semibold text-muted-foreground">{l}
                  <Input inputMode="decimal" value={cur.waste[k] ? String(cur.waste[k]) : ""} onChange={(e) => setPart({ waste: { ...cur.waste, [k]: parseNum(e.target.value) } })} className="mt-1 h-10" />
                </label>
              ))}
            </div>
          )}
            </div>
          </details>
        </div>
      </StepBox>

      <StepBox n={3} title={`${partTitle(cur, ci)} — কাজের তালিকা`}>
        <div className="space-y-3">
          {cur.items.map((it, k) => {
            const p = r.items.find((x) => x.id === it.id);
            return (
              <div key={it.id} className="rounded-xl border-2 border-foreground/20 p-3">
                <div className="mb-2 flex items-center gap-2">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-bold text-primary-foreground" style={{ background: toneVar(k) }}>{k + 1}</span>
                  <Input value={it.name} onChange={(e) => setItem(it.id, { name: e.target.value })} placeholder="নাম (যেমন ব্যানার, লোগো স্টিকার)" className="h-10" />
                  <Button size="icon" variant="ghost" className="text-destructive" aria-label="মুছুন" disabled={cur.items.length === 1} onClick={() => setPart({ items: cur.items.filter((x) => x.id !== it.id) })}><Trash2 className="h-4 w-4" /></Button>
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
                        <p className="text-sm font-semibold">জোড়া লাগিয়ে দিতে চান? তাহলে প্রতি পিস লম্বায় {p.segs} ভাগে জোড়া হবে, প্রতি জোড়ায় {cur.waste.overlapIn} ইঞ্চি মিডিয়া বেশি লাগবে।</p>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" onClick={() => setItem(it.id, { joinLong: true })}>হ্যাঁ, জোড়া লাগান</Button>
                          <Button size="sm" variant="outline" onClick={() => toast("ঠিক আছে — মাপ বা রোলের লম্বা বদলে নিন")}>না, মাপ বদলাব</Button>
                        </div>
                      </div>
                    ) : p.fits ? (
                      <p className="text-xs text-muted-foreground">রোলে: পাশাপাশি {p.across} টা{p.turned ? " (ঘুরিয়ে)" : ""} · {p.rows} সারি · মিডিয়া লাগবে {lenText(p.lengthIn, true)}</p>
                    ) : null}
                    {p.panels > 1 && <p className="flex items-center gap-1 text-xs font-semibold text-destructive"><AlertTriangle className="h-3.5 w-3.5" />রোলের চেয়ে চওড়া — প্রতি পিস {p.panels} টুকরায় জোড়া লাগবে (প্রতি জোড়ায় {cur.waste.overlapIn}" বাড়তি)</p>}
                    {p.segs > 1 && !p.needsJoin && (
                      <p className="flex flex-wrap items-center gap-1 text-xs font-semibold text-destructive"><AlertTriangle className="h-3.5 w-3.5" />রোলের চেয়ে লম্বা — লম্বায় {p.segs} টুকরা জোড়া লাগবে (প্রতি জোড়ায় {cur.waste.overlapIn}" বাড়তি)
                        <button type="button" className="ml-1 text-primary underline" onClick={() => setItem(it.id, { joinLong: false })}>জোড়া বাতিল</button>
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          <Button variant="outline" className="h-12 w-full border-2 border-dashed text-base font-bold" onClick={() => setPart({ items: [...cur.items, blankItem(cur.items[cur.items.length - 1]?.unit ?? "ft")] })}><Plus className="h-5 w-5" /> আরেকটা কাজ যোগ করুন</Button>
        </div>
      </StepBox>

      <StepBox n={4} title={roll.widthFt > 0 ? "রোলে সাজানোর ছবি" : "আনুমানিক হিসাব"}>{r.items.length ? <div className="space-y-4">
        {roll.widthFt > 0 ? <>
        <div>
          <p className="mb-2 text-sm font-bold">রোলে কাজগুলো কীভাবে বসবে (লে-আউট)</p>
          {r.needsJoin ? (
            <div className="space-y-2 rounded-xl border-[3px] border-destructive bg-destructive/10 p-4">
              <p className="flex items-center gap-1 font-bold text-destructive"><AlertTriangle className="h-5 w-5" />লে-আউট বন্ধ — কিছু কাজ রোলের ({roll.lengthFt} ফুট) চেয়ে লম্বা, এক টুকরায় হবে না</p>
              <p className="text-sm">জোড়া লাগিয়ে দিতে চান? না চাইলে কাজের মাপ বা রোলের লম্বা বদলে নিন।</p>
              <Button size="sm" onClick={() => setPart({ items: cur.items.map((i) => (r.items.some((x) => x.id === i.id && x.needsJoin) ? { ...i, joinLong: true } : i)) })}>হ্যাঁ, সবগুলো জোড়া লাগান</Button>
            </div>
          ) : <RollDrawing r={r} widthFt={roll.widthFt} waste={cur.waste} rollFt={roll.lengthFt} />}
        </div>
        <div className="rounded-xl border-2 border-foreground/25 p-3 text-sm">
          <p className="font-bold">আমার মিডিয়া খরচ: {roll.buyRate ? taka(r.mediaCost) : "—"}</p>
          <p>রোল থেকে লাগবে {lenText(r.usedLengthIn, true)} ({r.usedLengthFt} ফুট) × {roll.widthFt} ফুট = {r.mediaSqft} sq ft · নষ্ট {r.wastePct}% · {r.rolls > 1 ? `${r.rolls} টা রোল লাগবে` : "এক রোলেই হবে"}</p>
        </div>
        </> : (
          <div className="rounded-xl border-[3px] border-primary bg-primary/10 p-4">
            <p className="text-sm">মোট কাজ: <b>{r.totalSqft} sq ft</b> × কাস্টমারের রেট {sellRate ? `৳${sellRate}` : "—"}</p>
            <p className="mt-1 text-2xl font-bold text-primary">{sellRate ? taka(r.sell) : "কাস্টমারের রেট লিখুন"}</p>
            <p className="mt-1 text-xs text-muted-foreground">এটা আনুমানিক দাম। রোলে সাজানোর ছবি দেখতে উপরে রোলের চওড়া দিন।</p>
          </div>
        )}
        <details className="rounded-xl border-2 border-foreground/15 p-3 text-sm">
          <summary className="cursor-pointer font-semibold">কোন মিডিয়াতে কম পড়ত? (দেখতে চাপুন)</summary>
          <p className="mt-2 text-xs text-muted-foreground">কোন চওড়ার রোলে ছাপলে মিডিয়া কম নষ্ট হয় — শুধু পরামর্শ, দাম বদলায় না।</p>
          <ul className="mt-2 space-y-1">
            {mediaHint.map((x) => (
              <li key={x.w} className={`flex flex-wrap justify-between gap-2 rounded-md px-2 py-1 ${x.w === hintBest ? "bg-success/15 font-bold" : ""}`}>
                <span>{x.w} ফুট রোল{x.w === hintBest ? " — সবচেয়ে কম নষ্ট" : ""}</span>
                <span className="tabular-nums">{x.ok ? `লাগবে ${x.res.mediaSqft} sq ft · নষ্ট ${x.res.wastePct}%` : "জোড়া লাগবে"}</span>
              </li>
            ))}
          </ul>
        </details>
      </div> : <p className="text-sm text-muted-foreground">কাজের মাপ ও সংখ্যা লিখুন।</p>}</StepBox>

      <StepBox n={5} title="PVC / ফোম বোর্ডে লাগানো" hint="স্টিকার ছেপে বোর্ডে পেস্ট করলে — কয়টা বোর্ড কিনতে হবে">
        <label className="flex items-center gap-2 text-base font-semibold">
          <input type="checkbox" className="h-5 w-5" checked={b.on} onChange={(e) => setBoard({ on: e.target.checked })} /> এই অংশের কাজ বোর্ডে লাগাতে হবে
        </label>
        {b.on && (
          <div className="mt-3 space-y-3">
            <select value={boardList.some((x) => x.id === b.size) ? b.size : ""} onChange={(e) => pickBoard(e.target.value)} aria-label="বোর্ড বাছুন" className="h-11 w-full rounded-md border-2 border-input bg-background px-3 text-base">
              <option value="">নিজের মাপ / দাম</option>
              {boardList.map((x) => <option key={x.id} value={x.id}>{x.name || "বোর্ড"} · {x.wFt} × {x.hFt} ফুট{x.price ? ` · ৳${x.price}` : ""}</option>)}
            </select>
            {!boardList.length && <p className="text-xs text-muted-foreground">সেটিং → ডিজিটাল প্রিন্ট মিডিয়াতে বোর্ডের তালিকা লিখে রাখলে এখানে বাছাই করতে পারবেন।</p>}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <label className="text-xs font-semibold text-muted-foreground">বোর্ড চওড়া (ফুট)<Input inputMode="decimal" value={b.wFt} onChange={(e) => setBoard({ wFt: e.target.value, size: "custom" })} className="mt-1 h-11 text-base" /></label>
              <label className="text-xs font-semibold text-muted-foreground">বোর্ড লম্বা (ফুট)<Input inputMode="decimal" value={b.hFt} onChange={(e) => setBoard({ hFt: e.target.value, size: "custom" })} className="mt-1 h-11 text-base" /></label>
              <label className="text-xs font-bold text-primary">প্রতি বোর্ডের দাম ৳<Input inputMode="decimal" value={b.price} onChange={(e) => setBoardPrice(e.target.value)} placeholder="যেমন 1200" className="mt-1 h-11 border-primary text-base" /></label>
              <label className="text-xs font-semibold text-muted-foreground">কাটার ফাঁক (ইঞ্চি)<Input inputMode="decimal" value={b.gapIn} onChange={(e) => setBoard({ gapIn: e.target.value })} className="mt-1 h-11 text-base" /></label>
              <label className="text-xs font-semibold text-muted-foreground">পেস্টিং মজুরি ৳ / sq ft (ইচ্ছা হলে)<Input inputMode="decimal" value={b.pasteRate} onChange={(e) => setBoard({ pasteRate: e.target.value })} className="mt-1 h-11 text-base" /></label>
            </div>
            {plan ? (
              <div className="space-y-3">
                <div className="rounded-xl border-[3px] border-primary bg-primary/10 p-4">
                  <p className="text-2xl font-bold text-primary">{plan.boards} টা বোর্ড লাগবে</p>
                  <p className="text-sm">{c.boardLabel} · কাজে লাগছে {plan.usedPct}% · বোর্ড খরচ {parseNum(b.price) ? taka(c.boardCost) : "— (দাম লিখুন)"}{c.paste ? ` · পেস্টিং ${taka(c.paste)}` : ""}</p>
                  {plan.sheets.length > 0 && plan.lastFreeIn > 0 && <p className="text-sm text-muted-foreground">শেষ বোর্ডে নিচে {fmtDU(plan.lastFreeIn, du)} × {fmtDU(plan.bw, du)} খালি থাকবে — অন্য কাজে লাগানো যাবে</p>}
                </div>
                <ul className="space-y-1 text-sm">
                  {plan.perItem.map((it, k) => (
                    <li key={it.id} className="flex items-center gap-2"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: toneVar(k) }} />{it.name || `কাজ ${k + 1}`} · {it.qty} টা{it.joinBoards ? ` · বোর্ডের চেয়ে বড় — জোড়া লাগিয়ে ${it.joinBoards} টা বোর্ড` : ""}</li>
                  ))}
                </ul>
                {plan.oversize.length > 0 && <p className="flex items-start gap-1 text-sm font-semibold text-destructive"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{plan.oversize.join(", ")} — এক বোর্ডের চেয়ে বড়, কয়েকটা বোর্ড জোড়া লাগাতে হবে</p>}
                <BoardDrawing plan={plan} du={du} pieces={r.items.filter((i) => i.wIn > 0 && i.hIn > 0 && i.qty > 0)} />
              </div>
            ) : <p className="text-sm text-muted-foreground">বোর্ডের মাপ আর কাজের মাপ ও সংখ্যা লিখুন।</p>}
          </div>
        )}
      </StepBox>

      <StepBox n={6} title="বাড়তি খরচ ও মোট দাম" hint="সব অংশ মিলিয়ে — আইলেট/রিং, স্ট্যান্ড, ল্যামিনেশন, ডিজাইন…" tone="price">
        <div className="space-y-2">
          {d.extras.map((e, li) => (
            <div key={e.id} className="relative mt-3 flex items-center gap-2 rounded-lg border-2 border-l-[8px] p-2 pt-4" style={{ borderColor: toneVar(li) }}>
              <span className="absolute -top-3 left-2 rounded-full px-2.5 py-0.5 text-xs font-bold shadow" style={{ background: toneVar(li), color: "hsl(var(--primary-foreground))" }}>খরচ {li + 1}</span>
              <Input value={e.label} onChange={(v) => set({ extras: d.extras.map((x) => (x.id === e.id ? { ...x, label: v.target.value } : x)) })} placeholder="নাম" className="h-10" />
              <Input inputMode="decimal" value={e.amount} onChange={(v) => set({ extras: d.extras.map((x) => (x.id === e.id ? { ...x, amount: v.target.value } : x)) })} placeholder="৳" className="h-10 w-32" />
              <Button size="icon" variant="ghost" className="text-destructive" aria-label="মুছুন" onClick={() => set({ extras: d.extras.filter((x) => x.id !== e.id) })}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => set({ extras: [...d.extras, { id: nid(), label: "", amount: "" }] })}><Plus className="h-4 w-4" /> খরচ যোগ</Button>
        </div>
        <div className="mt-4 space-y-1 border-t-2 border-border pt-3 text-sm">
          {d.parts.map((p, i) => { const x = results[i]; return (
            <div key={p.id}>
              <div className="flex justify-between gap-2"><span>{partTitle(p, i)} — ছাপা {x.r.totalSqft} sq ft</span><span className="tabular-nums">{x.r.items.length ? taka(x.r.sell) : "—"}</span></div>
              {x.plan && <div className="flex justify-between gap-2 pl-3 text-muted-foreground"><span>বোর্ড {x.plan.boards} টা{x.paste ? " + পেস্টিং" : ""}</span><span className="tabular-nums">{taka(x.boardCost + x.paste)}</span></div>}
            </div>
          ); })}
          {extrasTotal !== 0 && <div className="flex justify-between gap-2"><span>বাড়তি খরচ</span><span className="tabular-nums">{taka(extrasTotal)}</span></div>}
          <div className="flex justify-between gap-2 border-t border-border pt-2 text-base font-bold"><span>মোট</span><span className="tabular-nums">{taka(production)}</span></div>
        </div>
        <div className="flex flex-wrap gap-3 pt-3 text-xs text-muted-foreground">
          <label className="flex flex-col gap-1">লাভ %<Input className="h-9 w-20" inputMode="decimal" value={d.profit} onChange={(e) => set({ profit: e.target.value })} /></label>
          <label className="flex flex-col gap-1">ভ্যাট / বাড়তি % (লাভের পরে)<Input className="h-9 w-20" inputMode="decimal" value={d.vat} onChange={(e) => set({ vat: e.target.value })} /></label>
        </div>
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-border pt-2">
          <span className="font-bold">বিক্রি দাম</span>
          <span className="text-3xl font-bold text-primary">{taka(grand)}</span>
        </div>
        <div className="mt-3"><PerPieceAsk total={grand} /></div>
      </StepBox>

      <StepBox n={7} title="সেভ ও PDF" tone="price">
        {!ready && <p className="mb-4 text-sm font-semibold text-muted-foreground">আগে প্রতিটা অংশে কাজের মাপ লিখুন, তারপর সেভ বা PDF করুন</p>}
        <div className="grid gap-2 sm:grid-cols-2">
          <Button variant="outline" onClick={() => save("draft")} disabled={busy || !ready}><Save /> সেভ কোটেশন (ড্রাফট)</Button>
          <Button variant="outline" className="border-success text-success" onClick={() => save("final")} disabled={busy || !ready}><Save /> সেভ কোটেশন (ফাইনাল)</Button>
          <Button className="sm:col-span-2" disabled={busy || !ready} onClick={pdf}><Download /> PDF ডাউনলোড করুন</Button>
        </div>
      </StepBox>
    </div>
  );
}
