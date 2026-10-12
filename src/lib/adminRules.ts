// Time is informational only: account access changes solely through manual status.
export function accountDays(start: string, now = Date.now()) {
  return Math.max(0, Math.floor((now - Date.parse(start)) / 86400000));
}
export function accountEnabled(status: string | undefined, isAdmin = false) {
  return isAdmin || status === 'active';
}