import { describe, expect, it } from 'vitest';
import { fifteen, isDue } from './chores';
import type { Chore } from '@/db/types';

const c = (p: Partial<Chore>): Chore => ({ id: 'x', title: 'x', room: 'Kitchen', freq: 'daily', weekday: 1, monthDay: 1, minutes: 5, who: '', createdAt: 0, ...p });

describe('isDue', () => {
  it('handles each frequency', () => {
    expect(isDue(c({}), '2027-01-05')).toBe(true);
    expect(isDue(c({ freq: 'weekly', weekday: 2 }), '2027-01-05')).toBe(true); // a Tuesday
    expect(isDue(c({ freq: 'weekly', weekday: 3 }), '2027-01-05')).toBe(false);
    expect(isDue(c({ freq: 'monthly', monthDay: 5 }), '2027-01-05')).toBe(true);
    expect(isDue(c({ freq: 'monthly', monthDay: 31 }), '2027-02-28')).toBe(true);
    expect(isDue(c({ freq: 'monthly', monthDay: 31 }), '2027-02-27')).toBe(false);
  });
});

describe('fifteen', () => {
  it('fits the quickest tasks into 15 minutes', () => {
    const out = fifteen([c({ id: 'a', minutes: 10 }), c({ id: 'b', minutes: 5 }), c({ id: 'c', minutes: 2 }), c({ id: 'd', minutes: 30 })]);
    expect(out.map((x) => x.id)).toEqual(['c', 'b']);
  });
  it('always offers one task', () => {
    expect(fifteen([c({ id: 'big', minutes: 40 })]).map((x) => x.id)).toEqual(['big']);
  });
});
