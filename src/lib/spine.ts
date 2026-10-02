// Book cover spine (put) size. Size-only helper: never touches pricing.
// Shop rule: spine mm = pages × gsm ÷ 2000, plus a small extra (1–2 mm).
export const MM_PER_IN = 25.4;
export const COVER_BLEED_MM = 2;

export interface SpineInput { pages: number; gsm: number; extraMm: number; pageWmm: number; pageHmm: number; }

export function spineMm(pages: number, gsm: number) {
  return (pages * gsm) / 2000;
}

export function calcSpine(i: SpineInput) {
  if (!(i.pages > 0) || !(i.gsm > 0)) return null;
  const raw = spineMm(i.pages, i.gsm);
  const spine = raw + Math.max(0, i.extraMm || 0);
  const hasPage = i.pageWmm > 0 && i.pageHmm > 0;
  const openW = hasPage ? i.pageWmm * 2 + spine : 0;
  const openH = hasPage ? i.pageHmm : 0;
  return {
    raw, spine, hasPage, openW, openH,
    withBleedW: hasPage ? openW + COVER_BLEED_MM * 2 : 0,
    withBleedH: hasPage ? openH + COVER_BLEED_MM * 2 : 0,
  };
}
