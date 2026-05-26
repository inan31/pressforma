/** Ensure price text starts with ৳ symbol */
export const ensureTaka = (text: string | null | undefined): string => {
  if (!text || !text.trim()) return text || '';
  const trimmed = text.trim();
  return trimmed.startsWith('৳') ? trimmed : `৳${trimmed}`;
};

/** Ensure unit text starts with " / " */
export const ensureSlash = (text: string | null | undefined): string => {
  if (!text || !text.trim()) return text || '';
  const trimmed = text.trim();
  return trimmed.startsWith('/') ? trimmed : ` / ${trimmed}`;
};

export type PriceEntry = { price: string; details: string };

/** Parse price_text which can be JSON array or legacy plain string */
export const parsePrices = (raw: string | null | undefined): PriceEntry[] => {
  if (!raw || !raw.trim()) return [];
  const trimmed = raw.trim();
  if (trimmed.startsWith('[')) {
    try {
      const arr = JSON.parse(trimmed);
      if (Array.isArray(arr)) {
        return arr
          .map((e: any) => ({ price: (e?.price || '').toString(), details: (e?.details || '').toString() }))
          .filter((e) => e.price || e.details);
      }
    } catch { /* fallthrough */ }
  }
  return [{ price: trimmed, details: '' }];
};

/** Get the first/primary price string for cards & lists */
export const getPrimaryPriceText = (raw: string | null | undefined): string => {
  const entries = parsePrices(raw);
  return entries[0]?.price || '';
};
