import { accountDays, accountEnabled } from '../adminRules';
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
console.log('Manual account status tests passed');