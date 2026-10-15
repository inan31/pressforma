/** Reference photos remain readable; targets are not mandatory byte caps. */
export const PHOTO_MAX_EDGE = 1600;
export const PHOTO_TARGET_BYTES = 300 * 1024;
/** Photos at or below this size are stored untouched. */
export const PHOTO_SKIP_BYTES = 150 * 1024;
/** Compressed photos never go below this size (readability floor). */
export const PHOTO_MIN_BYTES = 150 * 1024;
export const VIDEO_INPUT_MAX_BYTES = 100 * 1024 * 1024;
export const VIDEO_OUTPUT_MAX_BYTES = 50 * 1024 * 1024;
export function mediaDimensions(w: number, h: number, max = PHOTO_MAX_EDGE) {
  const scale = Math.min(1, max / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}
export function isVideoPath(path: string) { return /\.mp4$/i.test(path); }
export function smallerBlob(original: Blob, candidate: Blob) { return candidate.size < original.size ? candidate : original; }
export function shouldSkipPhoto(bytes: number) { return bytes <= PHOTO_SKIP_BYTES; }
/** Pick a compressed candidate (ordered high→low quality): first ≥ floor and ≤ target; else smallest ≥ floor; else the original. */
export function pickPhoto<T extends { size: number }>(original: T, candidates: T[]): T {
  const ok = candidates.filter(c => c.size >= PHOTO_MIN_BYTES && c.size < original.size);
  return ok.find(c => c.size <= PHOTO_TARGET_BYTES) ?? ok[ok.length - 1] ?? original;
}
