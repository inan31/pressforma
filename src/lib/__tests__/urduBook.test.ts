// Urdu edition check (run: bun ./src/lib/__tests__/urduBook.test.ts).
// Translated chapters must match the English structure, be in Urdu script and keep every number.
import { BOOK_CHAPTERS_EN } from "../book/content.en";
import { BLOCKS_UR } from "../book/content.ur";

const nums = (v: unknown) => (JSON.stringify(v).match(/[0-9]+(?:\.[0-9]+)?/g) ?? []).sort().join(",");
const bad: string[] = [];
for (const [no, ur] of Object.entries(BLOCKS_UR)) {
  if (!ur.length) continue; // not translated yet (English fallback)
  const en = BOOK_CHAPTERS_EN.find((c) => c.no === no)!.blocks;
  if (ur.length !== en.length) { bad.push(`chapter ${no}: block count differs`); continue; }
  ur.forEach((b, i) => {
    const e = en[i];
    if (b.t !== e.t) bad.push(`chapter ${no} block ${i}: type differs`);
    const { t: _t, ...rest } = b as Record<string, unknown>; const txt = JSON.stringify(Object.values(rest));
    if (b.t !== "fig" && /[A-Za-z]/.test(txt) && !/[\u0600-\u06FF]/.test(txt)) bad.push(`chapter ${no} block ${i}: not Urdu`);
    if (nums(b) !== nums(e)) bad.push(`chapter ${no} block ${i}: numbers differ`);
  });
}
if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
console.log(`Urdu book OK: ${Object.keys(BLOCKS_UR).length} chapter(s) checked`);
