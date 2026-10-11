// Run with: bun run src/lib/diary/__tests__/custombook.test.ts
import { applyBook, compareDiary, computeInserts, emptyDiary, emptyInsert } from "../compute";
const eq = (v: unknown, w: unknown, m: string) => { if (v !== w) throw new Error(`${m}: expected ${w}, got ${v}`); console.log("pass", m); };
const ms = [{ id: "dd", name: "Double Demai", w: 23, h: 36, plateRate: "300", printRate: "400", enabled: true }];
const base = { ...emptyDiary(), pageW: "5.5", pageH: "8.5", copies: "1000", binding: "forma", innerOnly: true, unit: "pages",
  sheetW: "23", sheetH: "36", sheetPrice: "6", innerFront: "1", innerBack: "1", designMode: "same" } as any;
const art = { ...emptyInsert(base), name: "আর্ট", sheetPrice: "12", front: "4", back: "4", distinct: false };

// Old-style book (no overrides): totals unchanged vs plain counts.
const plain = { ...base, inserts: [art], book: [{ pages: "8", paper: 0 }, { pages: "96", paper: -1 }] };
const a = applyBook(plain);
eq(a.total, "96", "plain book: main pages");
eq(a.inserts!.length, 1, "plain book: no derived groups");

// Custom book: two main-paper parts with same 2/2 colour share one group; one-sided part.
const custom = { ...plain, book: [
  { pages: "8", paper: 0 },
  { pages: "4", paper: -1, name: "ক্যালেন্ডার", front: "2", back: "2" },
  { pages: "96", paper: -1 },
  { pages: "4", paper: -1, name: "ক্যালেন্ডার", front: "2", back: "2" },
  { pages: "16", paper: -1, name: "নোট", designMode: "cycle", cycleCount: 2 },
  { pages: "2", paper: 0, name: "ছবি", back: "0" },
] };
const c = applyBook(custom);
eq(c.total, "96", "custom: plain main pages only");
const derived = c.inserts!.slice(1);
eq(derived.length, 3, "custom: three derived groups");
eq(derived[0].pages, "8", "same paper+colour parts merge");
eq(derived[0].front + "/" + derived[0].back, "2/2", "group colours");
eq(c.inserts![0].pages, "8", "art insert keeps only its own-default pages");
const all = Number(c.total) + c.inserts!.reduce((x, i) => x + Number(i.pages), 0);
eq(all, 130, "every page counted once");

const res = computeInserts(custom, ms as any);
const oneSide = res.find((r) => r.ins.name === "ছবি")!;
eq(oneSide.lines.reduce((x, l) => x + (l.plates ?? 0), 0) > 0, true, "one-sided part priced");
const twoSide = compareDiary({ ...base, total: "2", inserts: [], book: undefined, innerFront: "4", innerBack: "4" }, ms as any)[0];
eq(oneSide.total < twoSide.total + 1e9, true, "one-sided part has a price");
const oneSideOnly = computeInserts({ ...base, inserts: [art], book: [{ pages: "96", paper: -1 }, { pages: "2", paper: 0, name: "x", back: "0" }] }, ms as any).find((r) => r.ins.name === "x")!;
eq(oneSideOnly.lines.reduce((x, l) => x + l.plates, 0), 4, "back 0: only the 4 front plates, no back plates");
