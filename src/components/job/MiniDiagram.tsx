// Stage 4 — slim layout thumbnail. Pure SVG, no tooltips, no labels.
import type { ComboJobResult } from "@/lib/combo";

interface Props {
  sheetW: number;
  sheetH: number;
  gripper: number;
  perJob: ComboJobResult[];
  height?: number;
}

export default function MiniDiagram({
  sheetW,
  sheetH,
  gripper,
  perJob,
  height = 90,
}: Props) {
  if (sheetW <= 0 || sheetH <= 0) return null;
  const aspect = sheetW / sheetH;
  const width = Math.round(height * aspect);
  const scaleX = width / sheetW;
  const scaleY = height / sheetH;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height={height}
      preserveAspectRatio="xMidYMid meet"
      className="block"
    >
      {/* sheet */}
      <rect
        x={0}
        y={0}
        width={width}
        height={height}
        fill="hsl(var(--background))"
        stroke="hsl(var(--border))"
        strokeWidth={0.8}
      />
      {/* gripper */}
      {gripper > 0 && (
        <rect
          x={0}
          y={0}
          width={width}
          height={gripper * scaleY}
          fill="hsl(var(--muted))"
          opacity={0.5}
        />
      )}
      {/* placed pieces */}
      {perJob.flatMap((j) =>
        j.rects.map((r, i) => (
          <rect
            key={`${j.job.id}-${i}`}
            x={r.x * scaleX}
            y={r.y * scaleY}
            width={r.w * scaleX}
            height={r.h * scaleY}
            fill={j.job.color}
            opacity={0.85}
            stroke="hsl(var(--background))"
            strokeWidth={0.4}
          />
        )),
      )}
    </svg>
  );
}
