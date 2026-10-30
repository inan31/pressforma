// Run: bun ./src/lib/__tests__/phone.test.ts
import assert from "node:assert/strict";
import { nationalDigits, toE164, phoneSearchKey, resendWait } from "../phone";

// Bangladesh numbers: leading 0 dropped
assert.equal(toE164("+880", "01850880083"), "+8801850880083");
assert.equal(nationalDigits("01850 880083"), "1850880083");
// pasted together with the country code
assert.equal(toE164("+880", "+8801850880083"), "+8801850880083");
// admin search: 0-, +880- and plain forms match
const k = phoneSearchKey("01850880083");
assert.equal(phoneSearchKey("+880 1850-880083"), k);
assert.equal(phoneSearchKey("1850880083"), k);
// resend waits 60 seconds
assert.equal(resendWait(0, 1000), 0);
assert.equal(resendWait(1_000, 31_000), 30);
assert.equal(resendWait(1_000, 61_000), 0);
console.log("Phone rules pass");
