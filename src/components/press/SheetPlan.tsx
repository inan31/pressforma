// Read-only visuals:
//  left  — full sheet cut into machine-fit pieces (+ waste)
//  right — the one piece that goes into the press, with products laid on it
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
  gap: number;
  machineW: number;
  machineH: number;
  upsPerPiece: number;
  wastePct: number;
  bn: boolean;
  mode?: "single" | "b2b" | "wt";
}

const bnOr = (bn: boolean, b: string, e: string) => (bn ? b : e);
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100));

export default function SheetPlan(p: Props) {
  return (
    <div className="space-y-2">
      <div className="grid gap-3 md:grid-cols-2">
        <FullSheet {...p} />
        <PressPiece {...p} />
      </div>
      {p.mode === "b2b" && (
        <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-[11px] font-semibold">
          {bnOr(p.bn, "ব্যাক টু ব্যাক: প্রথমে সামনের প্লেটে সব টুকরা ছাপা → কাগজ উল্টে পিছনের আলাদা প্লেটে আবার ছাপা। একই কাগজ মেশিনে ২ বার যায়।", "Back-to-back: print all pieces with front plates → turn over, print with separate back plates. Each sheet runs twice.")}
        </p>
      )}
      {p.mode === "wt" && (
        <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-[11px] font-semibold">
          {bnOr(p.bn, "ওয়ার্ক অ্যান্ড টার্ন: একই প্লেটে A (সামনে) আর B (পিছনে) পাশাপাশি। ছাপার পর কাগজ উল্টে একই প্লেটে আবার ছাপা, পরে মাঝ বরাবর কাটা। কাগজ মেশিনে ২ বার যায়, প্লেট অর্ধেক।", "Work & turn: A (front) and B (back) side by side on one plate. Print, turn the sheet, print again with the same plates, then cut in the middle. Each sheet runs twice, half the plates.")}
        </p>
      )}
    </div>
  );
}

/* ── Left: full sheet → parts ─────────────────────────────────────────── */
function FullSheet(p: Props) {
  const S = 220 / Math.max(p.sheetW, p.sheetH, 1);
  const sw = p.sheetW * S;
  const sh = p.sheetH * S;
  const gw = p.pieceW * S;
  const gh = p.pieceH * S;

  const pieces = [];
  for (let r = 0; r < Math.min(p.cutsY, 40); r++) {
    for (let c = 0; c < Math.min(p.cutsX, 40); c++) {
      const first = r === 0 && c === 0;
      pieces.push(
        <rect
          key={`p${r}-${c}`}
          x={c * gw}
          y={r * gh}
          width={gw - 0.5}
          height={gh - 0.5}
          className={first ? "fill-primary/25 stroke-primary" : "fill-primary/10 stroke-destructive"}
          strokeWidth={first ? 1.2 : 0.7}
          strokeDasharray={first ? undefined : "3 2"}
        />
      );
    }
  }

  const usedW = Math.min(p.cutsX * gw, sw);
  const usedH = Math.min(p.cutsY * gh, sh);

  return (
    <figure className="rounded-lg border border-border bg-background p-3">
      <div className="mb-2 text-[11px] font-semibold text-foreground">
        {bnOr(p.bn, "ফুল শিট কয় টুকরা", "Full sheet into parts")}
      </div>
      <svg viewBox={`-14 -14 ${sw + 20} ${sh + 20}`} className="w-full">
        <rect x={0} y={0} width={sw} height={sh} className="fill-muted/50 stroke-foreground/40" strokeWidth={0.8} />
        {/* leftover / waste of the full sheet */}
        {usedW < sw - 0.2 && (
          <rect x={usedW} y={0} width={sw - usedW} height={sh} className="fill-foreground/10" />
        )}
        {usedH < sh - 0.2 && (
          <rect x={0} y={usedH} width={usedW} height={sh - usedH} className="fill-foreground/10" />
        )}
        {pieces}
        <text x={sw / 2} y={-5} textAnchor="middle" fontSize={7} className="fill-muted-foreground" fontWeight={600}>
          {fmt(p.sheetW)}″
        </text>
        <text
          x={-5}
          y={sh / 2}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={7}
          className="fill-muted-foreground"
          fontWeight={600}
          transform={`rotate(-90 -5 ${sh / 2})`}
        >
          {fmt(p.sheetH)}″
        </text>
      </svg>
      <figcaption className="mt-2 text-center text-[11px] text-muted-foreground">
        {bnOr(
          p.bn,
          `ফুল শিট ${fmt(p.sheetW)}×${fmt(p.sheetH)}" → ${p.cutsX}×${p.cutsY} = ${p.cutsX * p.cutsY} টুকরা (${fmt(p.pieceW)}×${fmt(p.pieceH)}")`,
          `Full sheet ${fmt(p.sheetW)}×${fmt(p.sheetH)}" → ${p.cutsX}×${p.cutsY} = ${p.cutsX * p.cutsY} parts (${fmt(p.pieceW)}×${fmt(p.pieceH)}")`
        )}
      </figcaption>
    </figure>
  );
}

