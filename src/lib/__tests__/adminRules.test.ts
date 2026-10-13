import { accountDays, accountEnabled, subscriptionExpired } from '../adminRules';
function same(actual: unknown, expected: unknown) {
  if (actual !== expected) throw new Error(`Expected ${expected}, got ${actual}`);
}
const start = '2026-01-01T00:00:00Z';
same(accountDays(start, Date.parse('2026-01-31T00:00:00Z')), 30);
same(accountEnabled('active'), true);
same(accountEnabled('hold'), false);
same(accountEnabled(undefined), false);
same(accountDays(start, Date.parse('2027-01-01T00:00:00Z')), 365);
same(accountEnabled('active'), true); // Elapsed time never expires access.
same(subscriptionExpired(null), false);
same(subscriptionExpired('2026-10-13', '2026-10-13'), false); // Last day still active.
same(subscriptionExpired('2026-10-12', '2026-10-13'), true);
same(accountEnabled('active', false, '2026-10-12'), false); // Expired membership blocks.
same(accountEnabled('active', false, '2099-01-01'), true);
same(accountEnabled('hold', false, '2099-01-01'), false); // Hold wins over valid membership.
same(accountEnabled('hold', true, '2020-01-01'), true); // Admin bypasses hold and expiry.
console.log('Manual account status tests passed');