import assert from "node:assert/strict";
import {
  classifyAiError,
  friendlyAiError,
  isAppCheckError,
  isDailyQuotaError,
  isRetryableAiError,
  shouldSkipModelForDay,
  shouldSwitchCloudModel,
  withAiRetry,
} from "../retry";
import {
  CLOUD_MODELS,
  InferenceSource,
  MODEL_CALL_TIMEOUT_MS,
  TOTAL_AI_DEADLINE_MS,
  clearSkippedCloudModels,
  getSkippedCloudModels,
  mapInferenceSource,
  pacificDayKey,
  runWithCloudModels,
  sourceBadgeMeta,
} from "../firebase";

// Minimal localStorage mock for Node test environment
const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => { store.clear(); },
  },
});

// Model order & timeout budgets
assert.equal(CLOUD_MODELS[0], "gemini-3.5-flash-lite");
assert.equal(MODEL_CALL_TIMEOUT_MS, 12_000);
assert.equal(TOTAL_AI_DEADLINE_MS, 30_000);

// High demand (500/503), rate-limit (429) and timeouts fail over immediately instead of retrying same model
assert.equal(isRetryableAiError(new Error("[500 ] This model is currently experiencing high demand.")), false);
assert.equal(isRetryableAiError({ customErrorData: { status: 503 }, message: "x" }), false);
assert.equal(isRetryableAiError({ customErrorData: { status: 429 }, message: "x" }), false);
assert.equal(isRetryableAiError(new Error("Request timed out")), false);
// Brief transport blips still retry once
assert.equal(isRetryableAiError(new Error("Failed to fetch")), true);
assert.equal(isRetryableAiError({ customErrorData: { status: 502 }, message: "bad gateway" }), true);
// Real mistakes are not retried
assert.equal(isRetryableAiError({ customErrorData: { status: 404 }, message: "model not found" }), false);
assert.equal(isRetryableAiError(new Error("[401 ] App Check token is invalid")), false);
assert.equal(isRetryableAiError(new Error("[400 ] bad request")), false);

// Daily free quota used up is not retried
assert.equal(isRetryableAiError(new Error("[429 ] You exceeded your current quota ... Generate content requests per day limit exceeded on Free Tier.")), false);
assert.equal(isDailyQuotaError(new Error("requests per day limit exceeded on Free Tier")), true);

// Network blip retries and succeeds; 503 high demand stops immediately for instant model failover
let calls = 0;
const ok = await withAiRetry(async () => {
  calls++;
  if (calls < 2) throw new Error("Failed to fetch");
  return "done";
}, [0]);
assert.equal(ok, "done");
assert.equal(calls, 2);

// A 404 stops at once
let calls404 = 0;
await assert.rejects(withAiRetry(async () => { calls404++; throw new Error("[404 ] not found"); }, [0, 0]));
assert.equal(calls404, 1);

// High demand (500/503) does not retry the same model (1 call only)
let callsBusy = 0;
await assert.rejects(withAiRetry(async () => { callsBusy++; throw new Error("[503 ] high demand"); }, [0, 0]));
assert.equal(callsBusy, 1);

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

// Quota, 404, 429, 503 high demand & timeout switch models; App Check does not
assert.equal(shouldSwitchCloudModel(new Error("[429 ] You exceeded your current quota, generate_content_free_tier_requests, limit: 20")), true);
assert.equal(shouldSwitchCloudModel({ customErrorData: { status: 404 }, message: "model is no longer available" }), true);
assert.equal(shouldSwitchCloudModel(new Error("[503 ] This model is currently experiencing high demand.")), true);
assert.equal(shouldSwitchCloudModel(new Error("Request timed out")), true);
assert.equal(shouldSwitchCloudModel(new Error("[401 ] App Check token is invalid")), false);

