// Run: bun ./src/lib/__tests__/languages.test.ts
import assert from "node:assert/strict";
import { countryLang, readyLangs, langInfo, baseLang } from "../languages";

assert.deepEqual(readyLangs().map(l => l.code), ["bn", "en", "hi", "ar", "ur", "id", "ms", "es", "pt", "fr", "vi", "tr"]); // unfinished languages hidden
assert.equal(countryLang("Bangladesh"), "bn");
for (const c of ["India", "Spain", "Saudi Arabia", "Brazil", "Vietnam"]) assert.equal(countryLang(c), "en"); // abroad = international English
assert.equal(countryLang("Germany"), "en");
assert.equal(countryLang(""), null);
assert.equal(langInfo("zz").code, "en");
assert.equal(baseLang("hi"), "en");
assert.equal(baseLang("bn"), "bn");
console.log("languages ok");
