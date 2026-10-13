import { mergeWithCentral, diffPrices, copyCostItems, comparablePrice, trendOf } from '../central';
import { migrateCostGroups } from '../press/costLine';
function same(a: unknown, b: unknown) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`Expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); }
const cache = { data: { plates: [{ id: 'gto', name: 'GTO', price: '120' }] }, updated: {}, history: [] };
const own = [{ id: 'x', name: 'নিজের', price: '100' }];
same(mergeWithCentral('plates', own, { papers: false, plates: false, sizes: false, costGroups: false }, cache), own); // Off = own only.
same(mergeWithCentral('plates', own, { papers: false, plates: true, sizes: false, costGroups: false }, cache).map((x) => x.id), ['x']); // Auto-merge retired: copy from বাজারদর page.
same(diffPrices('plates', [{ id: 'gto', name: 'GTO', price: '120' }], [{ id: 'gto', name: 'GTO', price: '130' }]).map((x) => [x.old_price, x.new_price]), [['120', '130']]);
same(diffPrices('papers', [{ id: 'p', name: 'P', price: '3200', qty: 500 }], [{ id: 'p', name: 'P', price: '3350', qty: 500 }])[0].new_price, '3350 / 500');
const flat = [{ id: 'a', name: 'ম্যাট', f: ['', '', '', '0.005'] as [string, string, string, string], total: '' }, { id: 'b', name: 'বাইন্ডিং', f: ['', '', '', ''] as [string, string, string, string], total: '50' }];
const g = migrateCostGroups(null, flat);
same(g.length, 1); same(g[0].name, 'আগের খরচ'); same(g[0].items.map((i) => i.id), ['a', 'b']); // Old flat list kept intact.
const lam = { id: 'c:l', name: 'লেমিনেশন', items: [{ id: 'm', name: 'ম্যাট', f: ['1', '', '', ''], total: '' }, { id: 'bd', name: 'বাইন্ডিং', f: ['', '', '', ''], total: '30', refOnly: true }] };
const mine = [{ id: 'o1', name: 'লেমিনেশন', items: [] as { id: string; name: string; f: string[]; total?: string }[] }];
const out = copyCostItems(mine, lam.name, lam.items);
same(out.length, 1); same(out[0].items.map((i) => i.name), ['ম্যাট']); // Lands in same-named group; ref-only skipped.
same(copyCostItems([], 'ফয়েল', [{ id: 'f', name: 'গোল্ড', f: [], total: '5' }])[0].name, 'ফয়েল'); // Missing group is created.
same('note' in copyCostItems([], 'L', [{ id: 'n', name: 'ম্যাট', f: [], note: 'প্রতি ইঞ্চি' }])[0].items[0], false); // Details stay on বাজারদর page.
console.log('Central preset tests passed');
same(comparablePrice('papers','3200 / 500'),6.4);
same(trendOf([{id:'h',kind:'papers',item_id:'p',name:'P',old_price:'3200 / 500',new_price:'3200 / 400',changed_at:'2026-10-13'}],'p').dir,1);
same(trendOf([{id:'h',kind:'sizes',item_id:'p',name:'P',old_price:'23×36',new_price:'25×36',changed_at:'2026-10-13'}],'p').dir,0);