// Only daily-quota / 404 errors are persisted for the rest of the Pacific day (not transient 503)
assert.equal(shouldSkipModelForDay(new Error("[429 ] exceeded your current quota per day Free Tier")), true);
assert.equal(shouldSkipModelForDay({ customErrorData: { status: 404 }, message: "not found" }), true);
assert.equal(shouldSkipModelForDay(new Error("[503 ] high demand")), false);

// Pacific day key flips at midnight America/Los_Angeles (07:59Z -> previous day, 08:01Z -> next day in standard time)
assert.equal(pacificDayKey(new Date("2026-11-30T07:59:00Z")), "2026-11-29");
assert.equal(pacificDayKey(new Date("2026-11-30T08:01:00Z")), "2026-11-30");

// First model hits 503 high demand → immediately switches to second model without banning first model for the day
clearSkippedCloudModels();
const triedBusy: string[] = [];
const okAfterBusy = await runWithCloudModels(
  (name) => ({ name }) as never,
  async (m) => {
    const name = (m as unknown as { name: string }).name;
    triedBusy.push(name);
    if (triedBusy.length === 1) throw new Error("[503 ] high demand");
    return `answered by ${name}`;
  },
  shouldSwitchCloudModel,
);
assert.deepEqual(triedBusy, [CLOUD_MODELS[0], CLOUD_MODELS[1]]);
assert.equal(okAfterBusy, `answered by ${CLOUD_MODELS[1]}`);
assert.equal(getSkippedCloudModels().has(CLOUD_MODELS[0]), false);

// First model hits daily quota → switches to second model AND skips first model on subsequent prompts today,
// then resets after Pacific midnight
clearSkippedCloudModels();
const day1 = new Date("2026-11-30T20:00:00Z").getTime();
const day2 = new Date("2026-12-01T08:05:00Z").getTime();
const tried: string[] = [];
const answer = await runWithCloudModels(
  (name) => ({ name }) as never,
  async (m) => {
    const name = (m as unknown as { name: string }).name;
    tried.push(name);
    if (name === CLOUD_MODELS[0]) throw new Error("[429 ] exceeded your current quota per day Free Tier");
    return `answered by ${name}`;
  },
  shouldSwitchCloudModel,
  { now: () => day1 },
);
assert.deepEqual(tried, [CLOUD_MODELS[0], CLOUD_MODELS[1]]);
assert.equal(answer, `answered by ${CLOUD_MODELS[1]}`);
assert.equal(getSkippedCloudModels(new Date(day1)).has(CLOUD_MODELS[0]), true);

// Next prompt same Pacific day skips model 0 directly
const triedNext: string[] = [];
await runWithCloudModels(
  (name) => ({ name }) as never,
  async (m) => {
    triedNext.push((m as unknown as { name: string }).name);
    return "ok";
  },
  shouldSwitchCloudModel,
  { now: () => day1 + 60_000 },
);
assert.deepEqual(triedNext, [CLOUD_MODELS[1]]);

// Next Pacific day resets the skip list so model 0 is tried first again
assert.equal(getSkippedCloudModels(new Date(day2)).has(CLOUD_MODELS[0]), false);

// Overall deadline stops a stalled model promptly and fails over
clearSkippedCloudModels();
const triedTimeout: string[] = [];
const timedOk = await runWithCloudModels(
  (name) => ({ name }) as never,
  async (m) => {
    const name = (m as unknown as { name: string }).name;
    triedTimeout.push(name);
    if (name === CLOUD_MODELS[0]) {
      await new Promise((r) => setTimeout(r, 200));
    }
    return `fast ${name}`;
  },
  shouldSwitchCloudModel,
  { callTimeoutMs: 25, deadlineMs: 120 },
);
assert.deepEqual(triedTimeout, [CLOUD_MODELS[0], CLOUD_MODELS[1]]);
assert.equal(timedOk, `fast ${CLOUD_MODELS[1]}`);
clearSkippedCloudModels();

console.log("retry tests ok");
