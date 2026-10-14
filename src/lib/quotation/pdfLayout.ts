/** Presentation geometry only; never changes quotation amounts or saved data. */
export function containSignature(width: number, height: number, maxW = 110, maxH = 44) {
  if (!(width > 0 && height > 0)) return { w: 0, h: 0 };
  const scale = Math.min(maxW / width, maxH / height);
  return { w: width * scale, h: height * scale };
}

export function linesOnPage(y: number, bottom: number, lineHeight: number, padding: number) {
  return Math.max(0, Math.floor((bottom - y - padding) / lineHeight));
}