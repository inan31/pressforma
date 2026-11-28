// Read-only visuals:
//  left  — full sheet cut into machine-fit pieces (+ waste)
//  right — the one piece that goes into the press, with products laid on it
import { foldLayout, type FoldKind } from "@/lib/press/fold";
import { effectiveUpsForMode, isSamePlateMode, type PrintMode } from "@/lib/press/sides";

interface Props {
  sheetW: number;
  sheetH: number;
  cutsX: number;
  cutsY: number;
  pieceW: number;
  pieceH: number;
  cols: number;
  rows: number;
  /** Single-side mixed fill: leftover strip holds products turned the other way. */
  stripCols?: number;
  stripRows?: number;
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
  mode?: PrintMode;
  foldKind?: FoldKind;
  triFoldStyle?: "roll" | "z";
  foldInset?: number;
}

const bnOr = (bn: boolean, b: string, e: string) => (bn ? b : e);
import { useUnit } from "@/lib/useUnit";
import { formatIn, UNIT_LABEL_SHORT } from "@/lib/units";
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100));
const useFu = () => { const { unit } = useUnit(); const u = UNIT_LABEL_SHORT[unit]; return [(v: number) => formatIn(v, unit), u] as const; };

/** Sellable products per press piece (Work-and-Turn odd middle column or Work-and-Tumble odd middle row is blank). */
const sellable = (p: Props) => (p.mode && isSamePlateMode(p.mode) ? effectiveUpsForMode(p.mode, p.upsPerPiece, p.cols, p.rows) : p.upsPerPiece);
/** Share of the full sheet not used by sellable products — same numbers the price uses. */
export const sheetWastePct = (p: Pick<Props, "sheetW" | "sheetH" | "cutsX" | "cutsY" | "prodW" | "prodH" | "upsPerPiece" | "cols" | "rows" | "mode">) => {
  const area = p.sheetW * p.sheetH;
  if (!(area > 0)) return 0;
  return Math.max(0, Math.round((1 - (sellable(p as Props) * p.cutsX * p.cutsY * p.prodW * p.prodH) / area) * 100));
};

export default function SheetPlan(p: Props) {
  const [fu, u] = useFu();
  return (
    <div className="space-y-2">
      <div className="grid gap-3 md:grid-cols-2">
        <FullSheet {...p} />
        <PressPiece {...p} />
      </div>
      {p.mode !== "single" && <TwoSideLayout {...p} />}
      {p.foldKind && p.foldKind !== "flat" && p.mode !== "single" && <FoldGuide {...p} />}
      {p.mode === "b2b" && (
        <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-[11px] font-semibold">
          {bnOr(p.bn, "Sheetwise (আলাদা প্লেট): প্রথমে সামনের প্লেটে সব টুকরা ছাপা → কাগজ উল্টে (গ্রিপার একই কিনারায়) পিছনের আলাদা প্লেটে আবার ছাপা। 4+4 রঙে মোট 8 প্লেট।", "Sheetwise (separate plates): print all sheets with the front plates, flip side-to-side (same gripper edge), then print with separate back plates. 4+4 colours use 8 plates.")}
        </p>
      )}
      {p.mode === "wt" && (
        <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-[11px] font-semibold">
          {bnOr(p.bn, "Work-and-Turn (এক প্লেট, পাশে উল্টানো): একই প্লেটে A (সামনে) বামে আর B (পিছনে) ডানে। ছাপার পর কাগজ বাম-ডানে উল্টে (গ্রিপার একই কিনারায়) একই প্লেটে আবার ছাপা, পরে মাঝ বরাবর কাটা। 4+4 রঙে মোট 4 প্লেট।", "Work-and-Turn (same plate, side-to-side): A (front) on the left and B (back) on the right of one plate. Flip side-to-side (same gripper edge), print again with the same plate, then cut down the centre. 4+4 colours use 4 plates.")}
        </p>
      )}
      {p.mode === "wtumble" && (
        <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-[11px] font-semibold">
          {bnOr(p.bn, "Work-and-Tumble / 2-Gripper (এক প্লেট, উপর-নিচে উল্টানো): একই প্লেটে উপরে A (সোজা) আর নিচে B (180° উল্টো)। ছাপার পর কাগজ উপর-নিচে উল্টে (গ্রিপার উল্টো কিনারায় যায়) একই প্লেটে আবার ছাপা। উপর ও নিচ দুই কিনারাতেই গ্রিপার জায়গা ছাড়তে হয়। 4+4 রঙে মোট 4 প্লেট।", "Work-and-Tumble / 2-Gripper (same plate, top-to-bottom): A (upright) in the top half and B (rotated 180°) in the bottom half of one plate. Tumble head-to-foot (gripper moves to the opposite edge), print again with the same plate, then cut horizontally. Requires gripper space on BOTH top and bottom edges. 4+4 colours use 4 plates.")}
        </p>
      )}
    </div>
  );
}

