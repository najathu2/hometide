import { create } from 'zustand';
import { addDays, todayStr, weekOf } from '@/lib/format';
import { useSettings } from './useData';

/** Which week the meal plan and grocery list show, as weeks from this one. Shared so both pages stay on the same week. */
const useOffset = create<{ offset: number; set: (n: number) => void }>((set) => ({ offset: 0, set: (offset) => set({ offset }) }));

export function useWeek() {
  const s = useSettings();
  const { offset, set } = useOffset();
  const start = addDays(weekOf(todayStr(), s.weekStart), offset * 7);
  return { start, end: addDays(start, 6), offset, setOffset: set };
}
