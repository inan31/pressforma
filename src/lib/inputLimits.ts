// Safety ceiling for typed calculation numbers so absurd values (10 crore+) can't freeze the phone.
export const MAX_INPUT = 10_000_000; // 1 crore
export const clampInput = (n: number) => (Number.isFinite(n) ? Math.max(-MAX_INPUT, Math.min(MAX_INPUT, n)) : 0);
export const isOverLimit = (raw: string) => {
  const n = parseFloat(String(raw).replace(/,/g, ""));
  return Number.isFinite(n) && Math.abs(n) > MAX_INPUT;
};

// Per-field ceilings: typing past these is blocked outright (see Layout NumberLimitWatch).
export const LIMITS = { pages: 10_000, qty: 10_000_000, size: 999, price: 9_999_999, percent: 1_000, other: 10_000_000 } as const;
export function limitForLabel(text: string): number {
  const t = text.toLowerCase();
  if (/%|শতাংশ|percent|vat|ভ্যাট|লাভ|profit/.test(t)) return LIMITS.percent;
  if (/পৃষ্ঠা|পাতা|page|leaf|leaves/.test(t)) return LIMITS.pages;
  if (/চওড়া|লম্বা|প্রস্থ|দৈর্ঘ্য|মাপ|width|height|length|size|ফুট|feet|inch|ইঞ্চি|গ্রিপার|gripper|মার্জিন|margin|ফাঁক|gap|ব্লিড|bleed/.test(t)) return LIMITS.size;
  if (/দাম|রেট|price|rate|৳|খরচ|cost|টাকা/.test(t)) return LIMITS.price;
  if (/কপি|copies|copy|qty|পরিমাণ|quantity|সংখ্যা|পিস|piece/.test(t)) return LIMITS.qty;
  return LIMITS.other;
}
export function exceeds(next: string, max: number): boolean {
  const n = parseFloat(String(next).replace(/,/g, ""));
  return Number.isFinite(n) && Math.abs(n) > max;
}
