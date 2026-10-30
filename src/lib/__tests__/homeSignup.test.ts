// Run: bun ./src/lib/__tests__/homeSignup.test.ts
import assert from "node:assert/strict";
import { normalizeSignupSwitch, signupOpen, normalizeHomeHero, HOME_HERO_DEFAULT } from "../sitePages/homeSignup";

assert.deepEqual(normalizeSignupSwitch(null), { bd: true, intl: true });
const abroadOff = normalizeSignupSwitch({ intl: false });
assert.equal(signupOpen(abroadOff, "BD"), true);
assert.equal(signupOpen(abroadOff, "IN"), false);
const bdOff = normalizeSignupSwitch({ bd: false });
assert.equal(signupOpen(bdOff, "BD"), false);
assert.equal(signupOpen(bdOff, "US"), true);
assert.equal(normalizeHomeHero({ title_bn: "  " }).title_bn, HOME_HERO_DEFAULT.title_bn);
console.log("homeSignup ok");