function FoldGuide(p: Props) {
  const [fu, u] = useFu();
  const tri = p.foldKind === "trifold";
  const eight = p.foldKind === "fourfold8";
  const roll = (tri || eight) && (p.triFoldStyle ?? "roll") === "roll";
  const inset = Math.max(0, Math.min(p.foldInset ?? 0.12, p.prodW / ((eight ? 4 : 3) + 1)));
  const layout = foldLayout(p.foldKind ?? "bifold", p.prodW, p.triFoldStyle, inset);
  const widths = layout.widths;
  const total = widths.reduce((a, x) => a + x, 0) || 1;
  const scale = 210 / total;
  const labels = eight
    ? { outside: layout.outside, inside: layout.inside }
    : tri
    ? {
        outside: roll
          ? [bnOr(p.bn, "ভেতরে ঢোকে", "Fold-in"), bnOr(p.bn, "পেছনের কভার", "Back cover"), bnOr(p.bn, "সামনের কভার", "Front cover")]
          : [bnOr(p.bn, "পেছনের প্যানেল", "Back panel"), bnOr(p.bn, "সামনের কভার", "Front cover"), bnOr(p.bn, "ভেতরের প্যানেল", "Inside panel")],
        inside: [bnOr(p.bn, "ভেতর 1", "Inside 1"), bnOr(p.bn, "ভেতর 2", "Inside 2"), bnOr(p.bn, "ভেতর 3", "Inside 3")],
      }
    : {
        outside: [bnOr(p.bn, "পৃষ্ঠা 4 · পেছনের কভার", "Page 4 · Back cover"), bnOr(p.bn, "পৃষ্ঠা 1 · সামনের কভার", "Page 1 · Front cover")],
        inside: [bnOr(p.bn, "পৃষ্ঠা 2 · ভেতর-বাম", "Page 2 · Inside left"), bnOr(p.bn, "পৃষ্ঠা 3 · ভেতর-ডান", "Page 3 · Inside right")],
      };

  const face = (names: string[], y: number) => {
    let x = 0;
    return widths.map((pw, idx) => {
      const w = pw * scale;
      const sx = x;
      x += w;
      return (
        <g key={`${y}-${idx}`}>
          <rect x={sx} y={y} width={w} height={38} className="fill-primary/10 stroke-primary/60" strokeWidth={0.7} />
          {idx > 0 && <line x1={sx} y1={y} x2={sx} y2={y + 38} className="stroke-destructive" strokeDasharray="3 2" />}
          <text x={sx + w / 2} y={y + 17} textAnchor="middle" fontSize={Math.min(6.5, w / 7)} className="fill-foreground" fontWeight={600}>{names[idx]}</text>
          <text x={sx + w / 2} y={y + 29} textAnchor="middle" fontSize={5.5} className="fill-muted-foreground">{fu(pw)} {u}</text>
        </g>
      );
    });
  };

  return (
    <figure className="rounded-lg border border-border bg-background p-3">
      <div className="mb-2 text-[11px] font-bold text-foreground">
        {eight
          ? bnOr(p.bn, `4 প্যানেল · 8 পৃষ্ঠা · ${roll ? "রোল/প্যারালাল" : "জিগজ্যাগ"}`, `4 panels · 8 pages · ${roll ? "Roll/parallel" : "Z-fold"}`)
          : tri
          ? bnOr(p.bn, `ট্রাই-ফোল্ড · ${roll ? "রোল-ফোল্ড" : "Z-fold"}`, `Tri-fold · ${roll ? "Roll fold" : "Z-fold"}`)
          : bnOr(p.bn, "বাই-ফোল্ড · 1 বার ভাঁজ", "Bi-fold · one fold")}
      </div>
      <svg viewBox="0 0 210 112" className="w-full max-h-64">
        <text x={0} y={8} fontSize={6} className="fill-muted-foreground">{bnOr(p.bn, "বাইরের পাশ", "Outside")}</text>
        {face(labels.outside, 12)}
        <text x={0} y={64} fontSize={6} className="fill-muted-foreground">{bnOr(p.bn, "ভেতরের পাশ", "Inside")}</text>
        {face(labels.inside, 68)}
        <rect x={0} y={108} width={210} height={2.5} className="fill-destructive/35" />
        <text x={105} y={106} textAnchor="middle" fontSize={5.5} className="fill-destructive">{bnOr(p.bn, "একই গ্রিপার দিক", "same gripper edge")}</text>
      </svg>
      <figcaption className="mt-1 text-center text-[10px] font-semibold text-muted-foreground">
        {roll
          ? bnOr(p.bn, `ভেতরে ঢোকা প্যানেল ${fu(inset)} ${u} ছোট রাখা হয়েছে`, `Fold-in panel is ${fu(inset)} ${u} narrower`)
          : bnOr(p.bn, "লাল ভাঙা দাগ বরাবর ভাঁজ করুন", "Fold along the red dashed guides")}
      </figcaption>
    </figure>
  );
}

