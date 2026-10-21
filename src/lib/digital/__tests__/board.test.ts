// Run with: bun run src/lib/digital/__tests__/board.test.ts
import { planBoards } from "../board";

const same = (a: unknown, e: unknown, msg = "") => { if (JSON.stringify(a) !== JSON.stringify(e)) throw new Error(`${msg} expected ${JSON.stringify(e)}, got ${JSON.stringify(a)}`); };
const B = (qty: number, w = 8, h = 11, name = "A") => ({ id: name, name, wIn: w, hIn: h, qty });

// 30 pieces a little smaller than A4 fit on one 4×8 ft board (44 per board turned)
same(planBoards([B(30)], 48, 96)!.boards, 1, "30 on 4x8");
same(planBoards([B(44)], 48, 96)!.boards, 1, "44 on 4x8");
same(planBoards([B(45)], 48, 96)!.boards, 2, "45 on 4x8");
// 4×12 holds more
same(planBoards([B(60)], 48, 144)!.boards, 1, "60 on 4x12");
// Mixed sizes share a board
same(planBoards([B(20), B(2, 24, 36, "B")], 48, 96)!.boards, 1, "mixed share");
// Never more boards than separate
const sep = planBoards([B(44), B(1, 47, 95, "big")], 48, 96)!;
same(sep.boards, 2, "never worse than separate");
// Oversize piece 6×10 ft needs joined boards and a warning
const big = planBoards([B(1, 72, 120, "Big")], 48, 96)!;
same(big.oversize, ["Big"], "oversize warn");
same(big.boards, 4, "oversize joined boards");
// Pieces by count are all placed
same(planBoards([B(30)], 48, 96)!.sheets[0].places.length, 30, "placed");
console.log("board tests ok");
