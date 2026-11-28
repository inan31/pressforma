import type { DielineResult } from "@/lib/ai/estimator/dielines";
import type { DimUnit } from "@/lib/ai/estimator/schema";
import { fmtDim, fromInches } from "@/lib/ai/estimator/normalize";

type Props = { dieline: DielineResult; unit: DimUnit };

export default function DielineSvg({ dieline, unit }: Props) {
  const { flatW, flatH, panels, productType, partsPerProduct } = dieline;
  if (productType !== "shopping_bag" && productType !== "tuck_box" && productType !== "autolock_box") {
    return null;
  }

  const padL = 20;
  const padT = 40;
  const padR = 148;
  const padB = 30;
  const maxDrawW = 420;
  const maxDrawH = 240;
  const scale = Math.min(maxDrawW / Math.max(flatW, 0.1), maxDrawH / Math.max(flatH, 0.1));
  const drawW = flatW * scale;
  const drawH = flatH * scale;
  const vbW = drawW + padL + padR;
  const vbH = drawH + padT + padB;

  const sx = (v: number) => padL + v * scale;
  const sy = (v: number) => padT + v * scale;
  const f = (v: number) => `${fromInches(v, unit)}`;
  const fu = (v: number) => fmtDim(v, unit);

  // Horizontal columns across flatW
  const cols: { label: string; w: number; kind: "body" | "side" | "glue"; idxInBody?: number }[] = [];
  if (productType === "shopping_bag" && partsPerProduct === 2) {
    cols.push(
      { label: "Body", w: panels.d1, kind: "body", idxInBody: 0 },
      { label: "Gusset", w: panels.d3, kind: "side" },
      { label: "Pasting", w: panels.glueFlap, kind: "glue" },
    );
  } else if (productType === "shopping_bag") {
    cols.push(
      { label: "Front", w: panels.d1, kind: "body", idxInBody: 0 },
      { label: "Gusset", w: panels.d3, kind: "side" },
      { label: "Back", w: panels.d1, kind: "body", idxInBody: 1 },
      { label: "Gusset", w: panels.d3, kind: "side" },
      { label: "Pasting", w: panels.glueFlap, kind: "glue" },
    );
  } else {
    cols.push(
      { label: "Front", w: panels.d1, kind: "body", idxInBody: 0 },
      { label: "Side", w: panels.d2, kind: "side" },
      { label: "Back", w: panels.d1, kind: "body", idxInBody: 1 },
      { label: "Side", w: panels.d2, kind: "side" },
      { label: "Pasting", w: panels.glueFlap, kind: "glue" },
    );
  }

  const topH = panels.topBand;
  const bodyH = productType === "shopping_bag" ? panels.d2 : panels.d3;
  const botH = panels.bottomBand;
  const bodyY = topH;
  const botY = topH + bodyH;
  const isBox = productType === "tuck_box" || productType === "autolock_box";
  const lipH = isBox ? panels.tuckFlap : 0;
  const lidH = isBox ? Math.max(0, topH - lipH) : 0;
  const dustH = isBox ? Math.min(panels.dustFlap, topH) : 0;

  let xCursor = 0;
  const colBoxes = cols.map((c) => {
    const x = xCursor;
    xCursor += c.w;
    return { ...c, x };
  });

  // Right-side vertical height callout bands (in inch coordinates)
  type VBand = { y1: number; y2: number; label: string; accent?: boolean };
  const vBands: VBand[] = [];
  if (productType === "shopping_bag") {
    vBands.push(
      { y1: 0, y2: topH, label: `Top Fold: ${fu(topH)}`, accent: true },
      { y1: bodyY, y2: botY, label: `Body H: ${fu(bodyH)}` },
      { y1: botY, y2: flatH, label: `Bottom Lock: ${fu(botH)}`, accent: true },
    );
  } else if (productType === "tuck_box") {
    vBands.push(
      { y1: 0, y2: lipH, label: `Top Lip: ${fu(lipH)}`, accent: true },
      { y1: lipH, y2: topH, label: `Top Lid: ${fu(lidH)}` },
      { y1: bodyY, y2: botY, label: `Body H: ${fu(bodyH)}` },
      { y1: botY, y2: botY + lidH, label: `Bot Lid: ${fu(lidH)}` },
      { y1: botY + lidH, y2: flatH, label: `Bot Lip: ${fu(lipH)}`, accent: true },
    );
  } else {
    vBands.push(
      { y1: 0, y2: lipH, label: `Top Lip: ${fu(lipH)}`, accent: true },
      { y1: lipH, y2: topH, label: `Top Lid: ${fu(lidH)}` },
      { y1: bodyY, y2: botY, label: `Body H: ${fu(bodyH)}` },
      { y1: botY, y2: flatH, label: `Auto-Lock: ${fu(botH)}`, accent: true },
    );
  }

  // Space out callout Y positions so labels never collide
  const calloutYs: number[] = [];
  vBands.forEach((b, i) => {
    let y = sy((b.y1 + b.y2) / 2);
    if (i > 0 && y < calloutYs[i - 1] + 14) y = calloutYs[i - 1] + 14;
    calloutYs.push(y);
  });
  const pasteCol = colBoxes.find((c) => c.kind === "glue");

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
        className="mx-auto block h-auto max-h-72 w-full"
        role="img"
        aria-label={`Open flat dieline ${fmtDim(flatW, unit)} by ${fmtDim(flatH, unit)}`}
      >
        {isBox && (
          <rect
            x={sx(0)}
            y={sy(0)}
            width={drawW}
            height={drawH}
            fill="none"
            stroke="hsl(var(--muted-foreground))"
            strokeWidth={0.75}
            strokeDasharray="2 3"
            opacity={0.45}
          />
        )}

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
              stroke={isBox ? "hsl(var(--destructive))" : "none"}
              strokeWidth={isBox ? 1.1 : 0}
            />
            {/* Shopping bag top fold & bottom lock */}
            {productType === "shopping_bag" && topH > 0 && (
              <rect
                x={sx(c.x)}
                y={sy(0)}
                width={c.w * scale}
                height={topH * scale}
                className={c.kind === "glue" ? "fill-destructive/20" : "fill-destructive/15"}
              />
            )}
            {productType === "shopping_bag" && botH > 0 && (
              <rect
                x={sx(c.x)}
                y={sy(botY)}
                width={c.w * scale}
                height={botH * scale}
                className={c.kind === "glue" ? "fill-destructive/20" : "fill-destructive/15"}
              />
            )}

            {/* Box TOP flaps: Top Lid + Top Tuck Lip on Back panel, Dust Flaps on Sides */}
            {isBox && c.kind === "body" && c.idxInBody === 1 && (
              <>
                <rect
                  x={sx(c.x)}
                  y={sy(lipH)}
                  width={c.w * scale}
                  height={lidH * scale}
                  className="fill-primary/15"
                  stroke="hsl(var(--destructive))"
                  strokeWidth={1.3}
                />
                <rect
                  x={sx(c.x) + 1.5}
                  y={sy(0)}
                  width={Math.max(2, c.w * scale - 3)}
                  height={lipH * scale}
                  rx={Math.min(5, lipH * scale * 0.45)}
                  className="fill-destructive/20"
                  stroke="hsl(var(--destructive))"
                  strokeWidth={1.3}
                />
                <line
                  x1={sx(c.x)}
                  y1={sy(lipH)}
                  x2={sx(c.x + c.w)}
                  y2={sy(lipH)}
                  stroke="hsl(var(--success))"
                  strokeWidth={1.3}
                  strokeDasharray="4 3"
                />
              </>
            )}
            {isBox && c.kind === "side" && dustH > 0 && (
              <rect
                x={sx(c.x) + 1}
                y={sy(bodyY - dustH)}
                width={Math.max(2, c.w * scale - 2)}
                height={dustH * scale}
                className="fill-accent/20"
                stroke="hsl(var(--destructive))"
                strokeWidth={1.1}
              />
            )}

            {/* Tuck Box BOTTOM flaps: Bottom Lid + Bottom Lip on Front panel, Dust Flaps on Sides */}
            {productType === "tuck_box" && c.kind === "body" && c.idxInBody === 0 && (
              <>
                <rect
                  x={sx(c.x)}
                  y={sy(botY)}
                  width={c.w * scale}
                  height={lidH * scale}
                  className="fill-primary/15"
                  stroke="hsl(var(--destructive))"
                  strokeWidth={1.3}
                />
                <rect
                  x={sx(c.x) + 1.5}
                  y={sy(botY + lidH)}
                  width={Math.max(2, c.w * scale - 3)}
                  height={lipH * scale}
                  rx={Math.min(5, lipH * scale * 0.45)}
                  className="fill-destructive/20"
                  stroke="hsl(var(--destructive))"
                  strokeWidth={1.3}
                />
                <line
                  x1={sx(c.x)}
                  y1={sy(botY + lidH)}
                  x2={sx(c.x + c.w)}
                  y2={sy(botY + lidH)}
                  stroke="hsl(var(--success))"
                  strokeWidth={1.3}
                  strokeDasharray="4 3"
                />
              </>
            )}
            {productType === "tuck_box" && c.kind === "side" && dustH > 0 && (
              <rect
                x={sx(c.x) + 1}
                y={sy(botY)}
                width={Math.max(2, c.w * scale - 2)}
                height={dustH * scale}
                className="fill-accent/20"
                stroke="hsl(var(--destructive))"
                strokeWidth={1.1}
              />
            )}

            {/* Auto-Lock Box BOTTOM flaps with 45-degree lock creases */}
            {productType === "autolock_box" && botH > 0 && c.kind !== "glue" && (
              <>
                <rect
                  x={sx(c.x)}
                  y={sy(botY)}
                  width={c.w * scale}
                  height={botH * scale}
                  className="fill-destructive/15"
                  stroke="hsl(var(--destructive))"
                  strokeWidth={1.2}
                />
                <line
                  x1={sx(c.x)}
                  y1={sy(botY)}
                  x2={sx(c.x + c.w)}
                  y2={sy(flatH)}
                  stroke="hsl(var(--success))"
                  strokeWidth={1.2}
                  strokeDasharray="3 2"
                />
              </>
            )}

            {/* Vertical crease lines */}
            {idx > 0 && (
              <line
                x1={sx(c.x)}
                y1={sy(productType === "shopping_bag" ? 0 : bodyY)}
                x2={sx(c.x)}
                y2={sy(productType === "shopping_bag" ? flatH : botY)}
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
            {/* Column width tick above drawing */}
            {c.kind !== "glue" && c.w * scale > 18 && (
              <text
                x={sx(c.x + c.w / 2)}
                y={padT - 5}
                textAnchor="middle"
                className="fill-muted-foreground text-[8.5px] font-medium"
              >
                {f(c.w)}
              </text>
            )}
            {/* Panel text */}
            {c.kind !== "glue" && c.w * scale > 26 && (
              <text
                x={sx(c.x + c.w / 2)}
                y={sy(bodyY + bodyH / 2) - 3}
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
            {c.kind !== "glue" && c.w * scale > 22 && (
              <text
                x={sx(c.x + c.w / 2)}
                y={sy(bodyY + bodyH / 2) + 8}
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
            x2={sx(productType === "shopping_bag" ? flatW : flatW - panels.glueFlap)}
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
            x2={sx(productType === "shopping_bag" ? flatW : flatW - panels.glueFlap)}
            y2={sy(botY)}
            stroke="hsl(var(--success))"
            strokeWidth={1.4}
            strokeDasharray="4 3"
          />
        )}

        {/* Outer cutting rectangle for shopping bag */}
        {productType === "shopping_bag" && (
          <rect
            x={sx(0)}
            y={sy(0)}
            width={drawW}
            height={drawH}
            fill="none"
            stroke="hsl(var(--destructive))"
            strokeWidth={1.8}
          />
        )}

        {/* Overall width dimension label */}
        <text
          x={sx(flatW / 2)}
          y={14}
          textAnchor="middle"
          className="fill-destructive text-[10px] font-bold"
        >
          Flat W: {fmtDim(flatW, unit)}
        </text>

        {/* Side pasting / glue flap callout */}
        {pasteCol && panels.glueFlap > 0 && (
          <g>
            <line
              x1={sx(pasteCol.x + pasteCol.w / 2)}
              y1={sy(productType === "shopping_bag" ? flatH : botY)}
              x2={sx(pasteCol.x + pasteCol.w / 2)}
              y2={sy(flatH) + 12}
              stroke="hsl(var(--destructive))"
              strokeWidth={1}
            />
            <text
              x={sx(pasteCol.x + pasteCol.w / 2)}
              y={sy(flatH) + 23}
              textAnchor="end"
              className="fill-destructive text-[9px] font-semibold"
            >
              Pasting: {fu(panels.glueFlap)}
            </text>
          </g>
        )}

        {/* Right-side vertical breakdown callouts for every layer */}
        {vBands.map((b, i) => {
          const midY = sy((b.y1 + b.y2) / 2);
          const labelY = calloutYs[i];
          const xEdge = sx(flatW);
          return (
            <g key={i}>
              <line
                x1={xEdge + 3}
                y1={sy(b.y1) + 1}
                x2={xEdge + 3}
                y2={sy(b.y2) - 1}
                stroke={b.accent ? "hsl(var(--destructive))" : "hsl(var(--muted-foreground))"}
                strokeWidth={1.3}
              />
              <line
                x1={xEdge + 3}
                y1={midY}
                x2={xEdge + 12}
                y2={labelY}
                stroke={b.accent ? "hsl(var(--destructive))" : "hsl(var(--muted-foreground))"}
                strokeWidth={0.9}
              />
              <text
                x={xEdge + 15}
                y={labelY}
                dominantBaseline="middle"
                className={b.accent ? "fill-destructive text-[9px] font-bold" : "fill-foreground text-[9px] font-medium"}
              >
                {b.label}
              </text>
            </g>
          );
        })}

        {/* Total Flat Height callout */}
        <text
          x={sx(flatW) + 15}
          y={Math.max((calloutYs[calloutYs.length - 1] ?? sy(flatH)) + 16, sy(flatH) + 10)}
          className="fill-destructive text-[10px] font-bold"
        >
          Total H: {fmtDim(flatH, unit)}
        </text>
      </svg>
    </div>
  );
}