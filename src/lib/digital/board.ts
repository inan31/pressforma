// PVC / foam board pasting: how many whole boards are needed for the printed pieces.
// Pure, inches everywhere. Picks the plan with the fewest boards (then least waste);
// a combined layout is never allowed to need more boards than packing each item separately.

export type BoardPiece = { id: string; name: string; wIn: number; hIn: number; qty: number };
export type BoardPlace = { x: number; y: number; w: number; h: number; item: number };
export type BoardSheet = { places: BoardPlace[]; usedH: number };
export type BoardPlan = {
  boards: number;            // whole boards to buy / cut
  sheets: BoardSheet[];      // drawable boards (joined oversize pieces are counted, not drawn)
  bw: number; bh: number;    // board size as drawn (may be turned)
  perItem: { id: string; name: string; qty: number; fitted: number; joinBoards: number }[];
  usedPct: number;           // printed area ÷ bought board area
  lastFreeIn: number;        // free strip left at the bottom of the last drawn board
  oversize: string[];        // item names bigger than one board (need joints)
  mode: "together" | "separate";
};

type Unit = { w: number; h: number; item: number };

function shelfPack(units: Unit[], W: number, H: number, g: number, longAcross: boolean): BoardSheet[] {
  const fit = (u: Unit) => {
    const a = { ...u, w: Math.max(u.w, u.h), h: Math.min(u.w, u.h) };
    const b = { ...u, w: Math.min(u.w, u.h), h: Math.max(u.w, u.h) };
    const pref = longAcross ? [a, b] : [b, a];
    return pref.find((o) => o.w <= W + 1e-9 && o.h <= H + 1e-9) ?? null;
  };
  const list = units.map(fit).filter((u): u is Unit => !!u).sort((p, q) => q.h - p.h || q.w - p.w);
  const sheets: (BoardSheet & { shelves: { y: number; h: number; x: number }[] })[] = [];
  for (const u of list) {
    let placed = false;
    for (const s of sheets) {
      for (const sh of s.shelves) {
        if (u.h <= sh.h + 1e-9 && sh.x + u.w <= W + 1e-9) { s.places.push({ x: sh.x, y: sh.y, w: u.w, h: u.h, item: u.item }); sh.x += u.w + g; placed = true; break; }
      }
      if (placed) break;
      const y = s.usedH === 0 ? 0 : s.usedH + g;
      if (y + u.h <= H + 1e-9) { s.shelves.push({ y, h: u.h, x: u.w + g }); s.places.push({ x: 0, y, w: u.w, h: u.h, item: u.item }); s.usedH = y + u.h; placed = true; break; }
    }
    if (!placed) sheets.push({ shelves: [{ y: 0, h: u.h, x: u.w + g }], places: [{ x: 0, y: 0, w: u.w, h: u.h, item: u.item }], usedH: u.h });
  }
  return sheets.map(({ places, usedH }) => ({ places, usedH }));
}

function best(units: Unit[], W: number, H: number, g: number) {
  const tries = [
    { bw: W, bh: H, s: shelfPack(units, W, H, g, true) },
    { bw: W, bh: H, s: shelfPack(units, W, H, g, false) },
    { bw: H, bh: W, s: shelfPack(units, H, W, g, true) },
    { bw: H, bh: W, s: shelfPack(units, H, W, g, false) },
  ];
  return tries.reduce((a, b) => (b.s.length < a.s.length || (b.s.length === a.s.length && free(b) > free(a)) ? b : a));
}
const free = (t: { bh: number; s: BoardSheet[] }) => (t.s.length ? t.bh - t.s[t.s.length - 1].usedH : 0);

export function planBoards(pieces: BoardPiece[], boardWIn: number, boardHIn: number, gapIn = 0.25): BoardPlan | null {
  const W = boardWIn, H = boardHIn, g = Math.max(0, gapIn || 0);
  const ok = pieces.filter((p) => p.wIn > 0 && p.hIn > 0 && p.qty > 0);
  if (!(W > 0 && H > 0) || !ok.length) return null;
  const fitsOne = (p: BoardPiece) => (p.wIn <= W && p.hIn <= H) || (p.hIn <= W && p.wIn <= H);
  const oversize = ok.filter((p) => !fitsOne(p));
  // Oversize: each piece is cut from several whole boards and joined.
  const joinBoards = (p: BoardPiece) => p.qty * Math.min(Math.ceil(p.wIn / W) * Math.ceil(p.hIn / H), Math.ceil(p.wIn / H) * Math.ceil(p.hIn / W));
  const joinTotal = oversize.reduce((s, p) => s + joinBoards(p), 0);
  const normal = ok.map((p, i) => ({ p, i })).filter(({ p }) => fitsOne(p));
  const unitsOf = (sel: typeof normal) => sel.flatMap(({ p, i }) => Array.from({ length: Math.round(p.qty) }, () => ({ w: p.wIn, h: p.hIn, item: i })));

  const together = best(unitsOf(normal), W, H, g);
  const sepParts = normal.map((n) => best(unitsOf([n]), W, H, g));
  const sepCount = sepParts.reduce((s, t) => s + t.s.length, 0);
  const useSep = sepCount < together.s.length;
  const sheets = useSep ? sepParts.flatMap((t) => t.s) : together.s;
  const bw = useSep ? (sepParts[0]?.bw ?? W) : together.bw, bh = useSep ? (sepParts[0]?.bh ?? H) : together.bh;
  const boards = sheets.length + joinTotal;
  const area = ok.reduce((s, p) => s + p.wIn * p.hIn * p.qty, 0);
  const last = sheets[sheets.length - 1];
  return {
    boards, sheets, bw, bh, oversize: oversize.map((p) => p.name || "কাজ"), mode: useSep ? "separate" : "together",
    perItem: ok.map((p) => ({ id: p.id, name: p.name, qty: p.qty, fitted: fitsOne(p) ? p.qty : 0, joinBoards: fitsOne(p) ? 0 : joinBoards(p) })),
    usedPct: boards ? Math.round((area / (boards * W * H)) * 1000) / 10 : 0,
    lastFreeIn: last ? Math.max(0, Math.round((bh - last.usedH - (last.usedH ? g : 0)) * 100) / 100) : 0,
  };
}

export const BOARD_SIZES: { label: string; wFt: number; hFt: number }[] = [
  { label: "4 × 8 ফুট", wFt: 4, hFt: 8 },
  { label: "4 × 12 ফুট", wFt: 4, hFt: 12 },
  { label: "4 × 6 ফুট", wFt: 4, hFt: 6 },
  { label: "4 × 4 ফুট", wFt: 4, hFt: 4 },
];
