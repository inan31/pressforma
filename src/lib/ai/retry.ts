// Retry helper for Firebase AI Logic calls: Google sometimes answers "high demand" (500/503),
// rate-limits (429) or hangs. Those are retried with a short backoff; real mistakes are not.

const RETRYABLE = /\b(429|500|502|503|504)\b|high demand|overloaded|unavailable|resource[_ ]exhausted|internal|timed? ?out|timeout|aborted|failed to fetch|network/i;

/** Daily free-tier quota used up: waiting seconds won't help, so never retry. */
export function isDailyQuotaError(err: unknown): boolean {
  const msg = String((err as { message?: string } | null)?.message ?? err ?? "");
  return /per ?day|free[_ ]tier|exceeded your current quota/i.test(msg);
}

export function isRetryableAiError(err: unknown): boolean {
  if (isDailyQuotaError(err)) return false;
  const e = err as { status?: number; customErrorData?: { status?: number }; message?: string; code?: string } | null;
  const status = e?.customErrorData?.status ?? e?.status;
  if (typeof status === "number") {
    if (status === 429 || status >= 500) return true;
    if (status >= 400) return false;
  }
  const text = `${e?.code ?? ""} ${e?.message ?? String(err ?? "")}`;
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

/** Plain bilingual message for a Firebase AI failure (shown to the shop user). */
export function friendlyAiError(err: unknown): string {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return "ইন্টারনেট নেই — No internet connection.";
  }
  if (isDailyQuotaError(err)) {
    return "আজকের ফ্রি Google AI সীমা শেষ — Today's free Google AI limit is used up. Try again later.";
  }
  if (isRetryableAiError(err)) {
    return "Google AI এখন ব্যস্ত, একটু পরে আবার চাপুন — Google AI is busy right now, please try again.";
  }
  return "Google Firebase AI উত্তর দিতে পারেনি — Firebase AI could not answer. Please try again.";
}
