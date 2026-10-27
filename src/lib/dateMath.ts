/** Calendar-date helpers for membership forms (YYYY-MM-DD, no time-zone drift). */
const ms = (d: string) => Date.parse(d + 'T00:00:00Z');
/** Today's date on this device, as YYYY-MM-DD. */
export function todayLocal(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
/** start + days, e.g. addDays('2026-10-27', 30) = '2026-11-26'. */
export function addDays(start: string, days: number) {
  return new Date(ms(start) + days * 86400000).toISOString().slice(0, 10);
}
/** Whole days from start to end, or null when either is missing. */
export function daysBetween(start: string, end: string) {
  if (!start || !end) return null;
  return Math.round((ms(end) - ms(start)) / 86400000);
}