/* ── The two actual press passes: separate A/B plates or one shared A+B plate ── */
function TwoSideLayout(p: Props) {
  const [fu, u] = useFu();
  const cols = Math.max(1, Math.min(p.cols, 8));
  const rows = Math.max(1, Math.min(p.rows, 6));
  const total = cols * rows;
  const paired = Math.floor(total / 2) * 2;
  const panelW = 96;
  const panelH = 62;
  const gapX = 20;
  const cellW = panelW / cols;
  const cellH = panelH / rows;
  const panelX = (panel: number) => panel * (panelW + gapX);

  // Same split as the press-piece drawing: left half A, right half B (rows when only 1 column).
  // Turning the sheet side-to-side swaps the halves; the plate stays the same.
  const cellTag = (index: number, pass: number) => {
    if (p.mode === "b2b") return pass === 0 ? "1A" : "1B";
    if (paired === 0) return "—";
    const c = index % cols;
    const r = Math.floor(index / cols);
    const tumble = p.mode === "wtumble";
    const n = tumble ? rows : cols;
    if (n < 2) return "—";
    const pos = tumble ? r : c;
    const half = Math.floor(n / 2);
    if (n % 2 === 1 && pos === half) return "—";
    const firstPass = pos < half ? "1A" : "1B";
    return pass === 0 ? firstPass : firstPass === "1A" ? "1B" : "1A";
  };

  const cells = (pass: number) => Array.from({ length: total }, (_, index) => {
    const c = index % cols;
    const r = Math.floor(index / cols);
    const tag = cellTag(index, pass);
    const isB = tag === "1B";
    const empty = tag === "—";
    return (
      <g key={`${pass}-${index}`}>
        <rect
          x={panelX(pass) + c * cellW}
          y={18 + r * cellH}
          width={cellW}
          height={cellH}
          className={empty ? "fill-muted stroke-destructive" : isB ? "fill-accent/35 stroke-accent" : "fill-primary/20 stroke-primary"}
          strokeWidth={0.7}
        />
        <text
          x={panelX(pass) + c * cellW + cellW / 2}
          y={18 + r * cellH + cellH / 2}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={Math.min(8, cellH * 0.42, cellW * 0.32)}
          className={empty ? "fill-destructive" : "fill-foreground"}
          fontWeight={700}
        >
          {tag}
        </text>
      </g>
    );
  });

  const isTumble = p.mode === "wtumble";
  return (
    <figure className="rounded-lg border border-border bg-background p-3">
      <div className="mb-1 text-[11px] font-bold text-foreground">
        {p.mode === "b2b"
          ? bnOr(p.bn, "Sheetwise — সামনে ও পিছনে আলাদা প্লেট", "Sheetwise — separate front & back plates")
          : isTumble
            ? bnOr(p.bn, "Work-and-Tumble (2-Gripper) — এক প্লেট, উপর-নিচে উল্টানো", "Work-and-Tumble (2-Gripper) — same plate, top-to-bottom flip")
            : bnOr(p.bn, "Work-and-Turn — এক প্লেট, পাশে উল্টানো", "Work-and-Turn — same plate, side-to-side flip")}
      </div>
      <svg viewBox={`-5 0 ${panelW * 2 + gapX + 10} 96`} className="w-full max-h-52">
        <text x={panelW / 2} y={10} textAnchor="middle" fontSize={7} className="fill-muted-foreground" fontWeight={600}>
          {p.mode === "b2b" ? bnOr(p.bn, "প্লেট 1 · সামনে", "Plate 1 · front") : bnOr(p.bn, "প্রথম ছাপ", "First pass")}
        </text>
        <text x={panelX(1) + panelW / 2} y={10} textAnchor="middle" fontSize={7} className="fill-muted-foreground" fontWeight={600}>
          {p.mode === "b2b"
            ? bnOr(p.bn, "প্লেট 2 · পিছনে", "Plate 2 · back")
            : isTumble
              ? bnOr(p.bn, "উপর-নিচে উল্টে · একই প্লেট", "Tumble head-to-foot · same plate")
              : bnOr(p.bn, "পাশে উল্টে · একই প্লেট", "Flip side-to-side · same plate")}
        </text>
        {isTumble && (
          <>
            <rect x={0} y={15} width={panelW} height={3} className="fill-destructive/35" />
            <rect x={panelX(1)} y={15} width={panelW} height={3} className="fill-destructive/35" />
          </>
        )}
        {cells(0)}
        {cells(1)}
        {p.mode === "wt" && cols >= 2 && (
          <>
            <line x1={panelW / 2} y1={17} x2={panelW / 2} y2={81} className="stroke-destructive" strokeWidth={0.9} strokeDasharray="3 2" />
            <line x1={panelX(1) + panelW / 2} y1={17} x2={panelX(1) + panelW / 2} y2={81} className="stroke-destructive" strokeWidth={0.9} strokeDasharray="3 2" />
          </>
        )}
        {isTumble && rows >= 2 && (
          <>
            <line x1={0} y1={18 + panelH / 2} x2={panelW} y2={18 + panelH / 2} className="stroke-destructive" strokeWidth={0.9} strokeDasharray="3 2" />
            <line x1={panelX(1)} y1={18 + panelH / 2} x2={panelX(1) + panelW} y2={18 + panelH / 2} className="stroke-destructive" strokeWidth={0.9} strokeDasharray="3 2" />
          </>
        )}
        <path d={`M ${panelW + 3} 47 H ${panelW + gapX - 3}`} className="stroke-primary" strokeWidth={1.2} />
        <path d={`M ${panelW + gapX - 7} 43 L ${panelW + gapX - 3} 47 L ${panelW + gapX - 7} 51`} fill="none" className="stroke-primary" strokeWidth={1.2} />
        <rect x={0} y={80} width={panelW} height={3} className="fill-destructive/30" />
        <rect x={panelX(1)} y={80} width={panelW} height={3} className="fill-destructive/30" />
        <text x={panelW / 2} y={90} textAnchor="middle" fontSize={5.5} className="fill-destructive">
          {isTumble ? bnOr(p.bn, "গ্রিপার 1 (নিচ) + 2 (উপর)", "Gripper 1 (bottom) + 2 (top)") : bnOr(p.bn, "একই গ্রিপার দিক", "same gripper edge")}
        </text>
        <text x={panelX(1) + panelW / 2} y={90} textAnchor="middle" fontSize={5.5} className="fill-destructive">
          {isTumble ? bnOr(p.bn, "গ্রিপার উল্টো কিনারায় বদলায়", "gripper moves to opposite edge") : bnOr(p.bn, "একই গ্রিপার দিক", "same gripper edge")}
        </text>
      </svg>
      <figcaption className="mt-1 text-center text-[10px] font-semibold text-muted-foreground">
        {p.mode === "b2b"
          ? bnOr(p.bn, "সব 1A ছাপার পর কাগজ উল্টে আলাদা 1B প্লেট", "Print all 1A, then turn the sheet for the separate 1B plate")
          : isTumble
            ? bnOr(p.bn, "উপরে 1A (সোজা), নিচে 1B (180° উল্টো) — কাগজ উপর-নিচে উল্টালে 1A-এর পিঠে 1B পড়ে", "Top 1A (upright), bottom 1B (180° rotated) — tumbling top-to-bottom backs 1A with 1B")
            : bnOr(p.bn, "বামে 1A, ডানে 1B — কাগজ বাম-ডানে উল্টালে 1A-এর পিঠে 1B পড়ে, প্লেট বদলায় না", "Left 1A, right 1B — flipping side-to-side backs 1A with 1B on the same plate")}
      </figcaption>
    </figure>
  );
}

