// Every ready extra language must translate every English phrase the app uses
// (run: bun ./src/lib/__tests__/langCoverage.test.ts).
import { TX } from "../autoTxDict";
import { readyLangs } from "../languages";
import { readFileSync } from "fs";

const base = new Set(readyLangs().map(l => l.code).filter(c => c !== "bn" && c !== "en"));
const english = [...new Set(Object.values(TX).map(v => v.replace(/^~\s?/, "")).filter(v => v.trim() && /[A-Za-z]/.test(v)))];
const bnDigits = /[\u09E6-\u09EF\u0966-\u096F\u0660-\u0669\u06F0-\u06F9]/;
for (const code of base) {
  const tr: Record<string, string> = JSON.parse(readFileSync(new URL(`../tx/${code}.json`, import.meta.url), "utf8"));
  const missing = english.filter(e => !tr[e]);
  if (missing.length) throw new Error(`${code}: ${missing.length} phrases untranslated, e.g. ${missing.slice(0, 5).join(" | ")}`);
  const local = Object.values(tr).filter(v => bnDigits.test(v));
  if (local.length) throw new Error(`${code}: non-English digits in ${local.slice(0, 3).join(" | ")}`);
}
console.log("language coverage ok:", [...base].join(", "));
