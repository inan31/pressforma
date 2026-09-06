// Read-only visual: full sheet cut lines + how products sit on one cut piece.
interface Props {
  sheetW: number;
  sheetH: number;
  nx: number;
  ny: number;
  pieceW: number;
  pieceH: number;
  cols: number;
  rows: number;
  prodW: number;
  prodH: number;
  rotated: boolean;
  gripper: number;
  margin: number;
  round?: boolean;
  bn: boolean;
}

export default function SheetPlan(p: Props) {
  const S = 220 / Math.max(p.sheetW, p.sheetH);
  const sw = p.sheetW * S;
  const sh = p.sheetH * S;

  const P = 220 / Math.max(p.pieceW, p.pieceH);
  const pw = p.pieceW * P;
  const ph = p.pieceH * P;
  const w = (p.rotated ? p.prodH : p.prodW) * P;
  const h = (p.rotated ? p.prodW : p.prodH) * P;
  const ox = p.margin * P;
  const oy = (p.gripper + p.margin) * P;

  const cells = [];
  for (let r = 0; r < Math.min(p.rows, 60); r++) {
    for (let c = 0; c < Math.min(p.cols, 60); c++) {
      cells.push(
        p.round ? (
          <circle key={`${r}-${c}`} cx={ox + c * w + w / 2} cy={oy + r * h + h / 2} r={Math.min(w, h) / 2 - 0.3}
            className="fill-primary/25 stroke-primary/60" strokeWidth={0.4} />
        ) : (
          <rect key={`${r}-${c}`} x={ox + c * w} y={oy + r * h} width={w - 0.4} height={h - 0.4}
            className="fill-primary/20 stroke-primary/60" strokeWidth={0.4} />
        )
      );
    }
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      <figure className="rounded-lg border border-border bg-background p-3">
        <svg viewBox={`-2 -2 ${sw + 4} ${sh + 4}`} className="w-full">
          <rect x={0} y={0} width={sw} height={sh} className="fill-muted/40 stroke-foreground/40" strokeWidth={0.8} />
          {Array.from({ length: p.nx - 1 }, (_, i) => (
            <line key={`v${i}`} x1={((i + 1) * sw) / p.nx} y1={0} x2={((i + 1) * sw) / p.nx} y2={sh}
              className="stroke-destructive" strokeWidth={0.8} strokeDasharray="3 2" />
          ))}
          {Array.from({ length: p.ny - 1 }, (_, i) => (
            <line key={`h${i}`} x1={0} y1={((i + 1) * sh) / p.ny} x2={sw} y2={((i + 1) * sh) / p.ny}
              className="stroke-destructive" strokeWidth={0.8} strokeDasharray="3 2" />
          ))}
        </svg>
        <figcaption className="mt-2 text-[11px] text-muted-foreground text-center">
          {bnOr(p.bn, `ফুল শিট ${p.sheetW}×${p.sheetH}" → ${p.nx * p.ny} টুকরা`, `Full sheet ${p.sheetW}×${p.sheetH}" → ${p.nx * p.ny} parts`)}
        </figcaption>
      </figure>

      <figure className="rounded-lg border border-border bg-background p-3">
        <svg viewBox={`-2 -2 ${pw + 4} ${ph + 4}`} className="w-full">
          <rect x={0} y={0} width={pw} height={ph} className="fill-muted/40 stroke-foreground/40" strokeWidth={0.8} />
          {p.gripper > 0 && (
            <rect x={0} y={0} width={pw} height={p.gripper * P} className="fill-destructive/15 stroke-destructive/40" strokeWidth={0.4} />
          )}
          {cells}
        </svg>
        <figcaption className="mt-2 text-[11px] text-muted-foreground text-center">
          {bnOr(p.bn, `এক টুকরা ${p.pieceW}×${p.pieceH}" — ${p.cols}×${p.rows} = ${p.cols * p.rows} পিস`, `One part ${p.pieceW}×${p.pieceH}" — ${p.cols}×${p.rows} = ${p.cols * p.rows} pcs`)}
        </figcaption>
      </figure>
    </div>
  );
}

const bnOr = (bn: boolean, b: string, e: string) => (bn ? b : e);
