import type { DielineResult } from "@/lib/ai/estimator/dielines";
import type { DimUnit } from "@/lib/ai/estimator/schema";
import { fmtDim, fromInches } from "@/lib/ai/estimator/normalize";

type Props = { dieline: DielineResult; unit: DimUnit };

export default function DielineSvg({ dieline, unit }: Props) {
  const { flatW, flatH, panels, productType, partsPerProduct } = dieline;
  const padL = 28;
  const padT = 26;
  const padR = 64;
  const padB = 26;
  const maxDrawW = 460;
  const maxDrawH = 220;
  const scale = Math.min(maxDrawW / Math.max(flatW, 0.1), maxDrawH / Math.max(flatH, 0.1));
  const drawW = flatW * scale;
  const drawH = flatH * scale;
  const vbW = drawW + padL + padR;
  const vbH = drawH + padT + padB;

  const sx = (v: number) => padL + v * scale;
  const sy = (v: number) => padT + v * scale;
  const f = (v: number) => `${fromInches(v, unit)}`;

  // Horizontal columns across flatW
  const cols: { label: string; w: number; kind: "body" | "side" | "glue" }[] = [];
  if (productType === "flat_print") {
    cols.push({ label: "Print Area", w: panels.d1, kind: "body" });
  } else if (productType === "shopping_bag" && partsPerProduct === 2) {
    cols.push(
      { label: "Body", w: panels.d1, kind: "body" },
      { label: "Gusset", w: panels.d3, kind: "side" },
      { label: "Glue", w: panels.glueFlap, kind: "glue" },
    );
  } else if (productType === "shopping_bag") {
    cols.push(
      { label: "Front", w: panels.d1, kind: "body" },
      { label: "Gusset", w: panels.d3, kind: "side" },
      { label: "Back", w: panels.d1, kind: "body" },
      { label: "Gusset", w: panels.d3, kind: "side" },
      { label: "Glue", w: panels.glueFlap, kind: "glue" },
    );
  } else {
    cols.push(
      { label: "Front", w: panels.d1, kind: "body" },
      { label: "Side", w: panels.d2, kind: "side" },
      { label: "Back", w: panels.d1, kind: "body" },
      { label: "Side", w: panels.d2, kind: "side" },
      { label: "Glue", w: panels.glueFlap, kind: "glue" },
    );
  }

  const topH = panels.topBand;
  const bodyH = productType === "shopping_bag" || productType === "flat_print" ? panels.d2 : panels.d3;
  const botH = panels.bottomBand;
  const bodyY = topH;
  const botY = topH + bodyH;

  let xCursor = 0;
  const colBoxes = cols.map((c) => {
    const x = xCursor;
    xCursor += c.w;
    return { ...c, x };
  });

  return (
    <div className="rounded-xl border border-border bg-background p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-foreground">
          Open Flat Dieline: {fmtDim(flatW, unit)} × {fmtDim(flatH, unit)}
          {partsPerProduct === 2 ? " (×2 parts per bag)" : ""}
        </span>
        <span className="flex items-center gap-3 text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-0.5 w-4 bg-destructive" /> Cutting
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-success" /> Creasing
          </span>
        </span>
      </div>

      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        className="mx-auto block h-auto max-h-64 w-full"
        role="img"
        aria-label={`Open flat dieline ${fmtDim(flatW, unit)} by ${fmtDim(flatH, unit)}`}
      >
        {/* Panel shading */}
        {colBoxes.map((c, idx) => (
          <g key={idx}>
            {/* Main body panel */}
            <rect
              x={sx(c.x)}
              y={sy(bodyY)}
              width={c.w * scale}
              height={bodyH * scale}
              className={
                c.kind === "body"
                  ? "fill-primary/10"
                  : c.kind === "side"
                  ? "fill-accent/15"
                  : "fill-destructive/10"
              }
            />
            {/* Top band */}
            {topH > 0 && c.kind !== "glue" && (
              <rect
                x={sx(c.x)}
                y={sy(0)}
                width={c.w * scale}
                height={topH * scale}
                className={productType === "shopping_bag" ? "fill-destructive/10" : "fill-muted/50"}
              />
            )}
            {/* Bottom band */}
            {botH > 0 && c.kind !== "glue" && (
              <rect
                x={sx(c.x)}
                y={sy(botY)}
                width={c.w * scale}
                height={botH * scale}
                className={productType === "shopping_bag" ? "fill-destructive/10" : "fill-muted/50"}
              />
            )}
            {/* Vertical crease lines */}
            {idx > 0 && (
              <line
                x1={sx(c.x)}
                y1={sy(0)}
                x2={sx(c.x)}
                y2={sy(flatH)}
                stroke="hsl(var(--success))"
                strokeWidth={1.3}
                strokeDasharray="4 3"
              />
            )}
            {/* Gusset center fold line for shopping bag */}
            {productType === "shopping_bag" && c.kind === "side" && (
              <line
                x1={sx(c.x + c.w / 2)}
                y1={sy(0)}
                x2={sx(c.x + c.w / 2)}
                y2={sy(flatH)}
                stroke="hsl(var(--success))"
                strokeWidth={1}
                strokeDasharray="2 3"
              />
            )}
            {/* Auto-lock angled base crease hint */}
            {productType === "autolock_box" && botH > 0 && c.kind !== "glue" && (
              <line
                x1={sx(c.x)}
                y1={sy(botY)}
                x2={sx(c.x + c.w)}
                y2={sy(flatH)}
                stroke="hsl(var(--destructive))"
                strokeWidth={1}
                opacity={0.75}
              />
            )}
            {/* Panel text */}
            {c.w * scale > 26 && (
              <text
                x={sx(c.x + c.w / 2)}
                y={sy(bodyY + bodyH / 2)}
                textAnchor="middle"
                dominantBaseline="middle"
                paintOrder="stroke"
                stroke="hsl(var(--background))"
                strokeWidth={3}
                className="fill-foreground text-[9px] font-semibold"
              >
                {c.label}
              </text>
            )}
            {c.w * scale > 24 && (
              <text
                x={sx(c.x + c.w / 2)}
                y={sy(bodyY + bodyH / 2) + 11}
                textAnchor="middle"
                paintOrder="stroke"
                stroke="hsl(var(--background))"
                strokeWidth={3}
                className="fill-muted-foreground text-[8px]"
              >
                {f(c.w)}
              </text>
            )}
          </g>
        ))}

        {/* Horizontal crease lines (top & bottom bands) */}
        {topH > 0 && (
          <line
            x1={sx(0)}
            y1={sy(bodyY)}
            x2={sx(flatW)}
            y2={sy(bodyY)}
            stroke="hsl(var(--success))"
            strokeWidth={1.4}
            strokeDasharray="4 3"
          />
        )}
        {botH > 0 && (
          <line
            x1={sx(0)}
            y1={sy(botY)}
            x2={sx(flatW)}
            y2={sy(botY)}
            stroke="hsl(var(--success))"
            strokeWidth={1.4}
            strokeDasharray="4 3"
          />
        )}

        {/* Outer cutting rectangle */}
        <rect
          x={sx(0)}
          y={sy(0)}
          width={drawW}
          height={drawH}
          fill="none"
          stroke="hsl(var(--destructive))"
          strokeWidth={1.8}
        />

        {/* Overall width dimension label */}
        <text
          x={sx(flatW / 2)}
          y={padT - 8}
          textAnchor="middle"
          className="fill-destructive text-[10px] font-bold"
        >
          Flat W: {fmtDim(flatW, unit)}
        </text>

        {/* Overall height dimension label */}
        <text
          x={sx(flatW) + 8}
          y={sy(flatH / 2)}
          dominantBaseline="middle"
          className="fill-destructive text-[10px] font-bold"
        >
          H: {fmtDim(flatH, unit)}
        </text>
      </svg>
    </div>
  );
}