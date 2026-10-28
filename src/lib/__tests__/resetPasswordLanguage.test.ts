// The reset-link screen must stay English for everyone (BD and abroad).
// Run: bun ./src/lib/__tests__/resetPasswordLanguage.test.ts
import { readFileSync } from "fs";
const BN = /[\u0980-\u09FF]/;
const src = readFileSync("src/pages/ResetPassword.tsx", "utf8");
const eq = (a: unknown, b: unknown, m: string) => { if (a !== b) throw new Error(`${m}: ${a} !== ${b}`); };

// 1. The form screen itself carries no Bangla at all.
const screen = src.slice(src.indexOf("<main"), src.lastIndexOf("</main>"));
if (!screen) throw new Error("form screen not found");
eq(BN.test(screen), false, "reset form screen must be English only");

// 2. The exact labels the owner asked for.
for (const want of ["Set a new password", "New password", "Confirm new password", "Save password"]) {
  if (!screen.includes(want)) throw new Error(`missing English label: ${want}`);
}

// 3. Warnings and the "old link" note are English too.
for (const line of src.split("\n")) {
  if (line.includes("toast.error(") && BN.test(line)) throw new Error(`Bangla warning: ${line.trim()}`);
}
if (BN.test(src.slice(src.indexOf(": <><p>"), src.indexOf("Go to sign in")))) throw new Error("old-link note must be English");

// 4. The success card is forced to English (no per-region branch).
const card = src.slice(src.indexOf("<AuthResultCard"), src.indexOf("bn={{"));
if (!/\sintl[\s>]/.test(card)) throw new Error("success card must be English-only for all members");
if (src.includes("intl={intl}")) throw new Error("success card must not branch on region");

console.log("reset password screen is English ok");
