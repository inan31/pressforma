// Read-only visual: full sheet cut pieces (+ waste) and how products sit on one piece.
interface Props {
  sheetW: number;
  sheetH: number;
  cutsX: number;
  cutsY: number;
  pieceW: number;
  pieceH: number;
  cols: number;
  rows: number;
  prodW: number;
  prodH: number;
  rotated: boolean;
  gripper: number;
  margin: number;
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
        <rect key={`${r}-${c}`} x={ox + c * w} y={oy + r * h} width={w - 0.4} height={h - 0.4}
          className="fill-primary/20 stroke-primary/60" strokeWidth={0.4} />
      );
    }
  }

  const gw = p.pieceW * S;
  const gh = p.pieceH * S;
  const pieces = [];
  for (let r = 0; r < Math.min(p.cutsY, 40); r++) {
    for (let c = 0; c < Math.min(p.cutsX, 40); c++) {
      pieces.push(
        <rect key={`p${r}-${c}`} x={c * gw} y={r * gh} width={gw - 0.5} height={gh - 0.5}
          className="fill-primary/15 stroke-destructive" strokeWidth={0.7} strokeDasharray="3 2" />
      );
    }
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      <figure className="rounded-lg border border-border bg-background p-3">
        <svg viewBox={`-2 -2 ${sw + 4} ${sh + 4}`} className="w-full">
          <rect x={0} y={0} width={sw} height={sh} className="fill-muted/40 stroke-foreground/40" strokeWidth={0.8} />
          {pieces}
        </svg>
        <figcaption className="mt-2 text-[11px] text-muted-foreground text-center">
          {bnOr(
            p.bn,
            `ফুল শিট ${p.sheetW}×${p.sheetH}" → ${p.cutsX}×${p.cutsY} = ${p.cutsX * p.cutsY} টুকরা (${p.pieceW}×${p.pieceH}")`,
            `Full sheet ${p.sheetW}×${p.sheetH}" → ${p.cutsX}×${p.cutsY} = ${p.cutsX * p.cutsY} parts (${p.pieceW}×${p.pieceH}")`
          )}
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
