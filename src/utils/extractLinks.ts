export const extractLinks = (text: string): string[] => {
  if (!text) return [];
  const re = /(https?:\/\/[^\s<>"')]+)|(\bwww\.[^\s<>"')]+)/gi;
  const matches = text.match(re) || [];
  return Array.from(new Set(matches.map((u) => (u.startsWith("http") ? u : `https://${u}`))));
};

export const hostnameOf = (url: string): string => {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
};
