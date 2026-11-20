// Full Hindi edition check (run: bun ./src/lib/__tests__/hindiBook.test.ts).
import { BOOK_CHAPTERS_EN } from "../book/content.en";
import { BOOK_CHAPTERS_HI, BLOCKS_HI } from "../book/content.hi";

const bad: string[] = [];
BOOK_CHAPTERS_EN.forEach((c, i) => {
  if (!c.no) return;
  const hi = BLOCKS_HI[c.no];
  if (!hi || hi.length !== c.blocks.length) bad.push(`chapter ${c.no}: block count differs`);
  else if (hi.some((b, j) => b.t !== c.blocks[j].t)) bad.push(`chapter ${c.no}: block order differs`);
  if (!/[\u0900-\u097F]/.test(JSON.stringify(BOOK_CHAPTERS_HI[i].blocks))) bad.push(`chapter ${c.no}: not Hindi`);
});
if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
console.log("Hindi book OK: all 14 chapters translated");
