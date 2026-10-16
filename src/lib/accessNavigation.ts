/** Everyone lands on Home after signing in (owner's rule); input is ignored on purpose. */
export function loginDestination(_from?: unknown): string {
  return '/';
}
