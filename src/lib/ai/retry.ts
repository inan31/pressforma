// Retry helper for Firebase AI Logic calls: Google sometimes answers "high demand" (500/503),
// rate-limits (429) or hangs. Those are retried with a short backoff; real mistakes are not.

const RETRYABLE = /\b(429|500|502|503|504)\b|high demand|overloaded|unavailable|resource[_ ]exhausted|internal|timed? ?out|timeout|aborted|failed to fetch|network/i;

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

/** The cloud model itself is out of quota or no longer offered: another model may still answer. */
export function shouldSwitchCloudModel(err: unknown): boolean {
  const status = errStatus(err);
  const text = errText(err);
  if (isDailyQuotaError(err)) return true;
  if (status === 404 || /\b404\b|not[_ ]found|no longer available|not supported for generateContent/i.test(text)) return true;
  return status === 429 || /\b429\b|resource[_ ]exhausted/i.test(text);
}

/** Firebase App Check / auth rejection (401/403 or invalid token). */
export function isAppCheckError(err: unknown): boolean {
  const status = errStatus(err);
  const text = errText(err);
  if (/app[- ]?check|recaptcha|attestation/i.test(text)) return true;
  if (status === 401 || status === 403) return true;
  return /\b(401|403)\b/.test(text);
}

export function isRetryableAiError(err: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
  if (isDailyQuotaError(err)) return false;
  if (isAppCheckError(err)) return false;
  const status = errStatus(err);
  if (typeof status === "number") {
    if (status === 429 || status >= 500) return true;
    if (status >= 400) return false;
  }
  const text = errText(err);
  if (/\b(400|401|403|404)\b/.test(text)) return false;
  return RETRYABLE.test(text);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Run fn, retrying only temporary Google AI errors. delays.length = number of extra tries. */
export async function withAiRetry<T>(fn: () => Promise<T>, delays: number[] = [1500, 4000]): Promise<T> {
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
  if (isRetryableAiError(err)) return "busy";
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
