import assert from "node:assert/strict";
import { isDailyQuotaError, isRetryableAiError, withAiRetry } from "../retry";

// Temporary Google errors are retried
assert.equal(isRetryableAiError(new Error("[500 ] This model is currently experiencing high demand.")), true);
assert.equal(isRetryableAiError({ customErrorData: { status: 503 }, message: "x" }), true);
assert.equal(isRetryableAiError({ customErrorData: { status: 429 }, message: "x" }), true);
assert.equal(isRetryableAiError(new Error("Request timed out")), true);
// Real mistakes are not retried
assert.equal(isRetryableAiError({ customErrorData: { status: 404 }, message: "model not found" }), false);
assert.equal(isRetryableAiError(new Error("[401 ] App Check token is invalid")), false);
assert.equal(isRetryableAiError(new Error("[400 ] bad request")), false);

// Daily free quota used up is not retried
assert.equal(isRetryableAiError(new Error("[429 ] You exceeded your current quota ... Generate content requests per day limit exceeded on Free Tier.")), false);
assert.equal(isDailyQuotaError(new Error("requests per day limit exceeded on Free Tier")), true);

// Busy twice, then succeeds on the third try
let calls = 0;
const ok = await withAiRetry(async () => {
  calls++;
  if (calls < 3) throw new Error("[503 ] high demand");
  return "done";
}, [0, 0]);
assert.equal(ok, "done");
assert.equal(calls, 3);

// A 404 stops at once
let calls404 = 0;
await assert.rejects(withAiRetry(async () => { calls404++; throw new Error("[404 ] not found"); }, [0, 0]));
assert.equal(calls404, 1);

// Gives up after the allowed tries
let callsBusy = 0;
await assert.rejects(withAiRetry(async () => { callsBusy++; throw new Error("[500 ] high demand"); }, [0, 0]));
assert.equal(callsBusy, 3);

console.log("retry tests ok");
