import { useMemo } from "react";
import { useUnit } from "@/lib/useUnit";
import { formatIn, UNIT_LABEL_SHORT } from "@/lib/units";
import type { CutPlan } from "@/lib/cutting/splitter";

type Props = {
  plan: CutPlan;
  showSheetNumbers?: boolean;
  className?: string;
};

/**
 * SVG visualizer for a CutPlan.
 * Inspired by the user's Illustrator screenshots: alternating shaded tiles,
 * size label on each piece, sheet outline + dimension arrows.
 */
export default function CutDiagram({ plan, showSheetNumbers = true, className }: Props) {
  const { sheetW, sheetH, cols, rows, pieceW, pieceH } = plan;
  const { unit } = useUnit();
  const u = UNIT_LABEL_SHORT[unit];

  // Compute viewBox — preserve aspect ratio, normalize longest side to 100 units
  const { vbW, vbH, pad } = useMemo(() => {
    const maxSide = Math.max(sheetW, sheetH);
    const scale = 100 / maxSide;
    const padInner = 16; // px room for dim labels
    return {
      vbW: sheetW * scale + padInner * 2,
      vbH: sheetH * scale + padInner * 2,
      pad: padInner,
      scale,
    };
  }, [sheetW, sheetH]);

  const scale = 100 / Math.max(sheetW, sheetH);
  const sw = sheetW * scale;
  const sh = sheetH * scale;
  const pw = pieceW * scale;
  const ph = pieceH * scale;

  const pieces: Array<{ x: number; y: number; i: number; shade: number }> = [];
  let idx = 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shade = (r + c) % 2;
      pieces.push({ x: pad + c * pw, y: pad + r * ph, i: idx++, shade });
    }
  }

  const fmt = (n: number) =>
    Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, "");

  const labelFontSize = Math.max(2.4, Math.min(pw, ph) * 0.13);
  const dimFontSize = 3.6;

  return (
    <svg
      viewBox={`0 0 ${vbW} ${vbH}`}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`${plan.pieces} pieces of ${fmt(pieceW)} × ${fmt(pieceH)} inches`}
    >
      {/* Top width dim */}
      <text
        x={pad + sw / 2}
        y={pad - 4}
        textAnchor="middle"
        fontSize={dimFontSize}
        fill="hsl(var(--muted-foreground))"
        fontWeight={600}
      >
        {fmt(sheetW)} {u}
      </text>
      {/* Left height dim */}
      <text
        x={pad - 4}
        y={pad + sh / 2}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={dimFontSize}
        fill="hsl(var(--muted-foreground))"
        fontWeight={600}
        transform={`rotate(-90 ${pad - 4} ${pad + sh / 2})`}
      >
        {fmt(sheetH)} {u}
      </text>

      {/* Pieces */}
      {pieces.map((p) => (
        <g key={p.i}>
          <rect
            x={p.x}
            y={p.y}
            width={pw}
            height={ph}
            fill={p.shade ? "hsl(var(--primary) / 0.35)" : "hsl(var(--primary) / 0.7)"}
            stroke="hsl(var(--background))"
            strokeWidth={0.4}
          />
          <text
            x={p.x + pw / 2}
            y={p.y + ph / 2 - labelFontSize * 0.2}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={labelFontSize}
            fill="hsl(var(--primary-foreground))"
            fontWeight={700}
          >
            {fmt(pieceW)} × {fmt(pieceH)} {u}
          </text>
          {showSheetNumbers && pw > 8 && (
            <text
              x={p.x + pw / 2}
              y={p.y + ph / 2 + labelFontSize}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={labelFontSize * 0.75}
              fill="hsl(var(--primary-foreground) / 0.85)"
              fontWeight={500}
            >
              Sheet-{String(p.i).padStart(2, "0")}
            </text>
          )}
        </g>
      ))}

      {/* Outer outline */}
      <rect
        x={pad}
        y={pad}
        width={sw}
        height={sh}
        fill="none"
        stroke="hsl(var(--foreground))"
        strokeWidth={0.6}
      />
    </svg>
  );
}
