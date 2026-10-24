import { expiryNotice, isOnline, mustSignOut } from '../adminRules';
import { accountDays, accountEnabled, subscriptionExpired, extendEnd, subscriptionState, hasNoPayment, hasArrears, validMembershipDates, newWithin30Days } from '../adminRules';
function same(actual: unknown, expected: unknown) {
  if (actual !== expected) throw new Error(`Expected ${expected}, got ${actual}`);
}
const start = '2026-01-01T00:00:00Z';
same(accountDays(start, Date.parse('2026-01-31T00:00:00Z')), 30);
same(accountEnabled('active'), true);
same(accountEnabled('hold'), false);
same(accountEnabled('hold', false, null, '2026-01-05T00:00:00Z', Date.parse('2026-01-04T00:00:00Z')), true);
same(accountEnabled('hold', false, null, '2026-01-03T00:00:00Z', Date.parse('2026-01-04T00:00:00Z')), false);
same(accountEnabled('blocked', false, null, '2026-01-05T00:00:00Z', Date.parse('2026-01-04T00:00:00Z')), false);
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
same(extendEnd('2026-01-01', 30, '2026-10-13'), '2026-11-12'); // Expired: from today.
same(extendEnd('2026-10-20', 30, '2026-10-13'), '2026-11-19'); // Active: from old end.
same(extendEnd(null, 40, '2026-10-13'), '2026-11-22');
same(subscriptionState('2026-10-20', '2026-10-13'), 'soon');
same(subscriptionState('2026-10-21', '2026-10-13'), 'active');
same(subscriptionState('2026-10-12', '2026-10-13'), 'expired');
same(subscriptionState(null, '2026-10-13'), 'none');
console.log('Manual account status tests passed');
same(hasNoPayment(null), true);
same(hasNoPayment('2026-10-13'), false);
same(hasArrears(false), false);
same(hasArrears(true), true);
same(validMembershipDates('2026-10-14', '2026-10-13'), false);
same(validMembershipDates('', ''), true);
same(newWithin30Days('2026-09-13T00:00:00Z', Date.parse('2026-10-13T00:00:00Z')), true);
same(newWithin30Days('2026-09-12T23:59:59Z', Date.parse('2026-10-13T00:00:00Z')), false);

same(JSON.stringify(expiryNotice('2026-10-23', '2026-10-18')), JSON.stringify({ days: 5, expired: false })); // 5 days left: warn
same(expiryNotice('2026-10-24', '2026-10-18'), null); // 6 days: no warning
same(JSON.stringify(expiryNotice('2026-10-17', '2026-10-18')), JSON.stringify({ days: 0, expired: true }));
same(accountEnabled('active', false, '2026-01-01'), false); // expired cannot write
{ const n = Date.parse('2026-10-18T10:00:00Z'); same(isOnline('2026-10-18T09:58:00Z', n), true); same(isOnline('2026-10-18T09:56:00Z', n), false); }
same(JSON.stringify(expiryNotice('2026-10-21', '2026-10-18', 3)), JSON.stringify({ days: 3, expired: false })); // admin chose 3: warn at 3
same(expiryNotice('2026-10-22', '2026-10-18', 3), null); // 4 days with 3-day setting: no warning
same(mustSignOut('2026-10-18T10:00:00Z', '2026-10-18T09:00:00Z'), true);
same(mustSignOut('2026-10-18T08:00:00Z', '2026-10-18T09:00:00Z'), false); // signed in again after force
console.log('Expiry notice tests passed');
