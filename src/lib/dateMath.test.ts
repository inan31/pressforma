import { describe, it, expect } from 'vitest';
import { addDays, daysBetween, todayLocal } from './dateMath';
describe('membership days', () => {
  it('30 days from start sets the end date', () => expect(addDays('2026-10-27', 30)).toBe('2026-11-26'));
  it('40 days crosses months', () => expect(addDays('2026-10-26', 40)).toBe('2026-12-05'));
  it('end date back to day count', () => expect(daysBetween('2026-10-27', '2026-11-26')).toBe(30));
  it('start defaults to the device date', () => expect(todayLocal(new Date(2026, 9, 27, 23, 30))).toBe('2026-10-27'));
});
