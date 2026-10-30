/** Phone helpers shared by sign-up, sign-in, reset and admin search. */

/** National part: digits only, leading trunk "0" dropped (01850… → 1850…). */
export function nationalDigits(raw: string): string {
  return raw.replace(/\D/g, "").replace(/^0+/, "");
}

/** E.164 from dial code + national number, e.g. ("+880","01850 880083") → "+8801850880083". */
export function toE164(dial: string, raw: string): string {
  const d = dial.replace(/\D/g, "");
  let n = raw.replace(/\D/g, "");
  if (d && n.startsWith(d) && n.length > d.length + 6) n = n.slice(d.length); // pasted with code
  n = n.replace(/^0+/, "");
  return d && n ? `+${d}${n}` : "";
}

/** Search key: last 10 digits, so "+880 1850…", "01850…" and "1850…" all match. */
export function phoneSearchKey(raw: string): string {
  const n = raw.replace(/\D/g, "");
  return n.length >= 7 ? n.slice(-10) : n;
}

/** Seconds left before another code/link may be requested. */
export function resendWait(lastSentMs: number | null, nowMs: number, gapSec = 60): number {
  if (!lastSentMs) return 0;
  return Math.max(0, Math.ceil(gapSec - (nowMs - lastSentMs) / 1000));
}
