import { useI18n } from "@/lib/i18n";
import WhenVisible from "@/components/WhenVisible";
// Forma picture: real front/back page pairs shared with the PDF.
import type { Block, Piece } from "@/lib/magazine/forma";
import { formaImposition, formaStyleLabel, isSamePlateStyle, samePlateImposition, styleNote, type FormaStyle, type ImpositionSide } from "@/lib/magazine/imposition";

type Props = { size: number; block: Block; piece: Piece; small?: boolean; startPage?: number; style?: FormaStyle; /** pages above this are printed blank (diary) */ lastPage?: number; /** repeat these real calendar sides into otherwise empty cells */ repeatPages?: number; /** work & turn: both sides on one plate, side by side */ wt?: boolean; cellLabel?: (page: number) => string; /** second line instead of the head arrow */ subLabel?: (page: number) => string; /** loose calendar leaves: no head arrows / fold wording */ calendar?: boolean; /** calendar front-only: show an explicit blank back instead of an imposed side */ hideBack?: boolean; calendarMethod?: "back-to-back" | "juri" };

import { fitText, wrap2 } from "@/lib/magazine/cellText";
const arrow = { up: "↑", down: "↓", left: "←", right: "→" } as const;

function Side({ title, block, piece, small, pages, jury, lastPage, repeatPages, repeatStart = 1, cellLabel, subLabel, pressMarks, gripperStrips = 0 }: { title: string; block: Block; piece: Piece; small?: boolean; pages: ImpositionSide; jury: boolean; lastPage?: number; repeatPages?: number; repeatStart?: number; cellLabel?: (page: number) => string; subLabel?: (page: number) => string; pressMarks?: boolean; gripperStrips?: 0 | 1 | 2 }) {
  const bnUI = useI18n().lang === "bn";
  // orient the piece like the block (landscape block → landscape piece)
  const land = block.w >= block.h;
  const pw = land ? Math.max(piece.pieceW, piece.pieceH) : Math.min(piece.pieceW, piece.pieceH);
  const ph = land ? Math.min(piece.pieceW, piece.pieceH) : Math.max(piece.pieceW, piece.pieceH);
  const W = Math.max(pw, block.w), H = Math.max(ph, block.h);
  const pad = W * 0.03;
  const ox = (W - block.w) / 2, oy = (H - block.h) / 2;
  const cells = [];
  for (let r = 0; r < block.rows; r++) for (let c = 0; c < block.cols; c++) {
    const cell = pages[r]?.[c];
    if (!cell) continue;
    const shownPage = repeatPages && lastPage !== undefined && cell.page > lastPage ? repeatStart + ((cell.page - repeatStart) % repeatPages) : cell.page;
    const blank = lastPage !== undefined && shownPage > lastPage;
    const label = blank ? (bnUI ? "খালি" : "Blank") : String(cellLabel?.(shownPage) ?? shownPage);
    const lines = wrap2(label);
    const showSub = !small && !blank;
    // label zone: top part of the cell when a sub-label sits below, else the whole cell
    const zoneY = showSub ? 0.38 : 0.5, zoneH = block.cellH * (showSub ? 0.62 : 0.86);
    const labelSize = fitText(lines, block.cellW * 1.06, zoneH, Math.min(block.cellW, block.cellH) * (small ? 0.34 : 0.3));
    const subText = showSub ? String(subLabel ? subLabel(shownPage) : arrow[cell.head]) : "";
    const subSize = fitText([subText], block.cellW, block.cellH * 0.18, Math.min(block.cellW, block.cellH) * 0.16);
    const lx = ox + (c + 0.5) * block.cellW;
    const split = jury && c === Math.floor(block.cols / 2);
    cells.push(
      <g key={`${r}-${c}`}>
        <rect x={ox + c * block.cellW} y={oy + r * block.cellH} width={block.cellW} height={block.cellH}
          className={blank ? "fill-muted stroke-foreground" : "fill-primary/10 stroke-foreground"} strokeWidth={W * 0.006} />
        {split && <line x1={ox + c * block.cellW} y1={oy} x2={ox + c * block.cellW} y2={oy + block.h} className="stroke-accent" strokeWidth={W * 0.018} strokeDasharray={`${W * 0.02} ${W * 0.012}`} />}
        <text x={lx} y={oy + (r + zoneY) * block.cellH} textAnchor="middle" dominantBaseline="middle"
          className="fill-foreground font-semibold" fontSize={labelSize}>
          {lines.length === 1 ? lines[0] : lines.map((t, i) => <tspan key={i} x={lx} dy={i === 0 ? "-0.6em" : "1.2em"}>{t}</tspan>)}
        </text>
        {showSub && (
          <text x={lx} y={oy + (r + 0.79) * block.cellH} textAnchor="middle" dominantBaseline="middle"
            className="fill-primary font-bold" fontSize={subSize}>
            {subText}
          </text>
        )}
      </g>,
    );
  }
  return (
    <div className="flex-1 min-w-0 text-center">
      <div className={small ? "text-[10px] font-semibold" : "text-sm font-semibold mb-1"}>{title}</div>
      <svg viewBox={`${-pad} ${-pad} ${W + pad * 2} ${H + pad * 2}`} className="w-full h-auto">
        <rect x={(W - pw) / 2} y={(H - ph) / 2} width={pw} height={ph} className="fill-muted/40 stroke-muted-foreground"
          strokeWidth={W * 0.004} strokeDasharray={`${W * 0.015} ${W * 0.01}`} />
        {cells}
        <rect x={ox} y={oy} width={block.w} height={block.h} className="fill-none stroke-foreground" strokeWidth={W * 0.012} />
        {pressMarks && <>
          <path d={`M ${ox - pad * 0.65} ${oy + block.h / 2} h ${pad * 0.5} M ${ox - pad * 0.4} ${oy + block.h / 2 - pad * 0.25} v ${pad * 0.5}`} className="stroke-primary" strokeWidth={W * 0.008} />
          <path d={`M ${ox + block.w + pad * 0.15} ${oy + block.h / 2} h ${pad * 0.5} M ${ox + block.w + pad * 0.4} ${oy + block.h / 2 - pad * 0.25} v ${pad * 0.5}`} className="stroke-primary" strokeWidth={W * 0.008} />
          <rect x={ox} y={oy + block.h + pad * 0.12} width={block.w} height={pad * 0.16} className="fill-destructive/40" />
        </>}
        {!pressMarks && gripperStrips >= 1 && <rect x={ox} y={oy + block.h + pad * 0.12} width={block.w} height={pad * 0.16} className="fill-destructive/50" />}
        {!pressMarks && gripperStrips === 2 && <rect x={ox} y={oy - pad * 0.28} width={block.w} height={pad * 0.16} className="fill-destructive/50" />}
      </svg>
    </div>
  );
}

