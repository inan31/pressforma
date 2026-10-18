// Held/expired members: which pages stay open (view only) and which of them get the no-edit guard.
export const READ_ONLY_OK = ['/', '/account', '/contact', '/about', '/terms-privacy', '/refund-policy', '/quotes', '/notes', '/recycle-bin', '/books', '/memory-usage', '/orders', '/parties', '/today'];
const GUARDED = ['/notes', '/orders', '/parties', '/today', '/recycle-bin', '/quotation'];
const under = (p: string, a: string) => p === a || (a !== '/' && p.startsWith(a + '/'));

/** A saved cash memo (/quotation?id=…) may be viewed; a blank new memo may not. */
export function readOnlyAllowed(path: string, search = '') {
  if (path === '/quotation') return new URLSearchParams(search).has('id');
  return READ_ONLY_OK.some(a => under(path, a));
}
export const readOnlyGuarded = (path: string) => GUARDED.some(a => under(path, a));
