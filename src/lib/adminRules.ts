// Time is informational only: account access changes solely through manual status.
export function accountDays(start: string, now = Date.now()) {
  return Math.max(0, Math.floor((now - Date.parse(start)) / 86400000));
}
export function subscriptionExpired(end: string | null | undefined, now = new Date().toISOString().slice(0, 10)) {
  return Boolean(end) && String(end) < now;
}
export function accountEnabled(status: string | undefined, isAdmin = false, subscriptionEnd?: string | null) {
  return isAdmin || (status === 'active' && !subscriptionExpired(subscriptionEnd));
}