/* ── Left: full sheet → parts ─────────────────────────────────────────── */
function FullSheet(p: Props) {
  const [fu, u] = useFu();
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
          {fu(p.sheetW)} {u}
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
          {fu(p.sheetH)} {u}
        </text>
      </svg>
      <figcaption className="mt-2 text-center text-[11px] text-muted-foreground">
        {bnOr(
          p.bn,
          `ফুল শিট ${fu(p.sheetW)}×${fu(p.sheetH)} ${u} → ${p.cutsX}×${p.cutsY} = ${p.cutsX * p.cutsY} টুকরা (${fu(p.pieceW)}×${fu(p.pieceH)} ${u}) · কাগজ নষ্ট ${sheetWastePct(p)}%`,
          `Full sheet ${fu(p.sheetW)}×${fu(p.sheetH)} ${u} → ${p.cutsX}×${p.cutsY} = ${p.cutsX * p.cutsY} parts (${fu(p.pieceW)}×${fu(p.pieceH)} ${u}) · paper waste ${sheetWastePct(p)}%`
        )}
      </figcaption>
    </figure>
  );
}

/* ── Right: the piece that enters the press ───────────────────────────── */
function PressPiece(p: Props) {
  const [fu, u] = useFu();
  // Keep the exact engine orientation (gripper always sits on the pieceW edge, deducted from pieceH)
  // so the gripper strip and A/B cells never mismatch the calculated grid.
  const fitsAsIs = p.pieceW <= p.machineW && p.pieceH <= p.machineH;
  const fitsTurned = p.pieceH <= p.machineW && p.pieceW <= p.machineH;
  const turn = !fitsAsIs && fitsTurned;
  const fits = fitsAsIs || fitsTurned;
  const isTumble = p.mode === "wtumble";

  const PW = p.pieceW;
  const PH = p.pieceH;

  const uw = p.rotated ? p.prodH : p.prodW;
  const uh = p.rotated ? p.prodW : p.prodH;
  const cols = p.cols;
  const rows = p.rows;
  const sw = p.rotated ? p.prodW : p.prodH;
  const sh = p.rotated ? p.prodH : p.prodW;
  const sc = p.stripCols ?? 0;
  const sr = p.stripRows ?? 0;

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
  const cellLabel = `${fu(p.prodW)}×${fu(p.prodH)}`;
  const labelFont = (cw: number, ch: number, txt: string) => Math.min(6, ch * 0.3, cw / Math.max(1, txt.length * 0.62));
  const showLabel = labelFont(w, h, cellLabel) >= 2.2;
  const cells = [];
  for (let r = 0; r < capRows; r++) {
    for (let c = 0; c < capCols; c++) {
      const x = ox + c * (w + g);
      const y = oy + r * (h + g);
      const samePlate = p.mode ? isSamePlateMode(p.mode) : false;
      const axisN = isTumble ? capRows : capCols;
      const pos = isTumble ? r : c;
      const half = Math.floor(axisN / 2);
      const isB = samePlate && axisN >= 2 && pos >= axisN - half && half > 0;
      const empty = samePlate && (axisN < 2 || (axisN % 2 === 1 && pos === half));
      const tag = samePlate ? (empty ? "—" : isB ? (isTumble ? "B ↻" : "B") : "A") : null;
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
              fontSize={labelFont(w, h, (tag ? `${tag} · ` : "") + cellLabel)}
              className="fill-foreground"
              fontWeight={600}
            >
              {tag ? `${tag} · ` : ""}{cellLabel}
            </text>
          )}
        </g>
      );
    }
  }

  const blockW = capCols > 0 ? capCols * w + (capCols - 1) * g : 0;
  const blockH = capRows > 0 ? capRows * h + (capRows - 1) * g : 0;

  const capSc = Math.min(sc, 60);
  const capSr = Math.min(sr, 60);
  const stripW = capSc > 0 ? capSc * sw + (capSc - 1) * g : 0;
  const showLabel2 = labelFont(sw, sh, cellLabel) >= 2.2;
  const rx = ox + blockW + (stripW > 0 ? stripW + g : 0);
  const rw = Math.max(0, pw - rx);
  const by = oy + blockH;
  const bottomGrip = isTumble ? p.gripper * P : 0;
  const bh = Math.max(0, ph - bottomGrip - by);
  const pieceWaste = PW * PH > 0 ? Math.max(0, Math.round((1 - (sellable(p) * p.prodW * p.prodH) / (PW * PH)) * 100)) : 0;
  const stripCells = [];
  for (let r = 0; r < capSr; r++) {
    for (let c = 0; c < capSc; c++) {
      const x = ox + blockW + g + c * (sw + g);
      const y = oy + r * (sh + g);
      stripCells.push(
        <g key={`s-${r}-${c}`}>
          <rect x={x} y={y} width={Math.max(0.5, sw - 0.3)} height={Math.max(0.5, sh - 0.3)} className="fill-accent/25 stroke-accent/70" strokeWidth={0.5} />
          {showLabel2 && (
            <text x={x + sw / 2} y={y + sh / 2} textAnchor="middle" dominantBaseline="middle" fontSize={labelFont(sw, sh, cellLabel)} className="fill-foreground" fontWeight={600}>
              {cellLabel}
            </text>
          )}
        </g>
      );
    }
  }

  return (
    <figure className="rounded-lg border border-border bg-background p-3">
      <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <span className="text-[11px] font-semibold text-foreground">
          {bnOr(p.bn, "মেশিনে ঢুকবে এই টুকরা", "This part enters the press")}
        </span>
        <span className="text-[10px] text-muted-foreground">
          {fu(PW)}×{fu(PH)} {u} · {bnOr(p.bn, "মেশিন", "press")} {fu(p.machineW)}×{fu(p.machineH)} {u}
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
        <rect x={rx} y={0} width={rw} height={ph} className="fill-foreground/10" />
        <rect x={0} y={by} width={ox + blockW} height={bh} className="fill-foreground/10" />

        {/* gripper strip */}
        {p.gripper > 0 && (
          <>
            <rect x={0} y={0} width={pw} height={p.gripper * P} className="fill-destructive/15 stroke-destructive/40" strokeWidth={0.4} />
            <text x={pw / 2} y={Math.max(3, (p.gripper * P) / 2)} textAnchor="middle" dominantBaseline="middle" fontSize={4} className="fill-destructive" fontWeight={600}>
              {bnOr(p.bn, isTumble ? "গ্রিপার 1 (উপর)" : "গ্রিপার", isTumble ? "gripper 1 (top)" : "gripper")} {fu(p.gripper)} {u}
            </text>
            {isTumble && (
              <>
                <rect x={0} y={ph - p.gripper * P} width={pw} height={p.gripper * P} className="fill-destructive/15 stroke-destructive/40" strokeWidth={0.4} />
                <text x={pw / 2} y={ph - Math.max(3, (p.gripper * P) / 2)} textAnchor="middle" dominantBaseline="middle" fontSize={4} className="fill-destructive" fontWeight={600}>
                  {bnOr(p.bn, "গ্রিপার 2 (নিচ)", "gripper 2 (bottom)")} {fu(p.gripper)} {u}
                </text>
              </>
            )}
          </>
        )}

        {/* margin guide */}
        {p.margin > 0 && (
          <rect
            x={ox}
            y={oy}
            width={Math.max(0, pw - 2 * ox)}
            height={Math.max(0, ph - oy - ox - bottomGrip)}
            fill="none"
            className="stroke-foreground/40"
            strokeWidth={0.4}
            strokeDasharray="2 2"
          />
        )}

        {cells}
        {stripCells}

        {rw / P >= 0.25 && rw > 5 && (
          <text x={rx + rw / 2} y={ph / 2} textAnchor="middle" dominantBaseline="middle" fontSize={Math.min(5, rw * 0.45)} className="fill-muted-foreground" fontWeight={600} transform={`rotate(-90 ${rx + rw / 2} ${ph / 2})`}>
            {bnOr(p.bn, "খালি", "spare")} {fu(rw / P)}×{fu(PH)}
          </text>
        )}
        {bh / P >= 0.25 && bh > 5 && (
          <text x={(ox + blockW) / 2} y={by + bh / 2} textAnchor="middle" dominantBaseline="middle" fontSize={Math.min(5, bh * 0.45)} className="fill-muted-foreground" fontWeight={600}>
            {bnOr(p.bn, "খালি", "spare")} {fu((ox + blockW) / P)}×{fu(bh / P)}
          </text>
        )}

        <text x={pw / 2} y={-5} textAnchor="middle" fontSize={7} className="fill-muted-foreground" fontWeight={600}>
          {fu(PW)} {u}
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
          {fu(PH)} {u}
        </text>
      </svg>

      <figcaption className="mt-2 text-center text-[11px] text-muted-foreground">
        {bnOr(
          p.bn,
          `1 টুকরা ${fu(PW)}×${fu(PH)} ${u} — ${cols}×${rows}${sc > 0 ? ` + ${sc}×${sr}` : ""} = ${p.upsPerPiece} ঘর${sellable(p) < p.upsPerPiece ? ` (কাজে লাগবে ${sellable(p)} পিস, ${p.upsPerPiece - sellable(p)} ঘর খালি)` : " পিস"} · এই টুকরায় কাগজ নষ্ট ${pieceWaste}%`,
          `One part ${fu(PW)}×${fu(PH)} ${u} — ${cols}×${rows}${sc > 0 ? ` + ${sc}×${sr}` : ""} = ${p.upsPerPiece} cells${sellable(p) < p.upsPerPiece ? ` (${sellable(p)} usable, ${p.upsPerPiece - sellable(p)} blank)` : ""} · waste on this part ${pieceWaste}%`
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
