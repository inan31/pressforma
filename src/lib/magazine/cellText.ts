// Picture-cell text: at most two balanced lines, sized by both width and height so it never leaves its zone.

/** Approximate printed width in em: Bengali below/above marks take no slot, side vowel signs take a narrow slot. */
export function textEm(s: string): number {
  let w = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    if (c === 0x0981 || c === 0x09bc || (c >= 0x09c1 && c <= 0x09c4) || c === 0x09d7 || c === 0x200c || c === 0x200d) continue;
    if (c === 0x09cd) { w += 0.3; continue; } // hasanta: conjunct partly overlaps
    if ((c >= 0x09be && c <= 0x09c0) || (c >= 0x09c7 && c <= 0x09cc) || c === 0x0982 || c === 0x0983) { w += 0.45; continue; }
    w += c >= 0x0980 && c <= 0x09ff ? 0.75 : c === 0x20 ? 0.3 : 0.6;
  }
  return Math.max(0.6, w);
}

/** Split a label into at most 2 balanced lines on spaces/dashes; a lone "/" never gets its own line. */
export function wrap2(label: string): string[] {
  const text = label.trim();
  if (textEm(text) <= 4.2) return [text];
  const pieces = text.split(/(?<=[–-])|\s+/).filter((t) => t && t !== "/");
  if (pieces.length < 2) return [text];
  const join = (ps: string[]) => ps.reduce((acc, p) => (acc === "" ? p : /[–-]$/.test(acc) ? acc + p : `${acc} ${p}`), "");
  let best: string[] = [text], score = Infinity;
  for (let i = 1; i < pieces.length; i++) {
    const a = join(pieces.slice(0, i)), b = join(pieces.slice(i));
    const s = Math.max(textEm(a), textEm(b));
    if (s < score) { score = s; best = [a, b]; }
  }
  return best;
}

/** Font size so every line fits zoneW wide and all lines fit zoneH tall. */
export function fitText(lines: string[], zoneW: number, zoneH: number, base: number): number {
  const longest = Math.max(...lines.map(textEm));
  return Math.max(1e-4, Math.min(base, (zoneW * 0.88) / longest, zoneH / (lines.length * 1.2)));
}
