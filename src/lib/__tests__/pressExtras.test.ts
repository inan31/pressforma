import { PRESS_EXTRAS_KEY, PRESS_EXTRA_KEYS, pressExtrasSeed } from "../settings/pressExtras";
import { newSegment, normalizeSegment } from "../press/segment";
import { emptyAuto } from "../gang/autoplan";
import { FACTORY_TERMS, loadDefaultTerms, upgradeLegacyTerm } from "../quotation/terms";
import { DEFAULT_KEYS } from "../defaults";

function same(a: unknown, b: unknown) { if (a !== b) throw new Error(`Expected ${String(b)}, got ${String(a)}`); }
const mem: Record<string, string> = {};
(globalThis as any).localStorage = { getItem: (k: string) => mem[k] ?? null, setItem: (k: string, v: string) => { mem[k] = v; }, removeItem: (k: string) => { delete mem[k]; } };
mem[PRESS_EXTRAS_KEY] = JSON.stringify({ spare: "5", gripper: "0.5", margin: "0.25", gap: "0.1" });

// 1. Single Job gets all 4 press extras from Settings.
const s = newSegment("x");
same(s.spare, "5"); same(s.gripper, "0.5"); same(s.margin, "0.25"); same(s.gap, "0.1");

// 2. Manual Gang gets all 4 press extras from Settings.
const g = newSegment("", undefined, "gang").gang!;
same(g.spare, "5"); same(g.gripper, "0.5"); same(g.margin, "0.25"); same(g.gap, "0.1");

// 3. Auto Gang gets all 4 press extras from Settings.
const auto = { ...emptyAuto(), ...pressExtrasSeed(PRESS_EXTRA_KEYS) };
same(auto.spare, "5"); same(auto.gripper, "0.5"); same(auto.margin, "0.25"); same(auto.gap, "0.1");

// 4. Diary / Notebook & Calendar do NOT pull press extras from Settings (typed by hand).
const diarySeg = newSegment("", undefined, "diary");
same(diarySeg.spare, ""); same(diarySeg.gripper, ""); same(diarySeg.margin, ""); same(diarySeg.gap, "");
same(diarySeg.diary?.spare ?? "", ""); same(diarySeg.diary?.gripper ?? "", ""); same(diarySeg.diary?.margin ?? "", ""); same(diarySeg.diary?.gap ?? "", "");

// 5. Magazine / Diary / Calendar extra cover parts (seedExtras = false) stay blank.
const magCover = newSegment("কভার", undefined, "print", false);
same(magCover.spare, ""); same(magCover.gripper, ""); same(magCover.margin, ""); same(magCover.gap, "");

// 6. Saved work keeps its own typed value.
same(normalizeSegment({ ...newSegment("", undefined, "gang"), gang: { spare: "" } } as any).gang?.spare, "");

// 7. Admin starting settings carry press extras.
same((DEFAULT_KEYS as readonly string[]).includes(PRESS_EXTRAS_KEY), true);

// 8. Cash memo default terms are English-only (3 lines, no Bangla); legacy bilingual defaults strip Bangla, custom terms stay intact.
same(FACTORY_TERMS.length, 3);
for (const t of FACTORY_TERMS) {
  if (/[\u0980-\u09FF]/.test(t)) throw new Error(`Bangla found in default term: ${t}`);
}
same(upgradeLegacyTerm(`কাজ কনফার্ম করার সময়। (${FACTORY_TERMS[0]})`), FACTORY_TERMS[0]);
same(upgradeLegacyTerm("আমার নিজের শর্ত"), "আমার নিজের শর্ত");
const defaults = loadDefaultTerms();
same(defaults.length, 3);
same(defaults[0].text, FACTORY_TERMS[0]);
console.log("press extras tests passed");
