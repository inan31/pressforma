/** Navigation only; never used for authorization. */
export const ADMIN_RETURN_KEY = 'pf-admin-return';
const workPaths = ['/', '/job', '/gang', '/quotes', '/quotation', '/books', '/orders', '/parties', '/today', '/notes', '/settings', '/market-rates', '/recycle-bin', '/memory-usage', '/about', '/our-customers', '/contact', '/terms-privacy', '/refund-policy', '/cutting'];
export function adminReturnPath(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u001f]/.test(value)) return '/';
  const path = value.split(/[?#]/)[0];
  return workPaths.includes(path) || /^\/(orders|parties|notes)\/[\w-]+$/.test(path) ? value : '/';
}
export function rememberWorkPath(path: string) {
  const safe = adminReturnPath(path);
  if (safe !== path) return;
  try { sessionStorage.setItem(ADMIN_RETURN_KEY, safe); } catch { /* navigation still works without storage */ }
}
export function readAdminReturnPath() {
  try { return adminReturnPath(sessionStorage.getItem(ADMIN_RETURN_KEY)); } catch { return '/'; }
}