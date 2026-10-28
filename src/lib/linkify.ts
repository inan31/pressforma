const RE = /((?:https?:\/\/|www\.)[^\s<>"']+|\b(?:wa\.me|chat\.whatsapp\.com|m\.me|t\.me|fb\.com|facebook\.com|youtu\.be|youtube\.com)\/[^\s<>"']*)/gi;

/** Splits text into plain parts and link parts; trailing punctuation stays outside the link. */
export function splitLinks(text: string): { text: string; href?: string }[] {
  const out: { text: string; href?: string }[] = [];
  let last = 0;
  for (const m of text.matchAll(RE)) {
    let url = m[0];
    const trail = url.match(/[.,;:!?)\]।]+$/)?.[0] ?? "";
    if (trail) url = url.slice(0, -trail.length);
    const start = m.index ?? 0;
    if (start > last) out.push({ text: text.slice(last, start) });
    out.push({ text: url, href: /^https?:\/\//i.test(url) ? url : `https://${url}` });
    last = start + url.length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}
