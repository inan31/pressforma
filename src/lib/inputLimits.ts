// Safety ceiling for typed calculation numbers so absurd values (10 crore+) can't freeze the phone.
export const MAX_INPUT = 10_000_000; // 1 crore
export const clampInput = (n: number) => (Number.isFinite(n) ? Math.max(-MAX_INPUT, Math.min(MAX_INPUT, n)) : 0);
export const isOverLimit = (raw: string) => {
  const n = parseFloat(String(raw).replace(/,/g, ""));
  return Number.isFinite(n) && Math.abs(n) > MAX_INPUT;
};
