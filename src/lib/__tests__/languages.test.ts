// Run: bun ./src/lib/__tests__/languages.test.ts
import assert from "node:assert/strict";
import { countryLang, readyLangs, langInfo, baseLang } from "../languages";

assert.deepEqual(readyLangs().map(l => l.code), ["bn", "en", "hi", "ar"]); // unfinished languages hidden
assert.equal(countryLang("Bangladesh"), "bn");
assert.equal(countryLang("India"), "hi");
assert.equal(countryLang("Pakistan"), "en"); // Urdu not ready yet
assert.equal(countryLang("Saudi Arabia"), "ar");
assert.equal(countryLang("Egypt"), "ar");
assert.equal(countryLang("Germany"), "en");
assert.equal(countryLang(""), null);
assert.equal(langInfo("ur").code, "en");
assert.equal(baseLang("hi"), "en");
assert.equal(baseLang("bn"), "bn");
console.log("languages ok");
