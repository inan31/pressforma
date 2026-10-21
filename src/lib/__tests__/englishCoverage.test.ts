// Every fixed Bangla label in the app must have an English translation (run: bun ./src/lib/__tests__/englishCoverage.test.ts).
import { txText } from "../autoTx";
import { readFileSync } from "fs";
import { globSync } from "glob";
const RUN = /[\u0980-\u09F2\u09F4-\u09FF](?:[\u0980-\u09F2\u09F4-\u09FF\u200c\u200d]|[ \-/,।](?=[ \-/,।]*[\u0980-\u09F2\u09F4-\u09FF]))*/g;
const files = globSync("src/{pages,components,lib}/**/*.{ts,tsx}", { ignore: ["**/__tests__/**", "**/autoTxDict.ts", "**/i18n.tsx", "**/integrations/**"] });
const miss = new Set<string>();
for (const f of files) for (const m of readFileSync(f, "utf8").matchAll(RUN)) {
  const r = txText(m[0].trim());
  if (/[\u0980-\u09F2\u09F4-\u09FF]/.test(r)) miss.add(`${f}: ${m[0]}`);
}
if (miss.size) { console.error([...miss].slice(0, 50).join("\n")); console.error(`FAIL ${miss.size} Bangla labels without English`); process.exit(1); }
console.log("english coverage ok");
