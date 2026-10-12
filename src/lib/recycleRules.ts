export const RETENTION_DAYS = 30;
export const RETENTION_MS = RETENTION_DAYS * 24 * 60 * 60 * 1000;
export function remainingDays(deletedAt: string, now = Date.now()): number {
  return Math.max(0, Math.ceil((Date.parse(deletedAt) + RETENTION_MS - now) / 86400000));
}
export function canRestore(deletedAt: string, now = Date.now()): boolean {
  return Number.isFinite(Date.parse(deletedAt)) && now < Date.parse(deletedAt) + RETENTION_MS;
}