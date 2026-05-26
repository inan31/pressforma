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
