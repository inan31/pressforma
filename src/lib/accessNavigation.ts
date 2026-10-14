/** Preserve the chosen calculator mode without permitting external login redirects. */
export function loginDestination(from: unknown): string {
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//') || /[\\\u0000-\u001f]/.test(from)) return '/account';
  const url = new URL(from, 'https://pressforma.invalid');
  if (url.origin !== 'https://pressforma.invalid' || ['/auth', '/reset-password'].includes(url.pathname)) return '/account';
  return url.pathname + url.search + url.hash;
}