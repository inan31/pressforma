import { rollLayout } from "@/lib/digital/layout";
import type { DigitalResult, DigitalWaste } from "@/lib/digital/compute";

const FILLS = ["var(--primary)", "var(--accent)", "var(--destructive)", "var(--secondary-foreground)", "var(--muted-foreground)"];

/** Top-down drawing of the roll: start waste, then every piece row by row (presentation-only). */
export default function RollDrawing({ r, widthFt, waste, rollFt = 0 }: { r: DigitalResult; widthFt: number; waste: DigitalWaste; rollFt?: number }) {
  if (!(widthFt > 0) || !r.items.length) return null;
  const L = rollLayout(r, widthFt, waste, rollFt);
  const scale = 300 / L.widthIn; // px per inch, roll drawn 300px wide
  const H = Math.max(40, L.lengthIn * scale);
  return (
    <div className="space-y-2">
      <div className="max-h-[520px] overflow-y-auto rounded-xl border-2 border-foreground/20 bg-muted/30 p-3">
        <svg viewBox={`-30 -14 ${L.widthIn + 40} ${L.lengthIn + 20}`} width={300 + 40 * scale} height={H + 20 * scale} className="mx-auto block" role="img" aria-label="রোলের লে-আউট">
          <rect x={0} y={0} width={L.widthIn} height={L.lengthIn} fill="hsl(var(--card))" stroke="hsl(var(--foreground) / 0.5)" strokeWidth={0.5 / scale} />
          <rect x={0} y={0} width={L.widthIn} height={L.startIn} fill="hsl(var(--destructive) / 0.15)" />
          {L.startIn > 0 && <text x={L.widthIn / 2} y={L.startIn / 2} fontSize={11 / scale} textAnchor="middle" dominantBaseline="middle" fill="hsl(var(--destructive))">শুরুর নষ্ট {waste.startFt} ফুট</text>}
          {L.rects.map((q, i) => (
            <rect key={i} x={q.x} y={q.y} width={q.w} height={q.h}
              fill={`hsl(${FILLS[q.item % FILLS.length]} / 0.35)`} stroke={`hsl(${FILLS[q.item % FILLS.length]})`}
              strokeWidth={0.6 / scale} strokeDasharray={q.joint ? `${4 / scale} ${2 / scale}` : undefined} />
          ))}
          {L.rollEnds.map((e, i) => (
            <g key={`end${i}`}>
              <line x1={-4} x2={L.widthIn + 4} y1={e} y2={e} stroke="hsl(var(--destructive))" strokeWidth={1.5 / scale} strokeDasharray={`${6 / scale} ${3 / scale}`} />
              <text x={L.widthIn / 2} y={e - 3 / scale} fontSize={10 / scale} textAnchor="middle" fill="hsl(var(--destructive))">রোল {i + 1} শেষ ({rollFt} ফুট) — এরপর নতুন রোল</text>
            </g>
          ))}
          <text x={L.widthIn / 2} y={-4} fontSize={11 / scale} textAnchor="middle" fill="hsl(var(--foreground))">চওড়া {widthFt} ফুট</text>
          <text x={-6} y={L.lengthIn / 2} fontSize={11 / scale} textAnchor="middle" fill="hsl(var(--foreground))" transform={`rotate(-90 ${-6} ${L.lengthIn / 2})`}>লম্বা {r.usedLengthFt} ফুট</text>
        </svg>
      </div>
      <div className="flex flex-wrap gap-3 text-xs">
        {r.items.map((it, k) => (
          <span key={it.id} className="flex items-center gap-1">
            <span className="inline-block h-3 w-3 rounded-sm border" style={{ background: `hsl(${FILLS[k % FILLS.length]} / 0.35)`, borderColor: `hsl(${FILLS[k % FILLS.length]})` }} />
            {k + 1}. {it.name || "কাজ"}{it.panels > 1 || it.segs > 1 ? " (দাগ = জোড়া)" : ""}
          </span>
        ))}
      </div>
      {L.truncated && <p className="text-xs text-muted-foreground">অনেক পিস — ছবিতে প্রথম ১৫০০টা দেখানো হয়েছে, হিসাবে সবগুলো আছে।</p>}
    </div>
  );
}
