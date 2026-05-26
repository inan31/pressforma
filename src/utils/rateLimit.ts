const lastSubmitTimes: Record<string, number> = {};

/**
 * Client-side rate limiter. Returns remaining cooldown seconds, or 0 if allowed.
 * @param key Unique key for the action (e.g. "quotation", "review")
 * @param cooldownSeconds Minimum seconds between submissions
 */
export function checkRateLimit(key: string, cooldownSeconds = 30): number {
  const now = Date.now();
  const last = lastSubmitTimes[key] || 0;
  const elapsed = (now - last) / 1000;
  if (elapsed < cooldownSeconds) {
    return Math.ceil(cooldownSeconds - elapsed);
  }
  return 0;
}

export function recordSubmission(key: string) {
  lastSubmitTimes[key] = Date.now();
}
