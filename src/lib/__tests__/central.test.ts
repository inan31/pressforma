import { mergeWithCentral, diffPrices } from '../central';
import { migrateCostGroups } from '../press/costLine';
function same(a: unknown, b: unknown) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`Expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); }
const cache = { data: { plates: [{ id: 'gto', name: 'GTO', price: '120' }] }, updated: {}, history: [] };
const own = [{ id: 'x', name: 'নিজের', price: '100' }];
same(mergeWithCentral('plates', own, { papers: false, plates: false, sizes: false, costGroups: false }, cache), own); // Off = own only.
same(mergeWithCentral('plates', own, { papers: false, plates: true, sizes: false, costGroups: false }, cache).map((x) => x.id), ['c:gto', 'x']);
same(diffPrices('plates', [{ id: 'gto', name: 'GTO', price: '120' }], [{ id: 'gto', name: 'GTO', price: '130' }]).map((x) => [x.old_price, x.new_price]), [['120', '130']]);
same(diffPrices('papers', [{ id: 'p', name: 'P', price: '3200', qty: 500 }], [{ id: 'p', name: 'P', price: '3350', qty: 500 }])[0].new_price, '3350 / 500');
const flat = [{ id: 'a', name: 'ম্যাট', f: ['', '', '', '0.005'] as [string, string, string, string], total: '' }, { id: 'b', name: 'বাইন্ডিং', f: ['', '', '', ''] as [string, string, string, string], total: '50' }];
const g = migrateCostGroups(null, flat);
same(g.length, 1); same(g[0].name, 'আগের খরচ'); same(g[0].items.map((i) => i.id), ['a', 'b']); // Old flat list kept intact.
console.log('Central preset tests passed');
