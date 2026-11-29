import assert from "node:assert/strict";
import {
  classifyAiError,
  friendlyAiError,
  isAppCheckError,
  isDailyQuotaError,
  isRetryableAiError,
  shouldSwitchCloudModel,
  withAiRetry,
} from "../retry";
import { CLOUD_MODELS, InferenceSource, mapInferenceSource, runWithCloudModels, sourceBadgeMeta } from "../firebase";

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

// App Check detection & clear English error mapping
assert.equal(isAppCheckError(new Error("[401 ] App Check token is invalid")), true);
assert.equal(isAppCheckError({ customErrorData: { status: 403 }, message: "Forbidden" }), true);
assert.equal(isAppCheckError(new Error("[503 ] high demand")), false);

assert.equal(classifyAiError(null, { offline: true }), "offline");
assert.equal(classifyAiError(new Error("requests per day limit exceeded on Free Tier")), "daily_quota");
assert.equal(classifyAiError(new Error("[401 ] App Check token is invalid")), "app_check");
assert.equal(classifyAiError(new Error("[503 ] high demand")), "busy");
assert.equal(classifyAiError(new Error("[400 ] invalid argument")), "unknown");

assert.match(friendlyAiError(null, { offline: true }), /No internet connection/i);
assert.match(friendlyAiError(new Error("Free Tier quota")), /quota|manually/i);
assert.match(friendlyAiError(new Error("[401 ] App Check")), /App Check/i);
assert.match(friendlyAiError(new Error("[503 ] high demand")), /high demand/i);

// Hybrid AI InferenceSource -> badge label mapping
assert.equal(mapInferenceSource(InferenceSource.ON_DEVICE), "on_device");
assert.equal(mapInferenceSource(InferenceSource.IN_CLOUD), "firebase_cloud");
assert.equal(mapInferenceSource(undefined), "firebase_cloud");

assert.equal(sourceBadgeMeta("on_device").label, "On this device");
assert.equal(sourceBadgeMeta("firebase_cloud").label, "Google Cloud");
assert.equal(sourceBadgeMeta("local_fallback").label, "Built-in guide");

// A model out of daily quota or retired hands over to the next model; App Check errors do not
assert.equal(shouldSwitchCloudModel(new Error("[429 ] You exceeded your current quota, generate_content_free_tier_requests, limit: 20")), true);
assert.equal(shouldSwitchCloudModel({ customErrorData: { status: 404 }, message: "model is no longer available" }), true);
assert.equal(shouldSwitchCloudModel(new Error("[401 ] App Check token is invalid")), false);

// First model used up → second model answers
const tried: string[] = [];
const answer = await runWithCloudModels(
  (name) => ({ name }) as never,
  async (m) => {
    const name = (m as unknown as { name: string }).name;
    tried.push(name);
    if (tried.length === 1) throw new Error("[429 ] exceeded your current quota per day Free Tier");
    return `answered by ${name}`;
  },
  shouldSwitchCloudModel,
);
assert.equal(tried.length, 2);
assert.equal(answer, `answered by ${tried[1]}`);
assert.ok(CLOUD_MODELS.length >= 2);

console.log("retry tests ok");
