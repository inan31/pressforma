// Forma picture: front and back side by side, pages joined edge to edge.
import type { Block, Piece } from "@/lib/magazine/forma";

type Props = { size: number; block: Block; piece: Piece; small?: boolean };

function Side({ title, block, piece, small, startNum }: { title: string; block: Block; piece: Piece; small?: boolean; startNum: number }) {
  // orient the piece like the block (landscape block → landscape piece)
  const land = block.w >= block.h;
  const pw = land ? Math.max(piece.pieceW, piece.pieceH) : Math.min(piece.pieceW, piece.pieceH);
  const ph = land ? Math.min(piece.pieceW, piece.pieceH) : Math.max(piece.pieceW, piece.pieceH);
  const W = Math.max(pw, block.w), H = Math.max(ph, block.h);
  const pad = W * 0.03;
  const ox = (W - block.w) / 2, oy = (H - block.h) / 2;
  const cells = [];
  for (let r = 0; r < block.rows; r++) for (let c = 0; c < block.cols; c++) {
    const n = startNum + r * block.cols + c;
    cells.push(
      <g key={`${r}-${c}`}>
        <rect x={ox + c * block.cellW} y={oy + r * block.cellH} width={block.cellW} height={block.cellH}
          className="fill-primary/10 stroke-foreground" strokeWidth={W * 0.006} />
        <text x={ox + (c + 0.5) * block.cellW} y={oy + (r + (small ? 0.5 : 0.42)) * block.cellH} textAnchor="middle" dominantBaseline="middle"
          className="fill-foreground font-semibold" fontSize={Math.min(block.cellW, block.cellH) * (small ? 0.3 : 0.22)}>
          {n}
        </text>
        {!small && (
          <text x={ox + (c + 0.5) * block.cellW} y={oy + (r + 0.68) * block.cellH} textAnchor="middle" dominantBaseline="middle"
            className="fill-muted-foreground" fontSize={Math.min(block.cellW, block.cellH) * 0.13}>
            {+block.cellW.toFixed(2)}×{+block.cellH.toFixed(2)}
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
      </svg>
    </div>
  );
}

export default function FormaSheet({ size, block, piece, small }: Props) {
  const half = size / 2;
  return (
    <div className={`flex gap-3 items-start ${small ? "" : "mx-auto max-w-2xl"}`}>
      <Side title={small ? "সামনে" : `সামনে — পৃষ্ঠা ১–${half}`} block={block} piece={piece} small={small} startNum={1} />
      <Side title={small ? "পিছনে" : `পিছনে — পৃষ্ঠা ${half + 1}–${size}`} block={block} piece={piece} small={small} startNum={half + 1} />
    </div>
  );
}
