import { memberState } from '../memberState';
function same(actual: unknown, expected: unknown) { if (actual !== expected) throw new Error(`Expected ${expected}, got ${actual}`); }
const now = Date.parse('2026-10-24T12:00:00Z');
const self = 'Self registration — subscription pending';
// Registered but email not confirmed
same(memberState({ emailOk: false, status: 'hold', holdReason: self }, now), 'unverified');
// Confirmed, trial running
same(memberState({ emailOk: true, status: 'hold', holdReason: self, trialEnd: '2026-10-27T00:00:00Z' }, now), 'trial');
// Trial ended, nothing paid
same(memberState({ emailOk: true, status: 'hold', holdReason: self, trialEnd: '2026-10-20T00:00:00Z' }, now), 'trial_over');
// Confirmed, no trial, nothing paid
same(memberState({ emailOk: true, status: 'hold', holdReason: self }, now), 'new');
// Paid: active until a date more than 7 days away
same(memberState({ emailOk: true, status: 'active', subEnd: '2026-12-01' }, now), 'active');
// 3 days left = ending soon; 4 days left = still active
same(memberState({ emailOk: true, status: 'active', subEnd: '2026-10-27' }, now), 'soon');
same(memberState({ emailOk: true, status: 'active', subEnd: '2026-10-28' }, now), 'active');
// Expired subscription
same(memberState({ emailOk: true, status: 'active', subEnd: '2026-10-01' }, now), 'expired');
// Owner hold wins over a running trial
same(memberState({ emailOk: true, status: 'hold', holdReason: '', trialEnd: '2026-10-27T00:00:00Z' }, now), 'hold');
// Paid member also on trial counts as active
same(memberState({ emailOk: true, status: 'active', subEnd: '2026-12-01', trialEnd: '2026-10-27T00:00:00Z' }, now), 'active');
// Admin-created member without end date stays active
same(memberState({ emailOk: true, status: 'active' }, now), 'active');
