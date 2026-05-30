import type { SingleJobLayout } from "@/lib/plan/layout";
import { useI18n } from "@/lib/i18n";

export default function JobLayoutDiagram({ layout, label }: { layout: SingleJobLayout; label?: string }) {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const maxW = 480;
  const maxH = 280;
  const scale = Math.min(maxW / layout.sheetW, maxH / layout.sheetH);
  const w = layout.sheetW * scale;
  const h = layout.sheetH * scale;

  return (
    <div className="flex flex-col items-center gap-2">
      <svg
        width={w + 24}
        height={h + 24}
        viewBox={`0 0 ${w + 24} ${h + 24}`}
        className="max-w-full"
      >
        <g transform="translate(12, 12)">
          {/* sheet */}
          <rect
            x={0} y={0} width={w} height={h}
            fill="hsl(var(--background))"
            stroke="hsl(var(--foreground) / 0.6)"
            strokeWidth={1}
          />
          {/* gripper */}
          <rect
            x={0} y={0} width={w} height={layout.gripper * scale}
            fill="hsl(var(--muted-foreground) / 0.2)"
          />
          <text x={4} y={layout.gripper * scale - 2} fontSize={8} fill="hsl(var(--muted-foreground))" fontFamily="ui-monospace, monospace">
            GRIPPER {layout.gripper}mm
          </text>
          {/* placements */}
          {layout.rects.map((r, i) => (
            <g key={i}>
              <rect
                x={r.x * scale}
                y={r.y * scale}
                width={r.w * scale}
                height={r.h * scale}
                fill={layout.color}
                fillOpacity={0.28}
                stroke={layout.color}
                strokeWidth={0.8}
              />
              {r.w * scale > 36 && r.h * scale > 18 && (
                <text
                  x={r.x * scale + (r.w * scale) / 2}
                  y={r.y * scale + (r.h * scale) / 2}
                  fontSize={9}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="hsl(var(--foreground))"
                  fontFamily="ui-monospace, monospace"
                >
                  {i + 1}
                </text>
              )}
            </g>
          ))}
        </g>
      </svg>
      <p className="text-[11px] text-muted-foreground text-center">
        {label ?? (bn ? `প্রতি শিটে ${layout.ups} পিস` : `${layout.ups} ups per sheet`)}
      </p>
    </div>
  );
}
