export const RETENTION_DAYS = 30;
export const RETENTION_MS = RETENTION_DAYS * 24 * 60 * 60 * 1000;
export function remainingDays(deletedAt: string, now = Date.now()): number {
  return Math.max(0, Math.ceil((Date.parse(deletedAt) + RETENTION_MS - now) / 86400000));
}
export function canRestore(deletedAt: string, now = Date.now()): boolean {
  return Number.isFinite(Date.parse(deletedAt)) && now < Date.parse(deletedAt) + RETENTION_MS;
}
/** Each member's bin empties every 30 days, counted from the day their account opened. */
export function nextBinEmpty(accountStart: string | null | undefined, now = Date.now()): { at: number; daysLeft: number } {
  const d = RETENTION_MS; const a = accountStart ? Date.parse(accountStart) : NaN;
  const base = Number.isFinite(a) && a <= now ? a : now;
  const at = base + (Math.floor((now - base) / d) + 1) * d;
  return { at, daysLeft: Math.max(1, Math.ceil((at - now) / 86400000)) };
}

/** Market rates open only for admins or members whose plan includes the market package. The main app alone never opens it. */
export const marketAllowed = (isAdmin: boolean, addonMarket: boolean | undefined, enabled: boolean) => isAdmin || (!!addonMarket && enabled);
