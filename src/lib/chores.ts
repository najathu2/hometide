import type { Chore, DateStr } from '@/db/types';
import { parseDate } from './format';

export const DEFAULT_ROOMS = ['Kitchen', 'Bathroom', 'Bedroom', 'Living room', 'Laundry', 'Entry', 'Whole home'];
const ROOM_EMOJI: Record<string, string> = {
  kitchen: '🍳', bathroom: '🛁', bedroom: '🛏️', 'living room': '🛋️', laundry: '🧺', entry: '🚪', 'whole home': '🏠', garden: '🌿', outdoor: '🌿', office: '💻', 'kids room': '🧸', garage: '🚗',
};
export const roomEmoji = (room: string) => ROOM_EMOJI[room.trim().toLowerCase()] ?? '✨';
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Whether a chore is on the list for this date. */
export function isDue(c: Chore, date: DateStr): boolean {
  if (c.freq === 'daily') return true;
  const d = parseDate(date);
  if (c.freq === 'weekly') return d.getDay() === c.weekday;
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return d.getDate() === Math.min(c.monthDay, last);
}

export function freqLabel(c: Chore): string {
  if (c.freq === 'daily') return 'Every day';
  if (c.freq === 'weekly') return `Every ${WEEKDAYS[c.weekday]}`;
  const n = c.monthDay;
  const suffix = n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th';
  return `Monthly, on the ${n}${suffix}`;
}

export const doneId = (choreId: string, date: DateStr) => `${choreId}|${date}`;

/**
 * "15 minutes today": the quickest of today's open tasks that fit in 15 minutes together
 * (always at least one, so a long task still shows as a start).
 */
export function fifteen(open: Chore[], budget = 15): Chore[] {
  const sorted = [...open].sort((a, b) => a.minutes - b.minutes || a.title.localeCompare(b.title));
  const out: Chore[] = [];
  let used = 0;
  for (const c of sorted) {
    if (out.length && used + c.minutes > budget) break;
    out.push(c);
    used += c.minutes;
  }
  return out;
}
