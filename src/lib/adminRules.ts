// Time is informational only: account access changes solely through manual status.
export function accountDays(start: string, now = Date.now()) {
  return Math.max(0, Math.floor((now - Date.parse(start)) / 86400000));
}
export function subscriptionExpired(end: string | null | undefined, now = new Date().toISOString().slice(0, 10)) {
  return Boolean(end) && String(end) < now;
}
export function accountEnabled(status: string | undefined, isAdmin = false, subscriptionEnd?: string | null, trialEnd?: string | null, now = Date.now()) {
  return isAdmin || (status === 'active' && !subscriptionExpired(subscriptionEnd)) || (status !== 'blocked' && !!trialEnd && Date.parse(trialEnd) > now);
}
const day = (d: string) => Date.parse(d + 'T00:00:00Z');
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** Expired (or never set) periods restart from today; active periods continue from their end. */
export function extendEnd(end: string | null | undefined, days: number, today = new Date().toISOString().slice(0, 10)) {
  const base = end && end >= today ? end : today;
  return iso(day(base) + days * 86400000);
}
export type SubState = 'expired' | 'soon' | 'active' | 'none';
export function subscriptionState(end: string | null | undefined, today = new Date().toISOString().slice(0, 10)): SubState {
  if (!end) return 'none';
  if (end < today) return 'expired';
  return day(end) - day(today) <= 7 * 86400000 ? 'soon' : 'active';
}

export const hasNoPayment = (lastPaid: string | null | undefined) => !lastPaid;
export const hasArrears = (marked: boolean | undefined) => marked === true;
export const validMembershipDates = (start: string, end: string) => !start || !end || start <= end;
export const newWithin30Days = (created: string, now: number) => Date.parse(created) >= now - 30 * 86400000 && Date.parse(created) <= now;

export const DEFAULT_WARN_DAYS = 5;
/** Membership warning shown to the member: from `warnDays` (admin-chosen, default 5) before the end date, and after it has passed. */
export function expiryNotice(end: string | null | undefined, today = new Date().toISOString().slice(0, 10), warnDays = DEFAULT_WARN_DAYS) {
  if (!end) return null;
  const days = Math.round((day(end) - day(today)) / 86400000);
  if (days < 0) return { days: 0, expired: true };
  return days <= warnDays ? { days, expired: false } : null;
}
/** A device must sign out when the admin forced a sign-out after this session started. */
export const mustSignOut = (forcedAt: string | null | undefined, signedInAt: string | null | undefined) =>
  Boolean(forcedAt && signedInAt && Date.parse(forcedAt) > Date.parse(signedInAt));
/** Online if this device reported within the last 3 minutes. */
export const isOnline = (lastSeen: string | null | undefined, now = Date.now()) => Boolean(lastSeen) && now - Date.parse(String(lastSeen)) < 3 * 60000;
