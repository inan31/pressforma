function expect(a: any) { return { toBe(b: unknown) { if (a !== b) throw new Error(`Expected ${b}, got ${a}`); }, toBeNull() { if (a !== null) throw new Error(`Expected null, got ${JSON.stringify(a)}`); }, toMatchObject(o: Record<string, unknown>) { for (const k in o) if (a?.[k] !== o[k]) throw new Error(`Expected ${k}=${o[k]}, got ${a?.[k]}`); } }; }
function describe(_n: string, f: () => void) { f(); }
function it(n: string, f: () => void) { f(); console.log('pass', n); }
import { addDays, daysBetween, todayLocal } from '../dateMath';
describe('membership days', () => {
  it('30 days from start sets the end date', () => expect(addDays('2026-10-27', 30)).toBe('2026-11-26'));
  it('40 days crosses months', () => expect(addDays('2026-10-26', 40)).toBe('2026-12-05'));
  it('end date back to day count', () => expect(daysBetween('2026-10-27', '2026-11-26')).toBe(30));
  it('start defaults to the device date', () => expect(todayLocal(new Date(2026, 9, 27, 23, 30))).toBe('2026-10-27'));
});