/** Drawn when near the screen, so long books and calendars stay smooth while typing. */
export default function FormaSheet(props: Props) {
  return <WhenVisible minHeight={props.small ? 120 : 220}><FormaSheetNow {...props} /></WhenVisible>;
}

function FormaSheetNow({ size, block, piece, small, startPage = 1, style = "back-to-back", lastPage, repeatPages, wt, cellLabel, subLabel, calendar, hideBack, calendarMethod }: Props) {
  const { lang } = useI18n(); const bn = lang === "bn";
  const imposed = formaImposition(size, startPage, style);
  const endPage = startPage + size - 1;
  const jury = size === 16 && style === "jury-8-8";
  const samePlate = isSamePlateStyle(style);
  const joined = samePlate && (size === 8 || size === 16) ? samePlateImposition(size, startPage) : undefined;
  const gripperStrips: 0 | 1 | 2 = small || calendar ? 0 : style === "b2b-16" ? 2 : samePlate ? 1 : 0;
  return (
    <div className={small ? "space-y-1" : "space-y-2"}>
      {!small && calendar && <div className="text-center text-xs font-semibold text-muted-foreground">{bn ? "বড় লেখা = মাস, ছোট লেখা = কোন পাতা" : "Big = month, small = leaf"}</div>}
      {!small && calendar && !hideBack && <div className="rounded-md border border-primary/30 bg-primary/5 px-2 py-1 text-center text-xs font-bold">
        {calendarMethod === "juri"
          ? (bn ? "Sheetwise · সামনে ও পিছনের আলাদা প্লেট · নীল + চিহ্নে রেজিস্ট্রেশন মিলবে" : "Sheetwise · separate front & back plates · align the blue registration marks")
          : (bn ? "Work-and-Turn · একই প্লেট · একই গ্রিপার রেখে বাম-ডানে উল্টান" : "Work-and-Turn · same plate · flip side-to-side on the same gripper edge")}
      </div>}
      {!small && !calendar && <div className="text-center text-xs font-semibold text-muted-foreground">{bn ? `পৃষ্ঠা ${startPage}–${endPage}` : `Pages ${startPage}–${endPage}`}{style !== "back-to-back" ? ` · ${formaStyleLabel(style)}` : ""} · {bn ? "তীর পৃষ্ঠার মাথার দিক" : "arrow = page head"}</div>}
      {!small && !calendar && style !== "back-to-back" && <div className="rounded-md border border-primary/30 bg-primary/5 px-2 py-1 text-center text-xs font-bold">{samePlate ? (joined?.turn === "end" ? (bn ? "একই পূর্ণ প্লেটে সামনে–পিছনের সব পাতা · কাগজ উপর-নিচে উল্টে দ্বিতীয় ছাপ (দুই কিনারায় গ্রিপার)" : "All front & back pages on one plate · flip top-to-bottom for pass 2 (2 gripper edges)") : (bn ? "একই পূর্ণ প্লেটে সামনে–পিছনের সব পাতা · একই গ্রিপার রেখে বাম-ডানে উল্টে দ্বিতীয় ছাপ" : "All front & back pages on one plate · flip side-to-side on the same gripper edge")) : (bn ? "সামনে ও পিছনের আলাদা প্লেট-সেট · রেজিস্ট্রেশন মিলিয়ে ছাপ" : "Separate front & back plate sets · align registration marks")}{styleNote(style) ? <div className="font-normal text-muted-foreground">{styleNote(style)}</div> : null}</div>}
      {wt && !small && !calendar && <div className="text-center text-xs font-bold text-accent">{bn ? "একটাই প্লেট — বাম অর্ধেকে সামনের পাতা, ডান অর্ধেকে পিছনের পাতা" : "One plate — front pages on the left half, back pages on the right half"}</div>}
      <div className={`flex ${calendar && !small ? "flex-col sm:flex-row items-stretch sm:items-start" : "items-start"} ${wt || samePlate ? "gap-0 rounded-lg border-4 border-accent p-1" : "gap-3"} ${small ? "" : "mx-auto max-w-2xl"}`}>
        <Side title={samePlate ? (bn ? "একই প্লেটের সেটআপ" : "One plate setup") : calendarMethod === "juri" ? (bn ? "সামনের প্লেট" : "Front plates") : wt ? (bn ? "প্রথম ছাপ · সামনে" : "First pass · Front") : (bn ? "সামনে" : "Front")} block={block} piece={piece} small={small} pages={joined?.plate ?? imposed.front} jury={jury} lastPage={lastPage} repeatPages={repeatPages} repeatStart={startPage} cellLabel={cellLabel} subLabel={subLabel} pressMarks={calendar} gripperStrips={gripperStrips} />
        {hideBack
          ? <div className="flex min-h-24 flex-1 items-center justify-center border-2 border-dashed border-border bg-muted/40 text-sm font-bold text-muted-foreground">{bn ? "পিছন খালি" : "Back blank"}</div>
          : <Side title={calendarMethod === "juri" ? (bn ? "পিছনের আলাদা প্লেট" : "Separate back plates") : wt || samePlate ? (bn ? "কাগজ ঘুরিয়ে · দ্বিতীয় ছাপ" : "Sheet turned · Second pass") : (bn ? "পিছনে" : "Back")} block={block} piece={piece} small={small} pages={joined?.turned ?? imposed.back} jury={jury} lastPage={lastPage} repeatPages={repeatPages} repeatStart={startPage} cellLabel={cellLabel} subLabel={subLabel} pressMarks={calendar} gripperStrips={gripperStrips} />}
      </div>
      {!small && !calendar && gripperStrips > 0 && <div className="text-center text-[11px] font-semibold text-muted-foreground">{gripperStrips === 2 ? (bn ? "উপর ও নিচে লাল দাগ = দুই কিনারায় গ্রিপার (Work-and-Tumble / 2-Gripper)" : "Top & bottom red strips = 2 gripper edges (Work-and-Tumble / 2-Gripper)") : (bn ? "নিচে লাল দাগ = গ্রিপার কিনারা (Work-and-Turn)" : "Bottom red strip = gripper edge (Work-and-Turn)")}</div>}
      {!small && calendar && <div className="text-center text-[11px] font-semibold text-muted-foreground">{bn ? "নীল + = রেজিস্ট্রেশন মার্ক · লাল দাগ = গ্রিপার দিক" : "Blue + = registration marks · red strip = gripper edge"}</div>}
    </div>
  );
}
