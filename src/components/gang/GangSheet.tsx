import { GANG_COLORS, fmt, type Layout, type Rect, type ItemRow } from "@/lib/gang/compute";

type Props = {
  sheetW: number;
  sheetH: number;
  gripper: number;
  area: Rect;
  layout: Layout;
  rows: ItemRow[];
  baseUps?: Record<string, number>;
  small?: boolean;
  onCellClick?: (itemId: string) => void;
  turnLine?: boolean; // work-and-turn: dashed centre line where the sheet is turned / cut
  tumbleLine?: boolean; // work-and-tumble (2-Gripper): horizontal dashed centre line + double gripper
  /** Back-side cells of one-sided jobs: nothing is printed there, drawn as blank. */
  blankIds?: Set<string>;
};

export default function GangSheet({ sheetW, sheetH, gripper, area, layout, rows, baseUps, small, turnLine, tumbleLine, onCellClick, blankIds }: Props) {
  const idx = new Map(rows.map((r, i) => [r.item.id, i]));
  const counts = new Map<string, number>();
  const fs = Math.max(sheetW, sheetH) / (small ? 30 : 55);
  return (
    <svg viewBox={`-0.5 -0.5 ${sheetW + 1} ${sheetH + 1}`} className="w-full h-auto" style={{ maxHeight: small ? 160 : 620 }}>
      <defs>
        <pattern id="gang-hatch" width={0.6} height={0.6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="0.6" stroke="hsl(var(--muted-foreground))" strokeWidth={0.08} opacity={0.5} />
        </pattern>
      </defs>
      <rect x={0} y={0} width={sheetW} height={sheetH} fill="hsl(var(--card))" stroke="hsl(var(--foreground))" strokeWidth={0.12} />
      {gripper > 0 && (
        <g>
          <rect x={0} y={0} width={sheetW} height={gripper} fill="hsl(var(--muted))" />
          {!small && <text x={sheetW / 2} y={gripper / 2} fontSize={Math.min(fs, gripper * 0.7)} textAnchor="middle" dominantBaseline="middle" fill="hsl(var(--muted-foreground))">{tumbleLine ? "গ্রিপার 1 (উপর)" : "গ্রিপার"}</text>}
          {tumbleLine && (
            <>
              <rect x={0} y={Math.max(0, sheetH - gripper)} width={sheetW} height={gripper} fill="hsl(var(--muted))" />
              {!small && <text x={sheetW / 2} y={Math.max(0, sheetH - gripper / 2)} fontSize={Math.min(fs, gripper * 0.7)} textAnchor="middle" dominantBaseline="middle" fill="hsl(var(--muted-foreground))">গ্রিপার 2 (নিচ)</text>}
            </>
          )}
        </g>
      )}
      {layout.free.map((f, i) => (
        <g key={`f${i}`}>
          <rect x={area.x + f.x} y={area.y + f.y} width={f.w} height={f.h} fill="url(#gang-hatch)" stroke="hsl(var(--muted-foreground))" strokeWidth={0.06} strokeDasharray="0.3 0.2" />
          {!small && f.w > fs * 4 && f.h > fs * 1.5 && (
            <text x={area.x + f.x + f.w / 2} y={area.y + f.y + f.h / 2} fontSize={fs * 0.9} textAnchor="middle" dominantBaseline="middle" fill="hsl(var(--muted-foreground))" fontWeight={600}>
              খালি {fmt(f.w)}×{fmt(f.h)}
            </text>
          )}
        </g>
      ))}
      {layout.placed.map((p, i) => {
        const count = (counts.get(p.itemId) ?? 0) + 1;
        counts.set(p.itemId, count);
        const surplus = count > (baseUps?.[p.itemId] ?? Infinity);
        const n = idx.get(p.itemId) ?? 0;
        const row = rows[n];
        const cx = area.x + p.x + p.w / 2, cy = area.y + p.y + p.h / 2;
        const t = Math.min(fs, p.w / 7);
        const isB = p.side === "B";
        const X = area.x + p.x, Y = area.y + p.y;
        // head marker: upright cell → top edge; turned cell → left edge (right edge when mirrored)
        const a = Math.min(p.w, p.h) * 0.12;
        const head = !p.side ? null
          : p.tumbled
            ? (!p.rotated ? `${cx - a},${Y + p.h - a * 1.2} ${cx + a},${Y + p.h - a * 1.2} ${cx},${Y + p.h - 0.15}` : `${X + p.w - a * 1.2},${cy - a} ${X + p.w - a * 1.2},${cy + a} ${X + p.w - 0.15},${cy}`)
          : !p.rotated ? `${cx - a},${Y + a * 1.2} ${cx + a},${Y + a * 1.2} ${cx},${Y + 0.15}`
          : p.mirrored ? `${X + p.w - a * 1.2},${cy - a} ${X + p.w - a * 1.2},${cy + a} ${X + p.w - 0.15},${cy}`
          : `${X + a * 1.2},${cy - a} ${X + a * 1.2},${cy + a} ${X + 0.15},${cy}`;
        if (blankIds?.has(p.itemId)) {
          return (
            <g key={i}>
              <rect x={X} y={Y} width={p.w} height={p.h} fill="url(#gang-hatch)" stroke="hsl(var(--muted-foreground))" strokeWidth={0.1} strokeDasharray="0.4 0.2" />
              {!small && (
                <>
                  <text x={cx} y={cy - t * 0.6} fontSize={t} textAnchor="middle" dominantBaseline="middle" fill="hsl(var(--foreground))" fontWeight={700}>{row?.item.name || `কাজ ${n + 1}`} — পিছন ফাঁকা</text>
                  <text x={cx} y={cy + t * 0.8} fontSize={t * 0.8} textAnchor="middle" dominantBaseline="middle" fill="hsl(var(--muted-foreground))">(এক পাশের কাজ)</text>
                </>
              )}
            </g>
          );
        }
        return (
          <g key={i} onClick={onCellClick ? () => onCellClick(p.itemId) : undefined} style={onCellClick ? { cursor: "pointer" } : undefined}>
            <rect x={X} y={Y} width={p.w} height={p.h} fill={GANG_COLORS[n % GANG_COLORS.length]} fillOpacity={surplus ? 0.17 : isB ? 0.15 : 0.35} stroke={GANG_COLORS[n % GANG_COLORS.length]} strokeWidth={surplus ? 0.16 : 0.1} strokeDasharray={surplus ? "0.3 0.16" : isB ? "0.4 0.2" : undefined} />
            {head && <polygon points={head} fill="hsl(var(--foreground))" opacity={0.6} />}
            {!small && (
              <>
                <text x={cx} y={cy - t * 0.6} fontSize={t} textAnchor="middle" dominantBaseline="middle" fill="hsl(var(--foreground))" fontWeight={700}>{row?.item.name || `কাজ ${n + 1}`}{surplus ? " +" : ""}{p.side ? (isB ? " — পিছন" : " — সামনে") : ""}</text>
                <text x={cx} y={cy + t * 0.8} fontSize={t * 0.8} textAnchor="middle" dominantBaseline="middle" fill="hsl(var(--muted-foreground))">{p.side ? `${p.pair ?? ""}${p.side} · ` : ""}{fmt(p.w)}×{fmt(p.h)}</text>
              </>
            )}
          </g>
        );
      })}
      {turnLine && (
        <g>
          <line x1={area.x + area.w / 2} y1={0} x2={area.x + area.w / 2} y2={sheetH} stroke="hsl(var(--destructive))" strokeWidth={0.12} strokeDasharray="0.5 0.3" />
          {!small && <text x={area.x + area.w / 2} y={sheetH - fs * 0.6} fontSize={fs * 0.9} textAnchor="middle" fill="hsl(var(--destructive))" fontWeight={700}>এখানে উল্টাবেন / কাটবেন</text>}
        </g>
      )}
      {tumbleLine && (
        <g>
          <line x1={0} y1={area.y + area.h / 2} x2={sheetW} y2={area.y + area.h / 2} stroke="hsl(var(--destructive))" strokeWidth={0.12} strokeDasharray="0.5 0.3" />
          {!small && <text x={sheetW / 2} y={area.y + area.h / 2 - fs * 0.4} fontSize={fs * 0.9} textAnchor="middle" fill="hsl(var(--destructive))" fontWeight={700}>এখানে উপর-নিচে উল্টাবেন / কাটবেন</text>}
        </g>
      )}
    </svg>
  );
}
