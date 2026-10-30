// Run: bun ./src/lib/__tests__/languages.test.ts
import assert from "node:assert/strict";
import { countryLang, readyLangs, langInfo, baseLang } from "../languages";

assert.deepEqual(readyLangs().map(l => l.code), ["bn", "en", "hi", "ar", "ur", "id", "ms", "es", "pt", "fr", "vi", "tr"]); // unfinished languages hidden
assert.equal(countryLang("Bangladesh"), "bn");
assert.equal(countryLang("India"), "hi");
assert.equal(countryLang("Pakistan"), "ur");
assert.equal(countryLang("Indonesia"), "id");
assert.equal(countryLang("Malaysia"), "ms");
assert.equal(countryLang("Mexico"), "es");
assert.equal(countryLang("Brazil"), "pt");
assert.equal(countryLang("France"), "fr");
assert.equal(countryLang("Vietnam"), "vi");
assert.equal(countryLang("Turkey"), "tr");
assert.equal(countryLang("Saudi Arabia"), "ar");
assert.equal(countryLang("Egypt"), "ar");
assert.equal(countryLang("Germany"), "en");
assert.equal(countryLang(""), null);
assert.equal(langInfo("zz").code, "en");
assert.equal(baseLang("hi"), "en");
assert.equal(baseLang("bn"), "bn");
console.log("languages ok");
