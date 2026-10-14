import type { DrawingPlan } from "@/lib/laser/geometry";
import { sizeText } from "@/lib/laser/geometry";

export function LaserDrawing({ plan }: { plan: DrawingPlan }) {
  if (!(plan.W > 0 && plan.H > 0)) return null;
  const scale = 300 / Math.max(plan.W, plan.H), pad = 28;
  const W = plan.W * scale, H = plan.H * scale;
  return <figure className="min-w-0 space-y-2">
    <figcaption className="text-sm font-bold">{plan.title}</figcaption>
    <svg viewBox={`0 0 ${W + pad * 2} ${H + pad * 2}`} className="h-auto w-full max-w-sm" role="img" aria-label={`${plan.title}, শিট ${sizeText(plan.W)}×${sizeText(plan.H)} ইঞ্চি`}>
      <text x={pad + W / 2} y={17} textAnchor="middle" className="fill-foreground text-[11px]">{sizeText(plan.W)} ইঞ্চি</text>
      <text transform={`translate(14 ${pad + H / 2}) rotate(-90)`} textAnchor="middle" className="fill-foreground text-[11px]">{sizeText(plan.H)} ইঞ্চি</text>
      <rect x={pad} y={pad} width={W} height={H} className="fill-muted stroke-foreground" strokeWidth="1.3" />
      {plan.cells.map((c, i) => {
        const x = pad + c.x * scale, y = pad + c.y * scale, w = c.w * scale, h = c.h * scale;
        return <g key={i}>
          <rect x={x} y={y} width={w} height={h} className={c.page === null ? "fill-background stroke-border" : c.color === false ? "fill-muted stroke-foreground/60" : "fill-primary/20 stroke-primary"} strokeWidth="0.8" />
          {c.label && w > 12 && h > 12 && <text x={x + w / 2} y={y + h / 2 + 3} textAnchor="middle" className="fill-foreground" fontSize={Math.min(12, Math.max(6, Math.min(w, h) / 5))}>{c.label}</text>}
          {c.fold && <line x1={c.turned ? x : x + w} y1={c.turned ? y + h : y} x2={x + w} y2={y + h} className="stroke-destructive" strokeDasharray="4 2" strokeWidth="1.4" />}
        </g>;
      })}
    </svg>
    <p className="text-xs leading-relaxed text-muted-foreground">{plan.note}</p>
  </figure>;
}
export default function LaserLayout({ plans, unknown }: { plans: DrawingPlan[]; unknown?: boolean }) {
  if (!plans.length) return null;
  const main = plans.slice(0, 4), rest = plans.slice(4);
  return <section aria-label="লেআউট" className="space-y-4 border-t-2 border-border pt-6">
    <h2 className="text-xl font-bold">লেআউট</h2>
    {unknown && <p className="text-sm text-muted-foreground">কালার পৃষ্ঠার নম্বর দেওয়া নেই—এটি কালার ও সাদা-কালো শিটের নমুনা, চূড়ান্ত পৃষ্ঠা সাজানো নয়।</p>}
    <div className="grid gap-6 sm:grid-cols-2">{main.map((p, i) => <LaserDrawing key={i} plan={p} />)}</div>
    {rest.length > 0 && <details className="border-t border-border pt-3"><summary className="cursor-pointer text-sm font-semibold text-primary">বাকি {rest.length}টি ছবি দেখুন</summary><div className="mt-4 grid gap-6 sm:grid-cols-2">{rest.map((p, i) => <LaserDrawing key={i} plan={p} />)}</div></details>}
  </section>;
}