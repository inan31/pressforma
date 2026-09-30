// Non-printed material (board, foam …): how many pieces fit on one big sheet.

export type MaterialFit = {
  across: number;
  down: number;
  perSheet: number;
  rotated: boolean;
  pieceW: number; // as placed
  pieceH: number;
  wastePct: number;
};

function grid(sw: number, sh: number, pw: number, ph: number, gap: number) {
  if (pw <= 0 || ph <= 0 || sw < pw || sh < ph) return { across: 0, down: 0 };
  const across = Math.floor((sw + gap) / (pw + gap));
  const down = Math.floor((sh + gap) / (ph + gap));
  return { across, down };
}

export function fitMaterial(sw: number, sh: number, pw: number, ph: number, gap = 0): MaterialFit | null {
  const a = grid(sw, sh, pw, ph, gap);
  const b = grid(sw, sh, ph, pw, gap);
  const na = a.across * a.down;
  const nb = b.across * b.down;
  if (na === 0 && nb === 0) return null;
  const rotated = nb > na;
  const g = rotated ? b : a;
  const perSheet = g.across * g.down;
  const used = perSheet * pw * ph;
  return {
    across: g.across, down: g.down, perSheet, rotated,
    pieceW: rotated ? ph : pw, pieceH: rotated ? pw : ph,
    wastePct: sw * sh > 0 ? Math.max(0, Math.round((1 - used / (sw * sh)) * 100)) : 0,
  };
}
