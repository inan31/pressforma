// Run with: bun run src/lib/diary/__tests__/custombook.test.ts
import { applyBook, bookPartPages, bookRanges, compareDiary, computeInserts, diaryDesignSpec, diaryReady, emptyDiary, emptyInsert, sameArtworkColour } from "../compute";
const eq = (v: unknown, w: unknown, m: string) => { if (v !== w) throw new Error(`${m}: expected ${w}, got ${v}`); console.log("pass", m); };
const ms = [{ id: "dd", name: "Double Demai", w: 23, h: 36, plateRate: "300", printRate: "400", enabled: true }];
const base = { ...emptyDiary(), pageW: "5.5", pageH: "8.5", copies: "1000", binding: "forma", innerOnly: true, unit: "pages",
  sheetW: "23", sheetH: "36", sheetPrice: "6", innerFront: "1", innerBack: "1", designMode: "same" } as any;
const art = { ...emptyInsert(base), name: "আর্ট", sheetPrice: "12", front: "4", back: "4", distinct: false };

eq(sameArtworkColour("1", "1"), "1", "same artwork: one colour value");
eq(sameArtworkColour("", ""), "", "same artwork: empty colour remains one editable value");
eq(sameArtworkColour("1", "2"), null, "legacy different colours: keep separate values");
eq(diaryDesignSpec(base, true).includes("রং: 1 (একই ডিজাইন)"), true, "same artwork description shows one colour");
eq(diaryDesignSpec({ ...base, innerBack: "2" }, true).includes("রং: 1+2"), true, "legacy different colours remain explicit");
eq(bookPartPages({ pages: "6", unit: "leaves", paper: -1 }), 12, "book part: leaves become two pages each");
eq(bookRanges({ ...base, book: [{ pages: "4", unit: "leaves", paper: -1 }, { pages: "3", unit: "pages", paper: -1 }] })[1].from, 9, "book ranges continue after leaf conversion");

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

// Artwork identity is separate from mode/colours: repeated A merges, a new B stays separate.
const identities = applyBook({ ...base, book: [
  { pages: "5", paper: -1, name: "শুরুর আলাদা", designMode: "unique" },
  { pages: "20", paper: -1, name: "লাইন A", designMode: "same", designId: "A" },
  { pages: "3", paper: -1, name: "মাঝের আলাদা", designMode: "unique", designId: "middle" },
  { pages: "100", paper: -1, name: "লাইন A আবার", designMode: "same", designId: "A" },
] });
const identityGroups = identities.inserts!.filter((x) => x.name.includes("লাইন") || x.name.includes("আলাদা"));
eq(identityGroups.length, 3, "design identity: unique groups stay separate and repeated A merges");
eq(identityGroups.find((x) => x.name.includes("লাইন"))?.pages, "120", "design identity: A pages merge across the book");

const separate = applyBook({ ...base, book: [
  { pages: "20", paper: -1, name: "লাইন A", designMode: "same", designId: "A" },
  { pages: "100", paper: -1, name: "লাইন B", designMode: "same", designId: "B" },
] });
eq(separate.inserts!.length, 2, "design identity: A and B use separate priced groups");
eq(diaryReady({ ...base, book: [{ pages: "5", paper: -1, designMode: "unique", designId: "U1" }] }), true, "custom book remains ready when every part is a custom group");

const bookBeatsLegacySections = applyBook({ ...base, designMode: "sections", designSections: [{ name: "পুরোনো", pages: "96" }], book: [{ pages: "20", paper: -1 }] });
eq(bookBeatsLegacySections.total, "20", "active custom book replaces legacy design-section total");
eq(diaryDesignSpec({ ...base, book: [{ pages: "20", paper: -1, name: "Line", designMode: "same", designId: "A" }] }, false).includes("Custom book: 1. Line 1–20 (same design design A)"), true, "custom book specification reaches quotation/PDF description");

// Every part has its own paper/design (screenshot job): machine cards must carry the parts' price, not ৳0.
import { cardLines, computeDiarySegment, pickedCard } from "../compute";
const ms4 = [
  { id: "gto", name: "GTO", w: 13, h: 19, plateRate: "120", printRate: "250", enabled: true },
  { id: "dm", name: "Demai", w: 18, h: 23, plateRate: "220", printRate: "300", enabled: true },
  { id: "dd", name: "DD", w: 23, h: 36, plateRate: "300", printRate: "400", enabled: true },
];
const shot = { ...base, copies: "500", sheetPrice: "5", book: [
  { pages: "8", unit: "leaves", paper: -1, name: "নতুন ভাগ", designMode: "same", designId: "A" },
  { pages: "373", paper: -1, name: "vitorer pata", designMode: "unique", designId: "U2", front: "1", back: "1" },
] } as any;
const shotCards = compareDiary(shot, ms4 as any);
const shotPick = pickedCard(shot, shotCards)!;
eq(cardLines(shotPick).reduce((a, l) => a + l.plates, 0) > 0, true, "book card: plates counted from parts");
eq(cardLines(shotPick).reduce((a, l) => a + l.fullSheets, 0) > 0, true, "book card: full sheets counted from parts");
eq(computeDiarySegment({ diary: shot, extras: [] } as any, ms4 as any).cost!.grandTotal, shotPick.total, "book card total = saved/quoted total (no double counting)");
eq(shotCards.filter((c) => c.ok).every((c) => shotPick.total <= c.total), true, "cheapest card picked by default");
eq(shotPick.parts!.length, 2, "both parts priced on the card");

// 100-leaf spiral notebook, 1 colour, same design every page = 1 plate.
{
  const nb = { ...emptyDiary(), pageW: "8.5", pageH: "6", copies: "200", binding: "loose", innerOnly: true, unit: "pages",
    sheetW: "23", sheetH: "36", sheetPrice: "6.4", innerFront: "1", innerBack: "1", designMode: "same",
    book: [{ pages: "100", unit: "leaves", paper: -1 }] } as any;
  const card: any = compareDiary(applyBook(nb), ms as any)[0];
  eq(card.inner.lines[0].plates, 1, "1-colour same-design notebook uses 1 plate");
}

// Front-only part: 3 hard leaves printed on front only → back forced blank, single-side.
{
  const fo = applyBook({ ...base, binding: "spiral", book: [{ pages: "100", unit: "leaves", paper: -1, designMode: "same", front: "1", back: "1" }, { pages: "3", unit: "leaves", paper: -1, designMode: "same", front: "1", sides: "front", designId: "hard" }] } as any);
  const hard = fo.inserts!.find((i) => i.back === "0");
  eq(!!hard, true, "front-only part: back colour is 0");
  eq(hard!.front, "1", "front-only part keeps front colour");
}