/* ── Right: the piece that enters the press ───────────────────────────── */
function PressPiece(p: Props) {
  // Feed the piece the way it actually enters the press.
  const fitsAsIs = p.pieceW <= p.machineW && p.pieceH <= p.machineH;
  const fitsTurned = p.pieceH <= p.machineW && p.pieceW <= p.machineH;
  const turn = !fitsAsIs && fitsTurned;
  const fits = fitsAsIs || fitsTurned;

  const PW = turn ? p.pieceH : p.pieceW;
  const PH = turn ? p.pieceW : p.pieceH;

  // product footprint on the piece (already includes engine's rotation choice)
  let uw = p.rotated ? p.prodH : p.prodW;
  let uh = p.rotated ? p.prodW : p.prodH;
  let cols = p.cols;
  let rows = p.rows;
  if (turn) {
    [uw, uh] = [uh, uw];
    [cols, rows] = [rows, cols];
  }

  const P = 220 / Math.max(PW, PH, 1);
  const pw = PW * P;
  const ph = PH * P;
  const w = uw * P;
  const h = uh * P;
  const g = p.gap * P;
  const ox = p.margin * P;
  const oy = (p.gripper + p.margin) * P;

  const capCols = Math.min(cols, 60);
  const capRows = Math.min(rows, 60);
  const showLabel = w > 26 && h > 14;
  const cells = [];
  for (let r = 0; r < capRows; r++) {
    for (let c = 0; c < capCols; c++) {
      const x = ox + c * (w + g);
      const y = oy + r * (h + g);
      const half = Math.floor((capCols >= 2 ? capCols : capRows) / 2);
      const isB = p.mode === "wt" && (capCols >= 2 ? c >= capCols - half : r >= capRows - half) && half > 0;
      const empty = p.mode === "wt" && (capCols >= 2 ? capCols % 2 === 1 && c === half : capRows % 2 === 1 && r === half);
      const tag = p.mode === "wt" ? (empty ? "—" : isB ? "B" : "A") : null;
      cells.push(
        <g key={`${r}-${c}`}>
          <rect
            x={x}
            y={y}
            width={Math.max(0.5, w - 0.3)}
            height={Math.max(0.5, h - 0.3)}
            className={empty ? "fill-muted stroke-destructive/60" : isB ? "fill-accent/40 stroke-accent" : "fill-primary/25 stroke-primary/70"}
            strokeWidth={0.5}
          />
          {showLabel && (
            <text
              x={x + w / 2}
              y={y + h / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={Math.min(6, h * 0.28)}
              className="fill-foreground"
              fontWeight={600}
            >
              {tag ? `${tag} · ` : ""}{fmt(p.prodW)}×{fmt(p.prodH)}″
            </text>
          )}
        </g>
      );
    }
  }

  const blockW = capCols > 0 ? capCols * w + (capCols - 1) * g : 0;
  const blockH = capRows > 0 ? capRows * h + (capRows - 1) * g : 0;

  return (
    <figure className="rounded-lg border border-border bg-background p-3">
      <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <span className="text-[11px] font-semibold text-foreground">
          {bnOr(p.bn, "মেশিনে ঢুকবে এই টুকরা", "This part enters the press")}
        </span>
        <span className="text-[10px] text-muted-foreground">
          {fmt(PW)}×{fmt(PH)}″ · {bnOr(p.bn, "মেশিন", "press")} {fmt(p.machineW)}×{fmt(p.machineH)}″
        </span>
        {turn && (
          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
            {bnOr(p.bn, "ঘুরিয়ে ঢুকবে", "fed turned")}
          </span>
        )}
      </div>

      <svg viewBox={`-14 -14 ${pw + 20} ${ph + 20}`} className="w-full">
        <rect x={0} y={0} width={pw} height={ph} className="fill-muted/50 stroke-foreground/40" strokeWidth={0.8} />

        {/* unused area of the piece */}
        <rect x={ox + blockW} y={0} width={Math.max(0, pw - ox - blockW)} height={ph} className="fill-foreground/10" />
        <rect x={0} y={oy + blockH} width={ox + blockW} height={Math.max(0, ph - oy - blockH)} className="fill-foreground/10" />

        {/* gripper strip */}
        {p.gripper > 0 && (
          <>
            <rect x={0} y={0} width={pw} height={p.gripper * P} className="fill-destructive/15 stroke-destructive/40" strokeWidth={0.4} />
            <text x={pw / 2} y={Math.max(3, (p.gripper * P) / 2)} textAnchor="middle" dominantBaseline="middle" fontSize={4} className="fill-destructive" fontWeight={600}>
              {bnOr(p.bn, "গ্রিপার", "gripper")} {fmt(p.gripper)}″
            </text>
          </>
        )}

        {/* margin guide */}
        {p.margin > 0 && (
          <rect
            x={ox}
            y={oy}
            width={Math.max(0, pw - 2 * ox)}
            height={Math.max(0, ph - oy - ox)}
            fill="none"
            className="stroke-foreground/40"
            strokeWidth={0.4}
            strokeDasharray="2 2"
          />
        )}

        {cells}

        <text x={pw / 2} y={-5} textAnchor="middle" fontSize={7} className="fill-muted-foreground" fontWeight={600}>
          {fmt(PW)}″
        </text>
        <text
          x={-5}
          y={ph / 2}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={7}
          className="fill-muted-foreground"
          fontWeight={600}
          transform={`rotate(-90 -5 ${ph / 2})`}
        >
          {fmt(PH)}″
        </text>
      </svg>

      <figcaption className="mt-2 text-center text-[11px] text-muted-foreground">
        {bnOr(
          p.bn,
          `এক টুকরা ${fmt(PW)}×${fmt(PH)}" — ${cols}×${rows} = ${p.upsPerPiece} পিস · বাদ ${Math.round(p.wastePct)}%`,
          `One part ${fmt(PW)}×${fmt(PH)}" — ${cols}×${rows} = ${p.upsPerPiece} pcs · waste ${Math.round(p.wastePct)}%`
        )}
      </figcaption>

      {!fits && (
        <p className="mt-1 rounded-md bg-destructive/10 px-2 py-1 text-center text-[11px] font-semibold text-destructive">
          {bnOr(p.bn, "এই টুকরা মেশিনে ঢুকবে না", "This part does not fit the press")}
        </p>
      )}
    </figure>
  );
}
