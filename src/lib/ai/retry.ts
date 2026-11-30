// Error classification & failover helpers for Firebase AI Logic calls.
// Quota, 404, 429, 500/503 high-demand and timeouts fail over immediately to the next cloud model
// instead of waiting on same-model retries; only brief transport blips retry once.

const BUSY_OR_TIMEOUT = /\b(429|500|502|503|504)\b|high demand|overloaded|unavailable|resource[_ ]exhausted|internal|timed? ?out|timeout|aborted|failed to fetch|network/i;
const NO_SAME_MODEL_RETRY = /\b(429|500|503)\b|high demand|overloaded|unavailable|resource[_ ]exhausted|timed? ?out|timeout|aborted/i;
const TRANSPORT_BLIP = /\b(502|504)\b|failed to fetch|network/i;

export type AiErrorKind = "offline" | "daily_quota" | "app_check" | "busy" | "unknown";

function errStatus(err: unknown): number | undefined {
  const e = err as { status?: number; customErrorData?: { status?: number } } | null;
  const status = e?.customErrorData?.status ?? e?.status;
  return typeof status === "number" ? status : undefined;
}

function errText(err: unknown): string {
  const e = err as { message?: string; code?: string } | null;
  return `${e?.code ?? ""} ${e?.message ?? String(err ?? "")}`;
}

/** Daily free-tier quota used up: waiting seconds won't help, so never retry. */
export function isDailyQuotaError(err: unknown): boolean {
  return /per ?day|free[_ ]tier|exceeded your current quota/i.test(errText(err));
}

/** Model retired or unsupported (404): skip it for the rest of the day and move on. */
export function isModelUnavailableError(err: unknown): boolean {
  const status = errStatus(err);
  const text = errText(err);
  return status === 404 || /\b404\b|not[_ ]found|no longer available|not supported for generateContent/i.test(text);
}

/** Persist this model in the per-device daily skip list (daily quota exhausted or 404/retired). */
export function shouldSkipModelForDay(err: unknown): boolean {
  return isDailyQuotaError(err) || isModelUnavailableError(err);
}

/** Firebase App Check / auth rejection (401/403 or invalid token). */
export function isAppCheckError(err: unknown): boolean {
  const status = errStatus(err);
  const text = errText(err);
  if (/app[- ]?check|recaptcha|attestation/i.test(text)) return true;
  if (status === 401 || status === 403) return true;
  return /\b(401|403)\b/.test(text);
}

/** Temporary server busy / rate-limit / timeout / network failure. */
export function isBusyAiError(err: unknown): boolean {
  if (isDailyQuotaError(err) || isAppCheckError(err) || isModelUnavailableError(err)) return false;
  const status = errStatus(err);
  if (typeof status === "number") {
    if (status === 429 || status >= 500) return true;
    if (status >= 400) return false;
  }
  const text = errText(err);
  if (/\b(400|401|403|404)\b/.test(text)) return false;
  return BUSY_OR_TIMEOUT.test(text);
}

/** The cloud model itself is out of quota or no longer offered: another model may still answer. */
export function shouldSwitchCloudModel(err: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
  if (isAppCheckError(err)) return false;
  if (shouldSkipModelForDay(err)) return true;
  return isBusyAiError(err);
}

export function isRetryableAiError(err: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
  if (shouldSkipModelForDay(err) || isAppCheckError(err)) return false;
  const status = errStatus(err);
  const text = errText(err);
  // Never stall retrying the same model on quota/high-demand/timeout — fail over immediately.
  if (status === 429 || status === 500 || status === 503) return false;
  if (NO_SAME_MODEL_RETRY.test(text)) return false;
  if (typeof status === "number") {
    if (status === 502 || status === 504) return true;
    if (status >= 400) return false;
  }
  if (/\b(400|401|403|404)\b/.test(text)) return false;
  return TRANSPORT_BLIP.test(text);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Run fn, retrying only brief transport blips so busy/quota models fail over at once. */
export async function withAiRetry<T>(fn: () => Promise<T>, delays: number[] = [600]): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt === delays.length || !isRetryableAiError(err)) break;
      if (delays[attempt] > 0) await sleep(delays[attempt]);
    }
  }
  throw lastErr;
}

/** Classify a Firebase AI failure into a clear user-facing category. */
export function classifyAiError(err: unknown, opts?: { offline?: boolean }): AiErrorKind {
  const offline = opts?.offline ?? (typeof navigator !== "undefined" && navigator.onLine === false);
  if (offline) return "offline";
  if (isDailyQuotaError(err)) return "daily_quota";
  if (isAppCheckError(err)) return "app_check";
  if (isBusyAiError(err)) return "busy";
  return "unknown";
}

/** Clear English message for a Firebase AI failure so work never stalls. */
export function friendlyAiError(err: unknown, opts?: { offline?: boolean }): string {
  const kind = classifyAiError(err, opts);
  if (kind === "offline") {
    return "No internet connection. On-device AI is not ready on this browser — you can fill the form manually.";
  }
  if (kind === "daily_quota") {
    return "Today's free Google Cloud AI quota is used up. Try again later or fill the calculator manually.";
  }
  if (kind === "app_check") {
    return "Firebase App Check blocked this request (401/403). Add your reCAPTCHA v3 key in Firebase Setup, keep App Check unenforced, or fill manually.";
  }
  if (kind === "busy") {
    return "Google Cloud AI is experiencing high demand right now. Please try again in a moment, or fill manually.";
  }
  return "Firebase AI could not answer right now. Please try again or fill the calculator manually.";
}
