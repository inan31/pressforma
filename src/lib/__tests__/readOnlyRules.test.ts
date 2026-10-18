import { readOnlyAllowed, readOnlyGuarded } from '../readOnlyRules';
function same(actual: unknown, expected: unknown, name: string) { if (actual !== expected) throw new Error(`${name}: ${actual} !== ${expected}`); }
same(readOnlyAllowed('/quotation', '?id=abc'), true, 'saved cash memo opens');
same(readOnlyAllowed('/quotation', ''), false, 'new cash memo blocked');
same(readOnlyAllowed('/job', '?mode=single'), false, 'job calculator blocked');
same(readOnlyAllowed('/orders/x'), true, 'order book opens');
same(readOnlyAllowed('/parties'), true, 'staff book opens');
same(readOnlyGuarded('/notes/f1'), true, 'notes guarded');
console.log('readOnlyRules ok');
