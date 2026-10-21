import { useUnit } from "@/lib/useUnit";
import { formatIn, UNIT_LABEL } from "@/lib/units";
import type { DrawingPlan } from "@/lib/laser/geometry";
import { sizeText } from "@/lib/laser/geometry";
const TONES = ["piece", "combo", "work-blue", "rough", "accent", "home-icon-red", "home-icon-violet", "gripper"];
export const toneVar = (i: number) => `hsl(var(--${TONES[i % TONES.length]}))`;

export function LaserDrawing({ plan }: { plan: DrawingPlan }) {
  const { unit } = useUnit();
  const dimension = (n: number) => formatIn(n, unit);
  if (!(plan.W > 0 && plan.H > 0)) return null;
  const scale = 420 / Math.max(plan.W, plan.H), pad = 32;
  const W = plan.W * scale, H = plan.H * scale;
  return <figure className="min-w-0 overflow-hidden rounded-lg border-2 border-border">
    <figcaption className="border-b-2 border-border bg-muted/40 px-4 py-3 text-base font-bold">{plan.title}<span className="mt-1 block text-xs font-normal text-muted-foreground">শিট {dimension(plan.W)}×{dimension(plan.H)} {UNIT_LABEL[unit]}</span></figcaption>
    <div className="grid min-w-0 items-center gap-4 p-3 sm:p-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
    <svg viewBox={`0 0 ${W + pad * 2} ${H + pad * 2}`} className="mx-auto h-auto w-full max-w-lg" role="img" aria-label={`${plan.title}, শিট ${dimension(plan.W)}×${dimension(plan.H)} ${UNIT_LABEL[unit]}`}>
      <text x={pad + W / 2} y={17} textAnchor="middle" className="fill-foreground text-[11px]">{dimension(plan.W)} {UNIT_LABEL[unit]}</text>
      <text transform={`translate(14 ${pad + H / 2}) rotate(-90)`} textAnchor="middle" className="fill-foreground text-[11px]">{dimension(plan.H)} {UNIT_LABEL[unit]}</text>
      <rect x={pad} y={pad} width={W} height={H} className="fill-muted stroke-foreground" strokeWidth="1.3" />
      {plan.cells.map((c, i) => {
        const x = pad + c.x * scale, y = pad + c.y * scale, w = c.w * scale, h = c.h * scale;
        return <g key={i}>
          {c.tone !== undefined
            ? <rect x={x} y={y} width={w} height={h} className={c.empty ? "fill-background" : ""} style={c.empty ? { stroke: toneVar(c.tone) } : { fill: toneVar(c.tone), fillOpacity: 0.28, stroke: toneVar(c.tone) }} strokeWidth="1" strokeDasharray={c.empty ? "3 2" : undefined} />
            : <rect x={x} y={y} width={w} height={h} className={c.page === null ? "fill-background stroke-border" : c.color === false ? "fill-muted stroke-foreground/60" : "fill-primary/20 stroke-primary"} strokeWidth="0.8" />}
          {c.label && w > 12 && h > 12 && <text x={x + w / 2} y={y + h / 2 + 3} textAnchor="middle" className="fill-foreground" fontSize={Math.min(16, Math.max(6, Math.min(w, h) / 5), w / Math.max(1, c.label.length) * 1.4)}>{c.label}</text>}
          {c.fold && <line x1={c.turned ? x : x + w} y1={c.turned ? y + h : y} x2={x + w} y2={y + h} className="stroke-destructive" strokeDasharray="4 2" strokeWidth="1.4" />}
        </g>;
      })}
    </svg>
    <div className="min-w-0 space-y-3 text-sm">
      {plan.legend && <ul className="space-y-1">{plan.legend.map((g) => <li key={g.tone} className="flex items-center gap-2"><span className="inline-block h-4 w-4 shrink-0 rounded border" style={{ background: toneVar(g.tone), opacity: 0.8 }} /><span>{g.label}</span></li>)}</ul>}
      <p className="leading-relaxed">{plan.note}</p>
      {!plan.legend && plan.cells.some((c) => c.color === false) && <p className="text-xs text-muted-foreground">রঙিন ঘর: কালার · ধূসর: সাদা-কালো · সাদা: ফাঁকা</p>}
      {plan.cells.some((c) => c.fold) && <p className="text-xs text-destructive">লাল ভাঙা দাগ: ভাঁজ</p>}
    </div></div>
  </figure>;
}
export default function LaserLayout({ plans, unknown, framed = false }: { plans: DrawingPlan[]; unknown?: boolean; framed?: boolean }) {
  if (!plans.length) return null;
  const main = plans.slice(0, 4), rest = plans.slice(4);
  return <section aria-label="লেআউট" className={framed ? "space-y-4" : "space-y-4 border-t-2 border-border pt-6"}>
    {!framed && <h2 className="text-xl font-bold">লেআউট</h2>}
    {unknown && <p className="text-sm text-muted-foreground">কালার পৃষ্ঠার নম্বর দেওয়া নেই—এটি কালার ও সাদা-কালো শিটের নমুনা, চূড়ান্ত পৃষ্ঠা সাজানো নয়।</p>}
    <div className="space-y-5">{main.map((p, i) => <LaserDrawing key={i} plan={p} />)}</div>
    {rest.length > 0 && <details className="border-t border-border pt-3"><summary className="cursor-pointer text-sm font-semibold text-primary">বাকি {rest.length}টি ছবি দেখুন</summary><div className="mt-4 space-y-5">{rest.map((p, i) => <LaserDrawing key={i} plan={p} />)}</div></details>}
  </section>;
}