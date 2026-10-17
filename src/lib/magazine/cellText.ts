// Picture-cell text: at most two balanced lines, sized by both width and height so it never leaves its zone.

/** Split a label into at most 2 balanced lines on spaces/dashes; a lone "/" never gets its own line. */
export function wrap2(label: string): string[] {
  const text = label.trim();
  if (text.length <= 8) return [text];
  const pieces = text.split(/(?<=[–-])|\s+/).filter((t) => t && t !== "/");
  if (pieces.length < 2) return [text];
  const join = (ps: string[]) => ps.reduce((acc, p) => (acc === "" ? p : /[–-]$/.test(acc) ? acc + p : `${acc} ${p}`), "");
  let best: string[] = [text], score = Infinity;
  for (let i = 1; i < pieces.length; i++) {
    const a = join(pieces.slice(0, i)), b = join(pieces.slice(i));
    const s = Math.max(a.length, b.length);
    if (s < score) { score = s; best = [a, b]; }
  }
  return best;
}

/** Font size so every line fits zoneW wide and all lines fit zoneH tall. */
export function fitText(lines: string[], zoneW: number, zoneH: number, base: number): number {
  const longest = Math.max(1, ...lines.map((l) => l.length));
  return Math.max(0.1, Math.min(base, (zoneW * 0.9) / (longest * 0.6), zoneH / (lines.length * 1.2)));
}
